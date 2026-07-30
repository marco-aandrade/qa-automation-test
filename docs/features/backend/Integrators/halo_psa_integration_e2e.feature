# =============================================================================
# Halo PSA Integration — End-to-End Gherkin Test Cases
#
# Flow:  Halo PSA ──webhook──▶ SQS (INTEGRATORS_HALO_WEBHOOK)
#                 ──poll──▶ devmsp-backend (ConsumeHaloWebhookCommand)
#                 ──bridge──▶ SQS (INTEGRATORS_HALO_SYNC — FIFO)
#                 ──consume──▶ vijilan-jobs (HaloTicketSyncService)
#                 ──resolve──▶ Revamp API (IntegratorResolveController)
#                 ──sync──▶ Revamp API (IssueSyncController)
#                 ◀──push──── Revamp (SyncIssueToVendorJob → Halo PSA)
#
# Covers: Success · Failure · Retry · Edge Cases
# =============================================================================


# ─────────────────────────────────────────────────────────────────────────────
# FEATURE 1 — Phase 1: Webhook Reception
#             ConsumeHaloWebhookCommand (devmsp-backend)
# ─────────────────────────────────────────────────────────────────────────────

Feature: Halo Webhook Reception — ConsumeHaloWebhookCommand

  Background:
    Given the Artisan command "halo:consume-webhook" is running as a long-lived process
    And the SSM Parameter Store has the key "/JOBS/INTEGRATOR_HALO_SYNC_QUEUE_URL" pointing to "https://sqs.us-east-1.amazonaws.com/123/integrators-halo-sync.fifo"
    And the SSM Parameter Store has the key "/JOBS/INTEGRATOR_HALO_WEBHOOK_QUEUE_URL" pointing to "https://sqs.us-east-1.amazonaws.com/123/integrators-halo-webhook"

  # ── SUCCESS ──────────────────────────────────────────────────────────────

  Scenario: Successfully polls webhook queue and forwards a single ticket event to FIFO sync queue
    Given the INTEGRATORS_HALO_WEBHOOK SQS queue has 1 message:
      """
      {
        "halo_host": "company.halopsa.com",
        "event": "ticket status changed",
        "ticket_id": 1001,
        "notification_id": "notif-abc",
        "received_at": "2025-04-24T10:00:00Z"
      }
      """
    When the command polls the webhook queue
    Then a "HaloWebhookJob" is dispatched to the INTEGRATORS_HALO_SYNC FIFO queue
    And the job MessageGroupId is "1001"
    And the job MessageDeduplicationId is the MD5 hash of the raw message body
    And the original message is deleted from INTEGRATORS_HALO_WEBHOOK
    And the INTEGRATORS_HALO_SYNC queue has 1 message

  Scenario: Polls up to 10 messages in a single batch and forwards all of them
    Given the INTEGRATORS_HALO_WEBHOOK queue has 10 pending messages for different ticket IDs
    When the command polls the webhook queue
    Then 10 "HaloWebhookJob" instances are dispatched to the FIFO sync queue
    And all 10 messages are grouped by their respective ticket_id as MessageGroupId
    And all 10 original messages are deleted from INTEGRATORS_HALO_WEBHOOK

  Scenario: Processes an empty poll cycle without errors and continues the loop
    Given the INTEGRATORS_HALO_WEBHOOK queue has 0 messages
    When the command polls the webhook queue
    Then no job is dispatched
    And the consumer loop continues to the next iteration without crashing

  Scenario: Queue URL for sync is resolved from SSM at runtime, not hardcoded
    Given the SSM parameter "/JOBS/INTEGRATOR_HALO_SYNC_QUEUE_URL" exists and is valid
    When the "halo:consume-webhook" command starts
    Then the resolved FIFO queue URL is used for all HaloWebhookJob dispatches in that session

  # ── FAILURE — REVAMP API ×  VIJILAN JOBS ─────────────────────────────────

  Scenario: Command aborts startup when INTEGRATORS_HALO_SYNC queue URL cannot be resolved from SSM
    Given the SSM parameter "/JOBS/INTEGRATOR_HALO_SYNC_QUEUE_URL" does not exist
    When the "halo:consume-webhook" command starts
    Then the command logs "Could not resolve INTEGRATORS_HALO_SYNC queue URL. Aborting."
    And the command exits without entering the polling loop

  Scenario: Receive error from SQS causes a 5-second sleep and retry without crashing
    Given the INTEGRATORS_HALO_WEBHOOK queue throws an SQSReceiveMessageException on the first poll
    When the command encounters the receive error
    Then the error is logged
    And the command sleeps 5 seconds
    And the command retries polling on the next iteration

  Scenario: Dispatch failure does not delete the original message, allowing SQS visibility timeout to return it
    Given the INTEGRATORS_HALO_WEBHOOK queue has 1 message for ticket 1001
    And the "HaloWebhookJob" dispatch throws an unexpected exception
    When the command processes the message
    Then the error is logged
    And the message is NOT deleted from INTEGRATORS_HALO_WEBHOOK
    And the message becomes visible again after its SQS visibility timeout expires

  Scenario: Delete failure is logged as a warning but does not stop processing other messages
    Given the INTEGRATORS_HALO_WEBHOOK queue has 2 messages
    And deleting the first message's receipt handle throws an SQSDeleteMessageException
    When the command processes both messages
    Then a warning is logged for the delete failure of the first message
    And the second message is dispatched and deleted successfully

  # ── FAILURE — HALO PSA × VIJILAN JOBS ────────────────────────────────────

  Scenario: Non-JSON message body is skipped and deleted without dispatching a job
    Given the INTEGRATORS_HALO_WEBHOOK queue has 1 message with body "this-is-not-json"
    When the command processes the message
    Then a warning "Skipping non-JSON message" is logged
    And no HaloWebhookJob is dispatched
    And the malformed message is deleted from the queue

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: MessageGroupId falls back to the SQS MessageId when ticket_id is absent from payload
    Given the INTEGRATORS_HALO_WEBHOOK queue has 1 message without a "ticket_id" field
    When the command processes the message
    Then the HaloWebhookJob MessageGroupId is set to the SQS MessageId of that message

  Scenario: Two webhook events for the same ticket produce the same MessageGroupId ensuring FIFO ordering
    Given the INTEGRATORS_HALO_WEBHOOK queue has 2 messages both for ticket 1001
    When both messages are processed in the same polling batch
    Then both HaloWebhookJob dispatches have MessageGroupId "1001"
    And FIFO ordering is guaranteed for all events on ticket 1001

  Scenario: Duplicate webhook events for the same ticket are deduplicated by the FIFO queue via MessageDeduplicationId
    Given the INTEGRATORS_HALO_WEBHOOK queue has 2 identical messages (same body) for ticket 1001
    When both are dispatched to the FIFO queue
    Then the second message is rejected by the FIFO queue due to deduplication (same MD5 hash)
    And only 1 message is processed by vijilan-jobs


# ─────────────────────────────────────────────────────────────────────────────
# FEATURE 2 — Phase 2a: vijilan-jobs Consumes FIFO Queue
#             HaloWebhookJob (vijilan-jobs side)
# ─────────────────────────────────────────────────────────────────────────────

Feature: Halo Sync Queue — vijilan-jobs HaloWebhookJob Consumer

  Background:
    Given the vijilan-jobs queue worker is consuming from the INTEGRATORS_HALO_SYNC FIFO queue
    And REVAMP_BASE_URL, REVAMP_USER, and REVAMP_PASS environment variables are configured

  # ── SUCCESS ──────────────────────────────────────────────────────────────

  Scenario: Successfully consumes a FIFO message and delegates to HaloTicketSyncService
    Given the INTEGRATORS_HALO_SYNC queue has 1 message for ticket 1001
    When the HaloWebhookJob is consumed by a worker
    Then HaloTicketSyncService.sync() is called with the message payload
    And the message is deleted from the FIFO queue after successful processing

  Scenario: Multiple messages for different tickets are processed independently and concurrently
    Given the INTEGRATORS_HALO_SYNC queue has messages for tickets 1001, 2002, and 3003
    When 3 workers each consume one message
    Then each worker calls HaloTicketSyncService.sync() with its respective payload
    And all 3 messages are deleted after processing

  # ── FAILURE — VIJILAN JOBS × REVAMP API ──────────────────────────────────

  Scenario: Sync failure causes the error to be logged and re-thrown so SQS can retry
    Given the INTEGRATORS_HALO_SYNC queue has 1 message for ticket 1001
    And HaloTicketSyncService.sync() throws an exception for that message
    When the HaloWebhookJob is consumed
    Then the exception is logged
    And the exception is re-thrown
    And the message is NOT deleted from the FIFO queue
    And SQS returns the message to the queue after the visibility timeout

  Scenario: Message is sent to the Dead Letter Queue after 3 consecutive processing failures
    Given the INTEGRATORS_HALO_SYNC queue has a message for ticket 1001
    And HaloTicketSyncService.sync() fails consistently for that message
    When the message is received and fails 3 times
    Then the message is moved to the INTEGRATORS_HALO_SYNC Dead Letter Queue
    And the message is retained in the DLQ for up to 14 days

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: Messages for the same ticket are processed strictly in order by FIFO group
    Given the INTEGRATORS_HALO_SYNC queue has 3 messages all for ticket 1001 in order: created, updated, closed
    When all 3 are consumed
    Then HaloTicketSyncService.sync() is called in the exact order: created → updated → closed
    And no out-of-order processing occurs for ticket 1001


# ─────────────────────────────────────────────────────────────────────────────
# FEATURE 3 — Phase 2b: Integration Resolve
#             HaloTicketSyncService → Revamp IntegratorResolveController
# ─────────────────────────────────────────────────────────────────────────────

Feature: Halo Integration Context Resolution (vijilan-jobs → Revamp API)

  Background:
    Given vijilan-jobs sends POST to "POST /api/v1/revamp/integrators/resolve" with Basic Auth

  # ── SUCCESS ──────────────────────────────────────────────────────────────

  Scenario: Resolve returns is_new=true for a ticket that has never been synced to Revamp
    Given a Halo integrator is configured for the halo_host "company.halopsa.com" with partner_id 42
    And company with client_id 100 exists for partner 42
    And no IssueSync record exists for ticket 1001 with destination "halo"
    When vijilan-jobs sends:
      """
      {
        "integrator_type": "halo",
        "client_id": 100,
        "ticket_id": 1001,
        "halo_host": "company.halopsa.com"
      }
      """
    Then the response status is 200
    And the response body contains "is_new" equal to true
    And the response body contains "company_id" for the matched company
    And the response body contains "partner_id" equal to 42
    And the response body contains decrypted "credentials" (tenant_id, client_id, client_secret, base_url)
    And the response body contains "config" with all ticket type and status mappings

  Scenario: Resolve returns is_new=false with issue context for a previously synced ticket
    Given a Halo integrator is configured for partner 42
    And an IssueSync record exists for ticket 1001, destination "halo", linked to issue_id 77 and issue_sync_id 5
    And updated_external_at is "2025-04-20T10:00:00Z"
    When vijilan-jobs resolves ticket 1001
    Then the response body contains "is_new" equal to false
    And the response body contains "issue_id" equal to 77
    And the response body contains "issue_sync_id" equal to 5
    And the response body contains "updated_external_at" equal to "2025-04-20T10:00:00.000000Z"
    And the response body contains decrypted "credentials"
    And the response body contains "config"

  Scenario: HaloIntegratorResolver matches integrator by comparing halo_host against stored base_url hostname
    Given two Halo integrators exist: one for "company-a.halopsa.com" and one for "company-b.halopsa.com"
    When vijilan-jobs resolves with halo_host "company-b.halopsa.com"
    Then the resolver returns the integrator for "company-b.halopsa.com"
    And the credentials returned belong to partner of "company-b.halopsa.com"

  Scenario: Host matching is case-insensitive
    Given a Halo integrator has base_url "https://Company.HaloPSA.com"
    When vijilan-jobs resolves with halo_host "company.halopsa.com"
    Then the integrator is matched successfully

  # ── FAILURE — VIJILAN JOBS × REVAMP API ──────────────────────────────────

  Scenario: Resolve returns 404 when no Halo integrator matches the provided halo_host
    Given no Halo integrator exists with base_url matching "unknown.halopsa.com"
    When vijilan-jobs sends resolve with halo_host "unknown.halopsa.com"
    Then the Revamp API returns HTTP 404
    And the response body contains "Integrator not found"
    And the sync is aborted and the SQS message is not deleted

  Scenario: Resolve returns 404 when the company (client_id) is not found for the matched partner
    Given a Halo integrator is matched for partner 42
    And no CwCompany record exists for client_id 999 under partner 42
    When vijilan-jobs sends resolve with client_id 999
    Then the Revamp API returns HTTP 404
    And the response body contains "Company not found"
    And the sync aborts

  Scenario: Resolve returns 401 when Basic Auth credentials (REVAMP_USER/REVAMP_PASS) are wrong
    Given REVAMP_USER and REVAMP_PASS are misconfigured
    When vijilan-jobs calls POST /api/v1/revamp/integrators/resolve
    Then the Revamp API returns HTTP 401
    And the sync throws an auth exception
    And the SQS message is retried

  Scenario: Resolve fails with network timeout between vijilan-jobs and Revamp API
    Given the Revamp API is unreachable due to a network partition
    When vijilan-jobs calls resolve
    Then an exception is thrown and logged
    And the SQS message is not consumed (returned to queue for retry)

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: Resolve returns null updated_external_at when IssueSync has never been updated externally
    Given an IssueSync for ticket 1001 exists with updated_external_at set to null
    When vijilan-jobs resolves ticket 1001
    Then the response body contains "updated_external_at" equal to null

  Scenario: Integrator with status other than "validated" is skipped by the resolver
    Given a Halo integrator exists for "company.halopsa.com" with status "expired"
    When vijilan-jobs resolves with halo_host "company.halopsa.com"
    Then the response is 404 because only validated integrators are matched


# ─────────────────────────────────────────────────────────────────────────────
# FEATURE 4 — Phase 2c: New Ticket Sync (Halo → Revamp)
#             HaloTicketSyncService.handleNewTicket()
# ─────────────────────────────────────────────────────────────────────────────

Feature: New Ticket Created in Halo PSA — Sync to Revamp

  Background:
    Given vijilan-jobs resolves ticket 1001 and receives is_new=true
    And Halo credentials (client_id, client_secret, tenant_id, base_url) are valid
    And the Revamp API is reachable

  # ── SUCCESS ──────────────────────────────────────────────────────────────

  Scenario: Successfully syncs a new Halo ticket to Revamp as a new Issue
    Given the Halo API GET /api/Tickets/1001 returns:
      | Field         | Value                        |
      | id            | 1001                         |
      | summary       | "VPN not connecting"         |
      | details       | "User cannot connect to VPN" |
      | tickettype_id | 5 (mapped to "Incident")     |
      | status_id     | 1                            |
      | client_id     | 100                          |
      | dateoccurred  | "2025-04-24T09:00:00Z"       |
    When vijilan-jobs calls POST /api/v1/revamp/issues/from-vendor with:
      | Field         | Value                              |
      | integrator_type | halo                             |
      | company_id    | 42 (resolved from company)         |
      | partner_id    | 42                                 |
      | ticket_id     | 1001                               |
      | subject       | "VPN not connecting"               |
      | description   | "User cannot connect to VPN"       |
      | created_at    | "2025-04-24T09:00:00Z"             |
    Then the Revamp API returns HTTP 201
    And a new Issue is created in Revamp with status_id 1 (New)
    And a new IssueSync record is created linking issue_id to sync_id 1001 with destination "halo"
    And the response contains "issue_id" and "issue_sync_id"
    And vijilan-jobs stores the returned issue_id and issue_sync_id for subsequent sync steps

  Scenario: Ticket type is correctly mapped to Revamp issue_type_id from halo ticket_type
    Given the Halo ticket has tickettype_id mapped to "Alert" in the integrator config
    When the ticket is synced to Revamp
    Then the Issue is created with the "Alert" issue_type_id

  Scenario: Ticket type falls back to "Incident" when no matching type is found
    Given the Halo ticket has a tickettype_id not mapped in the integrator config
    When the ticket is synced to Revamp
    Then the Issue is created with issue_type_id for "Incident" as the default

  Scenario: Ticket with deadline_date (due date) is synced including that field
    Given the Halo ticket has "deadline_date" set to "2025-05-01T00:00:00Z"
    When the ticket is synced to Revamp
    Then the Issue is created with due_date populated accordingly

  # ── FAILURE — HALO PSA × VIJILAN JOBS ────────────────────────────────────

  Scenario: Sync aborts when Halo OAuth2 token request fails for new ticket fetch
    Given the Halo auth endpoint POST /auth/token returns HTTP 401
    When vijilan-jobs attempts to fetch the full ticket via GET /api/Tickets/1001
    Then an IntegratorAuthException is thrown
    And the error is logged
    And the SQS message is not deleted (will be retried)

  Scenario: Sync aborts when Halo GET /api/Tickets/{id} returns HTTP 404 (ticket deleted in Halo)
    Given the Halo API returns HTTP 404 for GET /api/Tickets/1001
    When vijilan-jobs handles the new ticket
    Then an IntegratorApiException is thrown
    And the sync is aborted
    And the SQS message returns to the queue for retry

  Scenario: Sync aborts when Halo API returns HTTP 500 during ticket fetch
    Given the Halo API returns HTTP 500 for GET /api/Tickets/1001
    When vijilan-jobs handles the new ticket
    Then an IntegratorApiException is thrown and logged
    And the SQS message is retried

  # ── FAILURE — VIJILAN JOBS × REVAMP API ──────────────────────────────────

  Scenario: Sync fails when Revamp POST /issues/from-vendor returns HTTP 500
    Given the Halo ticket is fetched successfully
    And the Revamp POST /api/v1/revamp/issues/from-vendor returns HTTP 500
    When vijilan-jobs attempts to create the Issue
    Then an exception is thrown
    And the SQS message is not deleted (will be retried)

  Scenario: Sync fails when Revamp API returns a 422 for an invalid payload in from-vendor
    Given the Halo ticket data has an invalid or missing required field (e.g., company_id 0)
    When vijilan-jobs calls POST /api/v1/revamp/issues/from-vendor
    Then the Revamp API returns HTTP 422
    And the exception is logged
    And the message is retried via SQS

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: Halo ticket with no "details" field defaults description to empty string
    Given the Halo ticket has no "details" field in the response
    When the ticket is synced to Revamp
    Then the Issue description is set to ""

  Scenario: Halo ticket with "ticketdetails" instead of "details" uses that field as description
    Given the Halo ticket returns "ticketdetails" instead of "details" for the body
    When the ticket is synced to Revamp
    Then the Issue description uses the value from "ticketdetails"

  Scenario: Halo ticket with no "dateoccurred" defaults to the current timestamp in Revamp
    Given the Halo ticket response has no "dateoccurred" field
    When the ticket is synced to Revamp
    Then the Issue "opened" timestamp is set to the current date/time


# ─────────────────────────────────────────────────────────────────────────────
# FEATURE 5 — Phase 2d: Existing Ticket Sync (Halo → Revamp)
#             HaloTicketSyncService.handleExistingTicket()
# ─────────────────────────────────────────────────────────────────────────────

Feature: Existing Ticket Updated in Halo PSA — Sync Status to Revamp

  Background:
    Given vijilan-jobs resolves ticket 1001 and receives is_new=false
    And issue_id=77, issue_sync_id=5 are returned by the resolve step
    And the Halo integrator config has "status_vijilan_escalated" = 3

  # ── SUCCESS ──────────────────────────────────────────────────────────────

  Scenario: Status update is pushed to Revamp when the Halo ticket status matches status_vijilan_escalated
    Given the incoming webhook payload has status_id = 3 (equals config status_vijilan_escalated)
    When vijilan-jobs handles the existing ticket
    Then PUT /api/v1/revamp/issues/77/status is called with status_name "vijilan escalated"
    And the Revamp Issue 77 is updated to status "vijilan escalated"
    And the IssueSync record 5 has updated_external_at refreshed

  Scenario: Status update is skipped when the Halo ticket status does NOT match status_vijilan_escalated
    Given the incoming webhook payload has status_id = 1 (does not equal config status_vijilan_escalated)
    When vijilan-jobs handles the existing ticket
    Then PUT /api/v1/revamp/issues/77/status is NOT called
    And the sync proceeds directly to the syncActions step

  # ── FAILURE — VIJILAN JOBS × REVAMP API ──────────────────────────────────

  Scenario: Status update fails when Revamp PUT /issues/{id}/status returns HTTP 404 (issue deleted in Revamp)
    Given Revamp API returns HTTP 404 for PUT /api/v1/revamp/issues/77/status
    When vijilan-jobs attempts to update the status
    Then an exception is thrown and logged
    And the SQS message is retried

  Scenario: Status update fails when Revamp PUT /issues/{id}/status returns HTTP 500
    Given Revamp API returns HTTP 500 for PUT /api/v1/revamp/issues/77/status
    When vijilan-jobs attempts to update the status
    Then an exception is thrown
    And the SQS message is not deleted

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: Status "not found" in Revamp returns a 404 from updateStatus endpoint
    Given the status_name "vijilan escalated" does not exist in the Revamp issue_status table
    When PUT /api/v1/revamp/issues/77/status is processed by Revamp
    Then the response is 404 with body "Status not found"


# ─────────────────────────────────────────────────────────────────────────────
# FEATURE 6 — Phase 2e: Sync Actions — Notes & Description
#             HaloTicketSyncService.syncActions()
# ─────────────────────────────────────────────────────────────────────────────

Feature: Halo Actions (Notes & Description) Sync to Revamp

  Background:
    Given vijilan-jobs has resolved and handled the ticket (new or existing)
    And the Halo API GET /api/Actions?ticket_id=1001 returns a list of actions

  # ── SUCCESS ──────────────────────────────────────────────────────────────

  Scenario: Action with action_id=1 and newer updated_at triggers a description update in Revamp
    Given the Halo actions response includes an action with:
      | action_id  | 1                                    |
      | updated_at | "2025-04-24T11:00:00Z" (newer than updated_external_at "2025-04-20T10:00:00Z") |
      | note       | "Updated ticket description body"    |
    When syncActions is executed
    Then PUT /api/v1/revamp/issues/77/description is called with:
      | description      | "Updated ticket description body" |
      | issue_sync_id    | 5                                 |
      | external_updated_at | "2025-04-24T11:00:00Z"         |
    And the IssueSync updated_external_at is set to "2025-04-24T11:00:00Z"

  Scenario: Action with action_id=1 but older updated_at is skipped — description is NOT updated
    Given an action with action_id=1 and updated_at = "2025-04-18T00:00:00Z" (older than updated_external_at)
    When syncActions is executed
    Then PUT /api/v1/revamp/issues/77/description is NOT called

  Scenario: Actions with action_id != 1 are upserted as notes in Revamp
    Given the Halo actions response includes 2 actions both with action_id != 1:
      | action_id | note                    |
      | 5         | "Comment from engineer" |
      | 7         | "Follow-up note"        |
    When syncActions is executed
    Then POST /api/v1/revamp/issues/77/notes is called twice
    And each note is upserted idempotently using the external action ID

  Scenario: Note upsert is idempotent — the same action processed twice creates only one note
    Given action 5 was already synced and a note exists for it in Revamp
    When the same webhook event is replayed and syncActions runs again for action 5
    Then POST /api/v1/revamp/issues/77/notes is called (upsert)
    And only 1 note record exists for action 5 in Revamp

  Scenario: Mixed actions list processes action_id=1 as description and all others as notes
    Given 3 actions: action_id=1 (description body), action_id=3 (comment), action_id=7 (comment)
    When syncActions is executed
    Then PUT /api/v1/revamp/issues/77/description is called once (for action_id=1)
    And POST /api/v1/revamp/issues/77/notes is called twice (for action_id=3 and action_id=7)

  # ── FAILURE — HALO PSA × VIJILAN JOBS ────────────────────────────────────

  Scenario: GET /api/Actions fails with HTTP 401 — sync aborts at action fetch
    Given the Halo API returns HTTP 401 for GET /api/Actions?ticket_id=1001
    When syncActions attempts to fetch actions
    Then an IntegratorAuthException is thrown
    And the SQS message is retried

  Scenario: GET /api/Actions returns HTTP 500 — sync aborts at action fetch
    Given the Halo API returns HTTP 500 for GET /api/Actions?ticket_id=1001
    When syncActions attempts to fetch actions
    Then an IntegratorApiException is thrown
    And the SQS message is retried

  # ── FAILURE — VIJILAN JOBS × REVAMP API ──────────────────────────────────

  Scenario: Description update fails with HTTP 500 from Revamp — exception is propagated
    Given action_id=1 is newer and PUT /api/v1/revamp/issues/77/description returns HTTP 500
    When syncActions processes the action
    Then an exception is thrown and logged
    And the SQS message is retried

  Scenario: Note upsert failure for one action does NOT block other notes from syncing
    Given actions 3 and 7 need to be upserted
    And POST /api/v1/revamp/issues/77/notes fails for action 3 (HTTP 500)
    When syncActions processes both actions
    Then the failure for action 3 is logged as a warning
    And action 7 is still upserted successfully
    And no exception is re-thrown from the loop (per-note isolation)

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: Empty actions list causes syncActions to exit without any API calls
    Given GET /api/Actions?ticket_id=1001 returns an empty array
    When syncActions is executed
    Then no description update or note upsert is made

  Scenario: Action list contains only action_id=1 with no other notes — no note upsert is attempted
    Given the Halo actions list has only 1 entry with action_id=1
    When syncActions is executed
    Then only PUT description is called (if updated_at is newer)
    And POST notes is never called


# ─────────────────────────────────────────────────────────────────────────────
# FEATURE 7 — Phase 2f: Attachment Sync (Halo → Revamp via S3)
#             HaloTicketSyncService.syncAttachments()
# ─────────────────────────────────────────────────────────────────────────────

Feature: Halo Attachments Sync to Revamp (via S3)

  Background:
    Given the Halo ticket 1001 has been handled (new or existing)
    And the Revamp API is reachable

  # ── SUCCESS (TICKET ATTACHMENTS) ─────────────────────────────────────────

  Scenario: Issue attachment from Halo is downloaded, uploaded to S3, and registered in Revamp
    Given POST /api/v1/revamp/issues/77/attachments/pending returns 1 pending attachment with filename "report.pdf"
    And the Halo API GET /api/Attachment/{id} returns a pre-signed download URL for "report.pdf"
    When syncAttachments is executed for the issue
    Then "report.pdf" is downloaded from Halo via the pre-signed URL
    And "report.pdf" is uploaded to S3 at "integrators/halo/issues/77/report.pdf"
    And POST /api/v1/revamp/issues/77/attachments is called with filename "report.pdf" and base64 content
    And the attachment is marked as synced in Revamp (no longer pending)

  Scenario: Attachment with an image extension is sent to Revamp with isimage=true
    Given a pending attachment "screenshot.png" exists for issue 77
    When the attachment is synced
    Then the POST /api/v1/revamp/issues/77/attachments payload includes isimage=true

  Scenario: Non-image attachment is sent to Revamp with isimage=false
    Given a pending attachment "report.pdf" exists for issue 77
    When the attachment is synced
    Then the POST /api/v1/revamp/issues/77/attachments payload includes isimage=false

  Scenario: Already-synced attachments are skipped — no duplicate sync
    Given issue 77 has 1 attachment that was already registered in Revamp (no longer pending)
    When syncAttachments is executed
    Then POST /api/v1/revamp/issues/77/attachments is NOT called for that attachment

  # ── SUCCESS (NOTE ATTACHMENTS) ───────────────────────────────────────────

  Scenario: Note attachment is downloaded, uploaded to S3, and registered under the note in Revamp
    Given action 5 was upserted as a note with external_note_id in Revamp
    And POST /api/v1/revamp/issues/77/notes/5/attachments/pending returns 1 pending attachment "screenshot.png"
    When syncAttachments is executed for note 5
    Then "screenshot.png" is downloaded from Halo
    And "screenshot.png" is uploaded to S3 at "integrators/halo/notes/5/screenshot.png"
    And POST /api/v1/revamp/issues/77/notes/5/attachments is called to register it

  # ── FAILURE — HALO PSA × VIJILAN JOBS ────────────────────────────────────

  Scenario: Attachment download from Halo fails — the attachment sync is skipped with a warning
    Given the Halo API returns HTTP 500 for the attachment download link
    When syncAttachments attempts to download the attachment
    Then the error is logged as a warning
    And processing continues with the next attachment (per-attachment isolation)

  Scenario: Halo attachment GET /api/Attachment/{id} returns HTTP 404 — attachment no longer exists
    Given the Halo attachment was deleted before vijilan-jobs could download it
    When syncAttachments attempts to fetch the download link
    Then the failure is logged as a warning
    And no S3 upload is attempted

  # ── FAILURE — VIJILAN JOBS × REVAMP API ──────────────────────────────────

  Scenario: Revamp POST /issues/{id}/attachments returns HTTP 500 — attachment not registered
    Given the file is downloaded and uploaded to S3 successfully
    And the Revamp POST /api/v1/revamp/issues/77/attachments returns HTTP 500
    When syncAttachments calls Revamp to register the attachment
    Then the error is logged as a warning
    And other attachments are still processed

  Scenario: Pending attachments check POST /issues/{id}/attachments/pending returns empty — no sync needed
    Given POST /api/v1/revamp/issues/77/attachments/pending returns an empty list
    When syncAttachments is executed
    Then no download, no S3 upload, and no registration call are made

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: S3 upload fails for one attachment — error is isolated and other attachments proceed
    Given 2 pending attachments exist and the S3 upload fails for the first
    When syncAttachments is executed
    Then the first attachment logs a warning
    And the second attachment is downloaded and registered successfully

  Scenario: Attachment filename with special characters is stored and registered correctly
    Given the Halo attachment filename is "report (Q1) — final.pdf"
    When the attachment is synced
    Then the filename is preserved as-is in the S3 path and the Revamp registration


# ─────────────────────────────────────────────────────────────────────────────
# FEATURE 8 — Revamp → Halo PSA (Reverse Direction)
#             SyncIssueToVendorJob: Revamp pushes ticket/notes/attachments to Halo
# ─────────────────────────────────────────────────────────────────────────────

Feature: Revamp Issue Sync to Halo PSA (Reverse Direction)

  Background:
    Given a Halo integrator exists for partner 42 with valid credentials
    And a Revamp Issue exists for company 42

  # ── SUCCESS — NEW TICKET ──────────────────────────────────────────────────

  Scenario: Successfully creates a new Halo ticket when no IssueSync exists for the issue
    Given no IssueSync record exists for issue 10 with destination "halo"
    When SyncIssueToVendorJob is dispatched for issue 10 with integrator 1
    Then HaloIntegratorApiService.createTicket() is called with payload:
      | summary       | issue.subject                         |
      | details       | issue.description                     |
      | status_id     | config["status_created"]              |
      | tickettype_id | resolved from issue_type_id → config  |
      | priority_id   | mapped from issue.priority via HaloPriority enum |
      | client_id     | resolved from CwCompany.company_id_external |
      | dateoccurred  | issue.opened as ISO8601               |
    And an IssueSync record is created with sync_id = returned Halo ticket ID and destination "halo"

  Scenario: Priority mapping is correct for all four Revamp priority levels
    Given Revamp issue priority names map to Halo priority_id as:
      | Revamp Priority | Halo priority_id |
      | critical        | 1                |
      | high            | 2                |
      | medium          | 3                |
      | low             | 4                |
    When SyncIssueToVendorJob syncs an issue with each priority
    Then the HaloIntegratorApiService.createTicket() payload has the correct priority_id for each

  Scenario: Issue type name containing "alert" maps to config key "ticket_type_alert"
    Given the issue has an IssueType with name "Security Alert"
    When SyncIssueToVendorJob builds the create payload
    Then tickettype_id is resolved from config["ticket_type_alert"]

  Scenario: Issue type name containing "request" maps to config key "ticket_type_request"
    Given the issue has an IssueType with name "Service Request"
    When SyncIssueToVendorJob builds the create payload
    Then tickettype_id is resolved from config["ticket_type_request"]

  Scenario: Ticket with deadline_date includes deadline_date field in the Halo payload
    Given the Revamp issue has a non-null due_date
    When SyncIssueToVendorJob builds the create payload
    Then the Halo payload includes "deadline_date" as an ISO8601 string

  # ── SUCCESS — UPDATE TICKET ───────────────────────────────────────────────

  Scenario: Successfully updates an existing Halo ticket when an IssueSync record exists
    Given an IssueSync record exists for issue 10 with sync_id 1001 and destination "halo"
    And the issue has status "Escalated"
    When SyncIssueToVendorJob is dispatched for issue 10
    Then HaloIntegratorApiService.updateTicket() is called with payload:
      | id        | 1001                       |
      | status_id | config["status_escalated"] |
    And the IssueSync updated_external_at is refreshed to now

  Scenario: Status resolves correctly for all Revamp status names
    Given the following status name to config key mappings:
      | Status Name             | Config Key              |
      | escalated               | status_escalated        |
      | escalated to vendor     | status_escalated        |
      | vijilan escalated       | status_vijilan_escalated|
      | escalated to vijilan    | status_vijilan_escalated|
      | closed                  | status_closed           |
      | resolved                | status_closed           |
      | (anything else)         | status_created          |
    When SyncIssueToVendorJob builds the update payload for each status
    Then the correct config key is used to resolve the Halo status_id

  # ── SUCCESS — NOTES ───────────────────────────────────────────────────────

  Scenario: Notes with scope "subscriber" and "partner" are synced to Halo after ticket creation
    Given issue 10 has 2 notes: one with scope_id=3 (subscriber) and one with scope_id=4 (partner)
    When SyncIssueToVendorJob runs
    Then addNote() is called for each note with payload:
      | ticket_id     | 1001                  |
      | note          | note.issue_note_content |
      | actiontype_id | 1                     |
      | sendemail     | false                 |
      | sendtech      | false                 |
    And an IssueNoteSync record is created for each synced note

  Scenario: Notes with scope "system" (scope_id=1) and "vijilan" (scope_id=2) are NOT synced to Halo
    Given issue 10 has notes with scope_id=1 and scope_id=2
    When SyncIssueToVendorJob runs
    Then addNote() is NOT called for those notes

  Scenario: Already-synced notes are skipped — no duplicate note created in Halo
    Given note 20 already has an IssueNoteSync record for destination "halo"
    When SyncIssueToVendorJob processes notes for issue 10
    Then addNote() is NOT called for note 20

  # ── SUCCESS — ATTACHMENTS ─────────────────────────────────────────────────

  Scenario: Issue attachment is read from S3 and synced to Halo as base64
    Given issue 10 has 1 ticket attachment stored in S3
    And no IssueAttachmentSync exists for it with type "ticket" and destination "halo"
    When SyncIssueToVendorJob runs
    Then the file is read from S3
    And addAttachment() is called with the file as base64 data in the payload
    And an IssueAttachmentSync record is created with type "ticket" and destination "halo"

  Scenario: Already-synced ticket attachments are skipped
    Given an IssueAttachmentSync record exists for attachment 30 with type "ticket" and destination "halo"
    When SyncIssueToVendorJob processes attachments
    Then addAttachment() is NOT called for attachment 30

  # ── FAILURE — REVAMP API × HALO PSA ──────────────────────────────────────

  Scenario: Create ticket fails when Halo API returns HTTP 401 — job re-throws and will be retried
    Given HaloIntegratorApiService.createTicket() throws IntegratorAuthException
    When SyncIssueToVendorJob handles the issue
    Then the exception is logged
    And the job re-throws so the queue retries it

  Scenario: Create ticket fails when Halo API returns HTTP 500
    Given HaloIntegratorApiService.createTicket() throws IntegratorApiException with HTTP 500
    When SyncIssueToVendorJob runs
    Then the exception is logged and re-thrown

  Scenario: Individual note sync failure is logged as warning and does not block other notes or attachments
    Given 2 notes need to be synced and addNote() fails for the first note
    When SyncIssueToVendorJob processes notes
    Then a warning is logged for the failed note
    And the second note is still synced successfully

  Scenario: S3 read failure for an attachment is logged as warning and does not block other attachments
    Given 2 attachments need to be synced and S3 read fails for the first
    When SyncIssueToVendorJob processes attachments
    Then a warning is logged for the failed attachment
    And the second attachment is still synced

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: Issue with no notes or attachments completes the create ticket step without errors
    Given issue 10 has no notes and no attachments
    When SyncIssueToVendorJob runs
    Then createTicket() is called once
    And no note or attachment sync calls are made

  Scenario: Issue type name not matching any known keyword throws InvalidArgumentException
    Given the issue has an IssueType with name "Unknown Category"
    When SyncIssueToVendorJob builds the create payload
    Then an InvalidArgumentException is thrown with message "Invalid issue type: unknown category"

  Scenario: CwCompany not found returns client_id=0 in the Halo create payload
    Given no CwCompany record exists for the issue's company_id
    When SyncIssueToVendorJob builds the create payload
    Then the Halo payload has client_id=0


# ─────────────────────────────────────────────────────────────────────────────
# FEATURE 9 — End-to-End: Full Halo → Revamp → Vijilan Jobs Flow
# ─────────────────────────────────────────────────────────────────────────────

Feature: End-to-End — New Ticket in Halo PSA Creates Issue in Revamp

  # ── SUCCESS ──────────────────────────────────────────────────────────────

  Scenario: A new Halo ticket flows end-to-end and creates a Revamp Issue with notes and attachments
    Given a Halo integrator is configured for partner 42 with halo_host "company.halopsa.com"
    And company with client_id 100 exists under partner 42
    And no IssueSync exists for ticket 1001

    # Step 1 — Halo fires the webhook
    When Halo PSA fires a webhook for ticket 1001 with event "ticket status changed"
    And the webhook Lambda (infra-app/webhook_halo.py) validates the signature and timestamp
    And the webhook is enqueued in INTEGRATORS_HALO_WEBHOOK

    # Step 2 — devmsp-backend consumes and bridges
    And ConsumeHaloWebhookCommand polls the webhook queue and reads the message
    And HaloWebhookJob (bridge) is dispatched to INTEGRATORS_HALO_SYNC FIFO with MessageGroupId "1001"
    And the original webhook message is deleted from INTEGRATORS_HALO_WEBHOOK

    # Step 3 — vijilan-jobs resolves integration
    And vijilan-jobs HaloWebhookJob consumes the FIFO message
    And HaloTicketSyncService calls POST /api/v1/revamp/integrators/resolve
    And the resolve response returns is_new=true with credentials and config

    # Step 4 — Fetch ticket from Halo
    And HaloApiService authenticates with Halo via OAuth2
    And HaloApiService fetches the full ticket via GET /api/Tickets/1001

    # Step 5 — Create Revamp Issue
    And vijilan-jobs calls POST /api/v1/revamp/issues/from-vendor
    And Revamp creates a new Issue (id=77) and IssueSync (id=5)

    # Step 6 — Sync actions
    And vijilan-jobs fetches actions via GET /api/Actions?ticket_id=1001
    And description update is pushed to PUT /api/v1/revamp/issues/77/description
    And notes are upserted via POST /api/v1/revamp/issues/77/notes

    # Step 7 — Sync attachments
    And attachments are downloaded from Halo, uploaded to S3, and registered in Revamp

    Then the INTEGRATORS_HALO_SYNC message is deleted after successful processing
    And a Revamp Issue 77 exists with the correct subject, description, and status
    And the IssueSync record links issue 77 to Halo ticket 1001
    And all actions from Halo are reflected as notes or description in Revamp
    And all attachments are stored in S3 and registered in Revamp

  Scenario: An updated Halo ticket flows end-to-end and updates the Revamp Issue status
    Given an IssueSync exists for ticket 1001 → issue 77
    And the Halo ticket has status_id matching config "status_vijilan_escalated"
    When the full end-to-end flow executes
    Then PUT /api/v1/revamp/issues/77/status is called with "vijilan escalated"
    And the Revamp Issue 77 has updated status
    And the IssueSync updated_external_at is refreshed

  # ── FULL FAILURE PATH ─────────────────────────────────────────────────────

  Scenario: Full pipeline failure at Halo OAuth2 causes retry of the entire sync without data corruption
    Given the Halo OAuth2 endpoint is down
    When vijilan-jobs processes the FIFO message for ticket 1001
    Then no Issue or IssueSync is created in Revamp (no partial write)
    And the SQS message remains in the FIFO queue for retry
    And after Halo recovers, the next retry succeeds end-to-end

  Scenario: Full pipeline failure at Revamp POST /issues/from-vendor causes retry without Halo state change
    Given Halo is healthy but Revamp API is down
    When vijilan-jobs processes the FIFO message for a new ticket 1001
    Then the Halo GET /api/Tickets/1001 succeeds
    But the POST /api/v1/revamp/issues/from-vendor fails
    And no IssueSync is created
    And the SQS message is retried on the next attempt
    And on retry, the ticket is fetched from Halo again and the issue is created

  Scenario: After 3 retry failures the message goes to the DLQ and does not block other tickets
    Given ticket 1001 consistently fails due to a Revamp outage
    And tickets 2002 and 3003 are in different FIFO message groups
    When ticket 1001 is moved to the DLQ after 3 failures
    Then tickets 2002 and 3003 continue processing normally
    And no cross-ticket blocking occurs

  # ── EDGE CASE: WEBHOOK REPLAY ─────────────────────────────────────────────

  Scenario: Replaying the same Halo webhook twice does not create a duplicate Issue in Revamp
    Given IssueSync already exists for ticket 1001 → issue 77 after the first webhook
    When the same webhook event is replayed (duplicate delivery from Halo)
    Then vijilan-jobs resolves and receives is_new=false
    And no new Issue or IssueSync is created
    And only the status/description/notes update path is executed


# ─────────────────────────────────────────────────────────────────────────────
# FEATURE 10 — End-to-End: Full Revamp → Halo PSA Flow (Reverse Direction)
# ─────────────────────────────────────────────────────────────────────────────

Feature: End-to-End — Revamp Issue Created Pushes Ticket to Halo PSA

  # ── SUCCESS ──────────────────────────────────────────────────────────────

  Scenario: A new Revamp issue is pushed to Halo PSA including notes and attachments
    Given a Revamp Issue 10 exists with subject "New Security Alert", 1 note, and 1 attachment
    And no IssueSync exists for issue 10 with destination "halo"
    And the Halo integrator is validated for partner 42

    When SyncIssueToVendorJob is dispatched for issue 10 with the Halo integrator

    # Create Halo ticket
    Then HaloIntegratorApiService.createTicket() is called
    And Halo PSA creates ticket 5001
    And an IssueSync record is created: issue_id=10, sync_id=5001, destination="halo"

    # Sync notes
    And HaloIntegratorApiService.addNote() is called for the subscriber/partner note
    And an IssueNoteSync record is created for that note

    # Sync attachments
    And the attachment is read from S3
    And HaloIntegratorApiService.addAttachment() is called with base64 data
    And an IssueAttachmentSync record is created with type "ticket" and destination "halo"

  Scenario: Revamp Issue status update is pushed as a ticket update to Halo PSA
    Given an IssueSync exists for issue 10 with sync_id 5001
    And the issue status is changed to "Escalated"
    When SyncIssueToVendorJob is dispatched
    Then HaloIntegratorApiService.updateTicket() is called with:
      | id        | 5001                       |
      | status_id | config["status_escalated"] |
    And the IssueSync updated_external_at is refreshed


# ─────────────────────────────────────────────────────────────────────────────
# FEATURE 11 — Retry Scenarios Across the Full Pipeline
# ─────────────────────────────────────────────────────────────────────────────

Feature: SQS Retry Behavior Across the Integration Pipeline

  Scenario: Transient Halo API error on ticket fetch clears on retry and sync completes
    Given ticket 1001 is in the INTEGRATORS_HALO_SYNC queue
    And the first attempt to call GET /api/Tickets/1001 returns HTTP 503 (transient)
    And the second attempt returns HTTP 200 with full ticket data
    When the FIFO queue retries the message on the second attempt
    Then the ticket is fetched successfully on retry
    And the Issue is created in Revamp
    And the FIFO message is deleted

  Scenario: Transient Revamp API outage on from-vendor clears on retry and sync completes
    Given the first resolve attempt succeeds but POST /issues/from-vendor returns 503
    And the second attempt POST /issues/from-vendor returns 201
    When the FIFO queue retries the message
    Then the Issue is created on the second attempt
    And the FIFO message is finally deleted

  Scenario: SQS visibility timeout expires during long Halo attachment download — message is re-processed
    Given the attachment download from Halo takes longer than the SQS visibility timeout
    When the message becomes visible again before the download completes
    Then a second worker may pick it up and run the full sync again
    And idempotency guards (IssueSync.sync_done, IssueNoteSync, IssueAttachmentSync checks) prevent duplicate data

  Scenario: DLQ message can be manually redriven after the root cause is fixed
    Given ticket 1001 is in the INTEGRATORS_HALO_SYNC DLQ due to repeated failures
    And the root cause (Halo credential expiry) has been resolved
    When an operator uses the redrive script to move the message back to the main queue
    Then vijilan-jobs processes the message successfully on the next attempt
    And the Issue is created in Revamp
    And the message is deleted from both the DLQ and the main queue

  Scenario: Webhook queue message is not deleted when the bridge dispatch to FIFO fails
    Given HaloWebhookJob dispatch throws an exception in ConsumeHaloWebhookCommand
    When the visibility timeout expires on the INTEGRATORS_HALO_WEBHOOK queue
    Then the message is returned to INTEGRATORS_HALO_WEBHOOK
    And the next poll iteration can pick up and dispatch it again


# ─────────────────────────────────────────────────────────────────────────────
# FEATURE 12 — Cross-Cutting Security & Auth Edge Cases
# ─────────────────────────────────────────────────────────────────────────────

Feature: Security and Authentication Across the Integration

  # ── HALO WEBHOOK SIGNATURE ────────────────────────────────────────────────

  Scenario: Webhook with invalid x-halo-signature is rejected before reaching the SQS queue
    Given the webhook Lambda validates the HMAC signature
    When Halo PSA sends a webhook with a tampered body and a mismatched x-halo-signature
    Then the Lambda returns HTTP 401
    And the payload is NOT enqueued in INTEGRATORS_HALO_WEBHOOK

  Scenario: Webhook with a timestamp older than 5 minutes is rejected (replay attack prevention)
    Given a valid x-halo-signature but x-halo-date is 10 minutes in the past
    When the webhook Lambda processes the request
    Then the Lambda returns HTTP 401 "Request expired"
    And no message is enqueued

  # ── REVAMP BASIC AUTH ─────────────────────────────────────────────────────

  Scenario: vijilan-jobs with wrong REVAMP_USER/REVAMP_PASS gets 401 on all Revamp calls
    Given REVAMP_USER or REVAMP_PASS is misconfigured in vijilan-jobs environment
    When vijilan-jobs calls any Revamp API endpoint (resolve, from-vendor, status, etc.)
    Then all calls return HTTP 401
    And the SQS messages are retried (they are not deleted)

  # ── HALO OAUTH2 ───────────────────────────────────────────────────────────

  Scenario: Expired Halo OAuth2 token causes a fresh token request before retrying the API call
    Given the Halo API returns HTTP 401 on the first call (cached token expired)
    When HaloApiService retries with a freshly fetched token
    Then the subsequent API call succeeds without failing the overall sync

  Scenario: Halo credentials stored in Revamp are JWE-encrypted and decrypted before use
    Given the Halo integrator credentials are stored as JWE in the Integrator table
    When the IntegratorResolveController decodes and returns credentials
    Then the decrypted credentials (tenant_id, client_id, client_secret, base_url) are returned in plaintext
    And they are used directly by vijilan-jobs to authenticate with Halo

  Scenario: Corrupt JWE credentials in Revamp cause a decrypt error and abort the sync
    Given the JWE-encoded credentials for the Halo integrator are corrupted in the database
    When IntegratorResolveController attempts to decode them
    Then an error is logged
    And the credentials field in the resolve response is an empty object
    And vijilan-jobs cannot authenticate with Halo and the sync fails (SQS retry)
