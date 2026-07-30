Feature: Cases (Native Praxis Investigation)
  As a SOC analyst
  I need to manage investigation cases in Praxis
  So that I can investigate, escalate, and resolve security incidents

  Background:
    Given the user is authenticated as a Praxis analyst
    And the user has access to the cases module

  # ---------------------------------------------------------------------------
  # Case list
  # ---------------------------------------------------------------------------

  Scenario: Analyst lists open cases
    When they GET "/api/v1/cases?status=open"
    Then the response status is 200
    And only cases with status "open" are returned

  Scenario: Analyst filters cases by priority
    When they GET "/api/v1/cases?priority=critical"
    Then only critical-priority cases are returned

  Scenario: Analyst searches cases by keyword
    When they GET "/api/v1/cases?search=ransomware"
    Then only cases whose title or description contains "ransomware" are returned

  Scenario: Analyst paginates case list
    Given there are 200 cases in scope
    When they GET "/api/v1/cases?page=3&per_page=25"
    Then 25 cases are returned starting from offset 50

  Scenario: Bulk action changes status for multiple cases
    Given cases #10, #11, #12 exist
    When they POST to "/api/v1/cases/bulk-action" with {"action": "close", "case_ids": [10, 11, 12]}
    Then the response status is 200
    And all three cases are marked as "closed"

  # ---------------------------------------------------------------------------
  # Case creation
  # ---------------------------------------------------------------------------

  Scenario: Analyst creates a new case
    When they POST to "/api/v1/cases" with {"title": "Suspected credential stuffing", "priority": "high"}
    Then the response status is 201
    And the response contains a case_id and case_key
    And the case status defaults to "open"

  Scenario: Case creation fails without a title
    When they POST to "/api/v1/cases" with an empty title
    Then the response status is 422

  # ---------------------------------------------------------------------------
  # Case detail
  # ---------------------------------------------------------------------------

  Scenario: Analyst retrieves case details
    Given case #42 exists
    When they GET "/api/v1/cases/42"
    Then the response status is 200
    And the case detail includes title, status, priority, ai_summary, timeline, and linked incidents

  Scenario: Case detail includes SLA information
    When they GET "/api/v1/cases/42/sla"
    Then the response contains sla_status (on_track/at_risk/breached) and time remaining

  Scenario: Analyst updates case metadata
    Given case #42 is in status "open"
    When they PATCH "/api/v1/cases/42" with {"status": "investigating", "assignee_user_id": 5}
    Then the response status is 200
    And the case status is "investigating" and assigned to user 5

  # ---------------------------------------------------------------------------
  # Linking incidents
  # ---------------------------------------------------------------------------

  Scenario: Analyst links an incident to a case
    Given case #42 exists and incident #100 is open
    When they POST to "/api/v1/cases/42/link-incident" with {"incident_id": 100}
    Then the response status is 200
    And incident #100 appears in the case's incident list

  Scenario: Linking already-linked incident returns a conflict error
    Given incident #100 is already linked to case #42
    When they POST to "/api/v1/cases/42/link-incident" with {"incident_id": 100}
    Then the response status is 409

  Scenario: Analyst unlinks an incident from a case
    Given incident #100 is linked to case #42
    When they DELETE "/api/v1/cases/42/unlink-incident/100"
    Then the response status is 204
    And incident #100 is no longer listed in case #42

  # ---------------------------------------------------------------------------
  # Timeline
  # ---------------------------------------------------------------------------

  Scenario: Analyst views the case timeline
    When they GET "/api/v1/cases/42/timeline"
    Then the response returns an ordered list of timeline events
    And each event has an "event_type", "actor_user_id", and "created_at"

  Scenario: Timeline shows status changes, comments, agent runs, and approvals
    Given case #42 has had status changes, comments added, and an agent run
    When they GET "/api/v1/cases/42/timeline"
    Then the timeline contains events of types: "status_changed", "comment_added", "agent_run_completed"

  # ---------------------------------------------------------------------------
  # Comments
  # ---------------------------------------------------------------------------

  Scenario: Analyst adds a human comment to a case
    When they POST to "/api/v1/cases/42/comments" with {"content": "Verified no data exfil", "is_internal": false}
    Then the response status is 201
    And the comment appears in GET "/api/v1/cases/42/comments"

  Scenario: Internal comment is not visible to customer-tier users
    Given case #42 has an internal comment (is_internal=true)
    When a customer-tier user GETs "/api/v1/cases/42/comments"
    Then the internal comment is not included in the response

  Scenario: Analyst lists all comments on a case
    When they GET "/api/v1/cases/42/comments"
    Then the response contains comments with "content", "comment_type", and "author_user_id"

  # ---------------------------------------------------------------------------
  # Escalation
  # ---------------------------------------------------------------------------

  Scenario: Analyst escalates a case to an external system
    When they POST to "/api/v1/cases/42/escalate" with {"target_system": "jira", "priority": "high"}
    Then the response status is 201
    And an ExternalEscalationLink is created for case #42

  # ---------------------------------------------------------------------------
  # AI features
  # ---------------------------------------------------------------------------

  Scenario: Analyst triggers AI summary generation
    When they POST to "/api/v1/cases/42/generate-summary"
    Then the response status is 202
    And the AI generates a summary that is stored in case.ai_summary
    And the summary appears in the case detail on next GET

  Scenario: Analyst triggers the full AI pipeline on a case
    When they POST to "/api/v1/cases/42/run-pipeline"
    Then the response status is 202
    And the pipeline runs asynchronously (triage → enrichment → investigation → decision → response)

  Scenario: Analyst runs a specific agent on a case
    Given agent definition #7 exists
    When they POST to "/api/v1/cases/42/run-agent" with {"agent_definition_id": 7}
    Then the response status is 202
    And an AgentRun is queued for case #42

  Scenario: Analyst triggers a workflow on a case
    Given workflow definition #3 exists
    When they POST to "/api/v1/cases/42/run-workflow" with {"definition_id": 3}
    Then the response status is 202
    And a WorkflowRun is created for case #42

  # ---------------------------------------------------------------------------
  # Observables (IOCs)
  # ---------------------------------------------------------------------------

  Scenario: Analyst views observables for a case
    When they GET "/api/v1/cases/42/observables"
    Then the response contains CaseObservable objects with "obs_type" and "value"

  Scenario: Analyst adds an IP address observable to a case
    When they POST to "/api/v1/cases/42/observables" with {"obs_type": "ip", "value": "1.2.3.4", "tlp": "amber"}
    Then the response status is 201
    And the observable is retrievable in the case's observable list

  Scenario Outline: Supported observable types can be added
    When they POST an observable with obs_type "<type>"
    Then the response status is 201

    Examples:
      | type        |
      | ip          |
      | domain      |
      | url         |
      | hash_sha256 |
      | user        |
      | hostname    |
      | email       |
      | cve         |

  # ---------------------------------------------------------------------------
  # Pending approvals and playbook audit
  # ---------------------------------------------------------------------------

  Scenario: Analyst views pending approvals for a case
    When they GET "/api/v1/cases/42/pending-approvals"
    Then the response lists all Approval records in status "pending" for case #42

  Scenario: Analyst views the playbook audit trail for a case
    When they GET "/api/v1/cases/42/playbook-audit"
    Then the response returns all PlaybookRun records linked to case #42
