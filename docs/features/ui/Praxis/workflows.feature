Feature: Workflows (No-Code Automation Builder)
  As a SOC engineer
  I need to create and execute automated workflows
  So that repetitive response tasks run without manual intervention

  Background:
    Given the user is authenticated as a Praxis analyst or admin

  # ---------------------------------------------------------------------------
  # Templates
  # ---------------------------------------------------------------------------

  Scenario: User browses available workflow templates
    When they GET "/api/v1/workflows/definitions/templates"
    Then the response status is 200
    And the response lists WorkflowDefinitionResponse objects with name, description, and template_category

  Scenario: User instantiates a workflow from a template
    Given template #5 exists
    When they POST to "/api/v1/workflows/definitions/from-template/5" with optional variable overrides
    Then the response status is 201
    And a new WorkflowDefinition is created with is_template=false
    And the new workflow inherits the graph and variables from template #5

  # ---------------------------------------------------------------------------
  # Workflow definition CRUD
  # ---------------------------------------------------------------------------

  Scenario: User creates a new workflow definition from scratch
    When they POST to "/api/v1/workflows/definitions" with {"name": "Isolate & Notify", "graph_definition": {...}}
    Then the response status is 201
    And the workflow has status "enabled" by default

  Scenario: User lists all workflow definitions
    When they GET "/api/v1/workflows/definitions"
    Then the response status is 200
    And the list contains WorkflowDefinitionResponse objects visible to the current tenant

  Scenario: User retrieves a specific workflow definition
    Given workflow definition #7 exists
    When they GET "/api/v1/workflows/definitions/7"
    Then the response status is 200
    And the detail includes graph_definition, trigger_config, and variables_schema

  Scenario: User updates a workflow definition
    Given workflow definition #7 exists
    When they PATCH "/api/v1/workflows/definitions/7" with an updated graph_definition
    Then the response status is 200
    And the new graph is saved

  Scenario: User deletes a workflow definition
    Given workflow definition #7 exists and has no active runs
    When they DELETE "/api/v1/workflows/definitions/7"
    Then the response status is 204
    And GET "/api/v1/workflows/definitions/7" returns 404

  # ---------------------------------------------------------------------------
  # Validation and duplication
  # ---------------------------------------------------------------------------

  Scenario: User validates a workflow definition
    Given workflow definition #7 has a graph with all required node connections
    When they POST to "/api/v1/workflows/definitions/7/validate"
    Then the response status is 200
    And the validation result shows {"valid": true, "errors": []}

  Scenario: Validation fails for a workflow with disconnected nodes
    Given workflow definition #8 has a node with no incoming or outgoing edges
    When they POST to "/api/v1/workflows/definitions/8/validate"
    Then the validation result shows {"valid": false, "errors": ["Node 'send_alert' is not connected"]}

  Scenario: User duplicates a workflow definition
    Given workflow definition #7 exists
    When they POST to "/api/v1/workflows/definitions/7/duplicate"
    Then the response status is 201
    And a new workflow is created with the same graph but a name suffix like "Copy of ..."

  Scenario: User saves a workflow as a reusable template
    Given workflow definition #7 exists
    When they POST to "/api/v1/workflows/definitions/7/save-as-template" with a category name
    Then the response status is 201
    And the new workflow is marked as is_template=true
    And it appears in the templates list

  Scenario: User views how many times a template is in use
    Given template workflow #5 has been instantiated 12 times
    When they GET "/api/v1/workflows/definitions/5/usage"
    Then the response returns {"instance_count": 12}

  # ---------------------------------------------------------------------------
  # Workflow copilot
  # ---------------------------------------------------------------------------

  Scenario: User generates a workflow with AI copilot
    When they POST to "/api/v1/workflows/copilot" with {"prompt": "Block suspicious IP and notify the SOC team"}
    Then the response status is 200
    And the response contains a suggested graph_definition with appropriate nodes and edges

  # ---------------------------------------------------------------------------
  # Workflow runs
  # ---------------------------------------------------------------------------

  Scenario: User manually triggers a workflow
    Given workflow definition #7 is enabled
    When they POST to "/api/v1/workflows/runs" with {"definition_id": 7, "variables": {"ip": "1.2.3.4"}}
    Then the response status is 202
    And a WorkflowRun is created with status "pending"

  Scenario: User lists all workflow runs
    When they GET "/api/v1/workflows/runs"
    Then the response lists WorkflowRunResponse objects with status and timestamps

  Scenario: User retrieves details of a specific run
    Given workflow run #20 exists
    When they GET "/api/v1/workflows/runs/20"
    Then the response includes node_states (each node's output) and current_node_id

  Scenario: Run transitions through statuses correctly
    Given workflow run #20 is triggered manually
    Then the run status progresses: pending → running → completed

  Scenario: Failed run captures error information
    Given workflow run #21 encounters an error at the "block_ip" node
    When the worker processes the run
    Then the run status is "failed"
    And the error_message field records which node failed and why

  Scenario: User resumes a paused workflow run
    Given workflow run #22 is paused at a human-approval node
    When the analyst approves the pending decision
    And they POST to "/api/v1/workflows/runs/22/resume" with the approval outcome
    Then the run continues from the next node

  # ---------------------------------------------------------------------------
  # Fixtures (variable presets)
  # ---------------------------------------------------------------------------

  Scenario: User creates a fixture for a workflow definition
    Given workflow definition #7 has a variable "target_ip"
    When they POST to "/api/v1/workflows/definitions/7/fixtures" with {"name": "Test Fixture", "variables": {"target_ip": "10.0.0.1"}}
    Then the response status is 201
    And the fixture appears in GET "/api/v1/workflows/definitions/7/fixtures"

  Scenario: User deletes a fixture
    Given fixture #3 exists for workflow #7
    When they DELETE "/api/v1/workflows/definitions/7/fixtures/3"
    Then the response status is 204

  # ---------------------------------------------------------------------------
  # Trigger types
  # ---------------------------------------------------------------------------

  Scenario: Webhook-triggered workflow is invoked on inbound event
    Given workflow definition #7 has trigger_config {"type": "webhook"}
    And an inbound webhook arrives for that workflow
    Then a WorkflowRun is created automatically

  Scenario: Incident-triggered workflow runs when a new incident is created
    Given workflow definition #7 has trigger_config {"type": "incident_created", "conditions": {"severity": "critical"}}
    When a new critical incident is ingested
    Then a WorkflowRun for workflow #7 is automatically created with the incident's context

  Scenario: Scheduled workflow runs on cron expression
    Given workflow definition #7 has trigger_config {"type": "schedule", "cron": "0 8 * * *"}
    When the scheduler fires at 8:00 AM
    Then a WorkflowRun is created for workflow #7
