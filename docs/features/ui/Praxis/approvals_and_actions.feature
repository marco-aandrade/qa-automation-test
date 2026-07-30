Feature: Approvals and Action Execution
  As a SOC analyst
  I need to review, approve, and reject proposed actions
  So that high-impact or irreversible actions are human-gated before execution

  Background:
    Given the user is authenticated as a Praxis analyst
    And at least one pending approval exists in scope

  # ---------------------------------------------------------------------------
  # Action policy decisions
  # ---------------------------------------------------------------------------

  Scenario Outline: Action impact level determines execution policy
    Given the tenant policy for the current scope is "<policy_tier>"
    And the proposed action has impact level "<impact>"
    When the policy engine evaluates the action
    Then the decision is "<decision>"

    Examples:
      | policy_tier              | impact   | decision          |
      | subscriber               | low      | execute           |
      | subscriber               | high     | approval_required |
      | subscriber               | critical | approval_required |
      | subscriber_enterprise    | low      | execute           |
      | partner_managed          | low      | execute           |
      | platform                 | critical | execute           |

  Scenario: "blocked" policy prevents execution entirely
    Given the current autonomy policy blocks the "isolate_endpoint" action
    When an AI agent proposes "isolate_endpoint" for a host
    Then the decision is "blocked"
    And no approval record is created
    And the analyst sees a "blocked by policy" badge

  Scenario: "recommend_only" policy surfaces the action but does not queue it
    Given the autonomy policy is "recommend_only" for "reset_password"
    When an AI agent proposes "reset_password"
    Then the action appears in the UI as a recommendation only
    And no ActionExecution record is created until the analyst manually approves

  # ---------------------------------------------------------------------------
  # Approvals list
  # ---------------------------------------------------------------------------

  Scenario: Analyst views all pending approvals
    When they GET "/api/v1/approvals"
    Then the response status is 200
    And the list contains ApprovalListItem objects with action_name, severity, case_id, and status

  Scenario: Approvals list filtered by tenant for partner-tier user
    Given the user has role "partner_admin" scoped to partner_id 42
    When they GET "/api/v1/approvals"
    Then only approvals within partner 42's scope are returned

  Scenario: Admin views approvals grouped by tenant
    Given the user is a platform admin
    When they GET "/api/v1/approvals/by-tenant"
    Then the response groups pending approvals by tenant_node

  # ---------------------------------------------------------------------------
  # Blast radius
  # ---------------------------------------------------------------------------

  Scenario: Analyst reviews blast radius before approving
    Given approval #15 exists for action "block_ip" with value "1.2.3.4"
    When they GET "/api/v1/approvals/15/blast-radius"
    Then the response returns a BlastRadius report listing affected assets and services
    And the report indicates if the action is "reversible", "partial", or "irreversible"

  Scenario: Blast radius shows zero affected assets for a narrow action
    Given the IP "10.0.0.99" is only used by one asset
    When they GET the blast-radius for blocking "10.0.0.99"
    Then affected_assets count is 1
    And the analyst can proceed with confidence

  # ---------------------------------------------------------------------------
  # Approve / reject
  # ---------------------------------------------------------------------------

  Scenario: Analyst approves a pending action
    Given approval #15 is in status "pending"
    When they POST to "/api/v1/approvals/15/decide" with {"decision": "approved", "note": "Verified malicious IP"}
    Then the response status is 200
    And approval #15 status changes to "approved"
    And the linked ActionExecution is queued for execution

  Scenario: Analyst rejects a proposed action with a reason
    Given approval #15 is in status "pending"
    When they POST to "/api/v1/approvals/15/decide" with {"decision": "rejected", "note": "False positive — scanner IP"}
    Then the response status is 200
    And approval #15 status changes to "rejected"
    And the ActionExecution is cancelled

  Scenario: Approving an already-decided approval returns a conflict
    Given approval #15 is already "approved"
    When they POST to "/api/v1/approvals/15/decide" with decision "approved"
    Then the response status is 409

  Scenario: Approve/reject a context-preserving approval (CPA)
    Given CPA approval #20 is pending
    When they POST to "/api/v1/approvals/cpa/20/decide" with {"decision": "approved"}
    Then the response status is 200
    And the CPA action is queued

  # ---------------------------------------------------------------------------
  # Bulk decisions
  # ---------------------------------------------------------------------------

  Scenario: Analyst bulk-approves multiple pending approvals
    Given approvals #10, #11, #12 are all in status "pending"
    When they POST to "/api/v1/approvals/bulk-decide" with {"approval_ids": [10, 11, 12], "decision": "approved"}
    Then the response status is 200
    And all three approvals change to "approved"

  Scenario: Bulk-reject with a shared note
    Given approvals #10, #11 are pending
    When they POST to "/api/v1/approvals/bulk-decide" with {"approval_ids": [10, 11], "decision": "rejected", "note": "Mass false-positive batch"}
    Then approvals #10 and #11 are "rejected"
    And both ActionExecution records are cancelled

  Scenario: Bulk decide fails if any approval_id is not in scope
    Given approval #99 belongs to a different tenant
    When they POST to "/api/v1/approvals/bulk-decide" with {"approval_ids": [10, 99]}
    Then the response status is 403 or 404 for the out-of-scope approval
    And no approvals in the batch are mutated

  # ---------------------------------------------------------------------------
  # Idempotency
  # ---------------------------------------------------------------------------

  Scenario: Duplicate action execution is prevented by idempotency key
    Given an ActionExecution with idempotency_key "block-ip-1.2.3.4-case42" has already completed
    When the same action is proposed again with the same idempotency_key
    Then no new ActionExecution is created
    And the existing execution result is returned

  # ---------------------------------------------------------------------------
  # Action execution status flow
  # ---------------------------------------------------------------------------

  Scenario: ActionExecution progresses through status states
    Given an approved action for "notify_team"
    When the worker picks up the action
    Then the status transitions: queued → executing → completed
    And the response_payload is stored in the ActionExecution record

  Scenario: Failed action execution records the error
    Given an approved action for "block_domain" with an integration that is unreachable
    When the worker attempts execution
    Then the ActionExecution status transitions to "failed"
    And an error_message is stored in the record
