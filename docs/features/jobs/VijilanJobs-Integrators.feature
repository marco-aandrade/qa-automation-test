
# ─────────────────────────────────────────────────────────────────────────────
# FEATURE 11 — Vijilan Jobs: Lambda Orchestrator
# ─────────────────────────────────────────────────────────────────────────────

Feature: Vijilan Jobs — Lambda SQS/ECS Orchestrator

  # ── SUCCESS ──────────────────────────────────────────────────────────────

  Scenario: Lambda launches ECS task when messages exist and no task is running
    Given the SQS queue has 5 messages
    And there are 0 running ECS tasks for the task family
    When the Lambda handler is invoked
    Then a new ECS Fargate task is launched
    And the response status code is 200
    And the response body contains "ECS task launched successfully"

  Scenario: Lambda launches ECS task and calculates correct worker count
    Given the SQS queue has 25 messages
    And there are 0 running ECS tasks
    When the Lambda handler is invoked
    Then the ECS task is launched with NUM_WORKERS equal to 3
    # (25 + 9) // 10 = 3

  Scenario: Lambda enforces minimum 2 workers regardless of message count
    Given the SQS queue has 3 messages
    And there are 0 running ECS tasks
    When the Lambda handler is invoked
    Then the ECS task is launched with NUM_WORKERS equal to 2

  Scenario: Lambda skips launching when queue is empty and stops running tasks
    Given the SQS queue has 0 messages
    And there are 2 running ECS tasks
    When the Lambda handler is invoked
    Then the running ECS tasks are stopped
    And the response body contains "No messages in queue. Stopped 2 task(s)"

  Scenario: Lambda skips launching when max running tasks is reached
    Given the SQS queue has 10 messages
    And MAX_RUNNING_TASKS is set to 1
    And there is 1 running ECS task
    When the Lambda handler is invoked
    Then no new ECS task is launched
    And the response body contains "Task already running (1/1)"

  Scenario: Lambda launches additional task when running tasks are below max
    Given the SQS queue has 10 messages
    And MAX_RUNNING_TASKS is set to 3
    And there are 2 running ECS tasks
    When the Lambda handler is invoked
    Then a new ECS Fargate task is launched

  # ── ERRORS ────────────────────────────────────────────────────────────────

  Scenario: Lambda returns 500 when required environment variable CLUSTER is missing
    Given the environment variable CLUSTER is not set
    When the Lambda handler is invoked
    Then the response status code is 500
    And the response body contains "Configuration error"
    And the error is logged

  Scenario: Lambda returns 500 when environment variable TASK_DEFINITION is missing
    Given the environment variable TASK_DEFINITION is not set
    When the Lambda handler is invoked
    Then the response status code is 500
    And the response body contains "Configuration error"

  Scenario: Lambda returns 500 when SQS get_queue_attributes raises a ClientError
    Given the SQS API throws a ClientError when getting queue attributes
    When the Lambda handler is invoked
    Then the response status code is 500
    And the response body contains "AWS API error"

  Scenario: Lambda returns 500 when ECS list_tasks raises a ClientError
    Given the SQS queue has 5 messages
    And the ECS list_tasks API throws a ClientError
    When the Lambda handler is invoked
    Then the response status code is 500

  Scenario: Lambda returns 500 when ECS run_task returns failures
    Given the SQS queue has 5 messages
    And ECS run_task returns failures in the response
    When the Lambda handler is invoked
    Then the response status code is 500
    And the response body contains "Failed to launch ECS task"

  Scenario: Lambda returns 500 when MAX_RUNNING_TASKS is set to a non-integer value
    Given the environment variable MAX_RUNNING_TASKS is set to "abc"
    When the Lambda handler is invoked
    Then MAX_RUNNING_TASKS defaults to 1 and the handler proceeds normally

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: Lambda handles empty SUBNETS environment variable gracefully
    Given the environment variable SUBNETS is empty
    When the Lambda handler is invoked
    Then the response status code is 500
    And the response body contains "Missing required environment variables"

  Scenario: Lambda task family is extracted correctly from task definition ARN with revision
    Given TASK_DEFINITION is set to "my-task-family:5"
    And the SQS queue has 3 messages
    When the Lambda handler invokes ECS list_tasks
    Then the list_tasks call filters by family "my-task-family"


# ─────────────────────────────────────────────────────────────────────────────
# FEATURE 12 — Vijilan Jobs: Halo Webhook Lambda
# ─────────────────────────────────────────────────────────────────────────────

Feature: Vijilan Jobs — Halo Webhook Lambda Receiver

  # ── SUCCESS ──────────────────────────────────────────────────────────────

  Scenario: Successfully validates and queues a valid Halo webhook event
    Given the WEBHOOK_SECRET environment variable is "my-secret"
    And the SQS_URL environment variable is set to a valid FIFO queue URL
    When a POST request arrives with:
      | Header              | Value                                   |
      | content-type        | application/json                        |
      | x-halo-date         | <current RFC2822 date>                  |
      | x-halo-signature    | <valid HMAC-SHA256 base64 signature>    |
      | x-halo-host         | company.halopsa.com                     |
    And body:
      """
      {
        "id": "notif-001",
        "event": "ticket.updated",
        "object_id": 12345,
        "ticket": { "id": 12345, "status": "Open" }
      }
      """
    Then the response status code is 200
    And the response body contains "Webhook validated and queued successfully"
    And a message is sent to the SQS FIFO queue with:
      | Field           | Value          |
      | ticket_id       | 12345          |
      | event           | ticket.updated |
      | notification_id | notif-001      |
    And the MessageGroupId is "12345"
    And the MessageDeduplicationId is "notif-001"

  # ── CREDENTIAL / SIGNATURE ERRORS ────────────────────────────────────────

  Scenario: Returns 401 when Halo webhook signature is invalid
    Given a valid timestamp header is present
    When a POST request arrives with an incorrect x-halo-signature
    Then the response status code is 401
    And the response body contains "Invalid signature"
    And no message is sent to SQS

  Scenario: Returns 401 when the Halo webhook timestamp is more than 5 minutes old
    Given the x-halo-date header contains a timestamp 10 minutes in the past
    And the signature is otherwise valid
    When the Halo webhook Lambda is invoked
    Then the response status code is 401
    And the response body contains "Request expired"

  Scenario: Returns 401 when the Halo webhook timestamp is in the future beyond 5 minutes
    Given the x-halo-date header contains a timestamp 10 minutes in the future
    And the signature is otherwise valid
    When the Halo webhook Lambda is invoked
    Then the response status code is 401
    And the response body contains "Request expired"

  # ── REQUEST VALIDATION ERRORS ────────────────────────────────────────────

  Scenario: Returns 400 when required header content-type is missing
    When a POST request arrives without the "content-type" header
    Then the response status code is 400
    And the response body contains "Missing header: content-type"

  Scenario: Returns 400 when required header x-halo-date is missing
    When a POST request arrives without the "x-halo-date" header
    Then the response status code is 400
    And the response body contains "Missing header: x-halo-date"

  Scenario: Returns 400 when required header x-halo-signature is missing
    When a POST request arrives without the "x-halo-signature" header
    Then the response status code is 400
    And the response body contains "Missing header: x-halo-signature"

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: Halo webhook handles base64-encoded body correctly
    Given the Lambda event has isBase64Encoded set to true
    And the body is a base64-encoded valid JSON payload
    And all headers are valid
    When the Halo webhook Lambda is invoked
    Then the response status code is 200
    And the decoded body is used for signature verification and SQS ingestion

  Scenario: Headers are matched case-insensitively
    Given all required headers are present with uppercase names (e.g., "Content-Type")
    And the signature is valid
    When the Halo webhook Lambda is invoked
    Then the response status code is 200
    And the webhook is accepted regardless of header casing

  Scenario: Canonical string is built with sorted headers for signature verification
    Given headers are present in non-alphabetical order in the request
    When the Halo webhook Lambda verifies the signature
    Then the canonical string sorts "content-type" before "x-halo-date"
    And the signature matches when the client used the same sorted order


# ─────────────────────────────────────────────────────────────────────────────
# FEATURE 13 — Vijilan Jobs: Generic Webhook Lambda (Autotask / others)
# ─────────────────────────────────────────────────────────────────────────────

Feature: Vijilan Jobs — Generic Webhook Lambda Receiver

  # ── SUCCESS ──────────────────────────────────────────────────────────────

  Scenario: Successfully validates via x-webhook-secret header and queues message
    Given the WEBHOOK_SECRET is "shared-secret"
    And INTEGRATOR is set to "autotask"
    When a POST request arrives with:
      | Header            | Value          |
      | x-webhook-secret  | shared-secret  |
    And body: '{ "id": 777, "status": "updated" }'
    Then the response status code is 200
    And the response body contains "Webhook received and queued successfully"
    And a message is sent to SQS with "integrator" equal to "autotask"
    And the MessageGroupId is "777"
    And the MessageDeduplicationId is "777"

  Scenario: Successfully validates via HMAC-SHA256 x-hub-signature-256 header
    Given the WEBHOOK_SECRET is "hmac-secret"
    When a POST request arrives with a valid "x-hub-signature-256" header matching the body HMAC
    Then the response status code is 200
    And the message is queued to SQS

  Scenario: Successfully validates via x-signature header as HMAC fallback
    Given the WEBHOOK_SECRET is "hmac-secret"
    When a POST request arrives with a valid "x-signature" header matching the body HMAC
    Then the response status code is 200
    And the message is queued to SQS

  # ── CREDENTIAL ERRORS ────────────────────────────────────────────────────

  Scenario: Returns 401 when x-webhook-secret header does not match expected secret
    Given the WEBHOOK_SECRET is "correct-secret"
    When a POST request arrives with x-webhook-secret equal to "wrong-secret"
    Then the response status code is 401
    And the response body contains "Invalid signature"
    And no message is sent to SQS

  Scenario: Returns 401 when HMAC signature is incorrect
    Given the WEBHOOK_SECRET is "hmac-secret"
    When a POST request arrives with x-hub-signature-256 equal to "sha256=invalid"
    Then the response status code is 401
    And the response body contains "Invalid signature"

  Scenario: Returns 401 when no signature header of any kind is present
    When a POST request arrives with no x-webhook-secret, x-hub-signature-256, or x-signature header
    Then the response status code is 401
    And the response body contains "Invalid signature"

  # ── INGESTION ERRORS ──────────────────────────────────────────────────────

  Scenario: Returns 400 when the body is not valid JSON
    Given the WEBHOOK_SECRET is set and the signature header is valid
    When a POST request arrives with body "this-is-not-json"
    Then the response status code is 400
    And the response body contains "Invalid JSON body"

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: MessageGroupId falls back to "ticketId" field when "id" is absent
    When a POST request arrives with body '{ "ticketId": 888 }' and a valid secret
    Then the MessageGroupId is "888"
    And the MessageDeduplicationId is "888"

  Scenario: MessageGroupId falls back to "Id" (PascalCase) when "id" and "ticketId" are absent
    When a POST request arrives with body '{ "Id": 999 }' and a valid secret
    Then the MessageGroupId is "999"

  Scenario: MessageGroupId falls back to "default" when no recognized ID field is present
    When a POST request arrives with body '{ "someOtherField": "value" }' and a valid secret
    Then the MessageGroupId is "default"
    And no SQS error is raised

  Scenario: Integrator name from the environment is included in every queued message
    Given INTEGRATOR is set to "connectwise"
    When a valid webhook request arrives
    Then the SQS message body contains "integrator" equal to "connectwise"

  Scenario: HMAC validation uses full body including all whitespace
    Given the WEBHOOK_SECRET is "secret"
    When the body is '{"id":1, "extra": "  whitespace  "}'
    And the x-hub-signature-256 header matches the HMAC of the exact body bytes
    Then the response status code is 200
