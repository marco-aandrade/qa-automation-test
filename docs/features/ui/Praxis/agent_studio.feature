Feature: Agent Studio
  As a SOC engineer
  I need to build, version, test, and run custom AI agents
  So that I can automate specialized investigation and response tasks

  Background:
    Given the user is authenticated as a Praxis analyst or admin

  # ---------------------------------------------------------------------------
  # Agent definition CRUD
  # ---------------------------------------------------------------------------

  Scenario: User creates a new agent definition
    When they POST to "/api/v1/agent-studio/definitions" with {"name": "Phishing Triage Agent", "instructions": "...", "model": "claude-sonnet-4-6", "tools": ["enrich_ip", "create_case"]}
    Then the response status is 201
    And the response contains an agent definition ID and version 1

  Scenario: User lists all agent definitions
    When they GET "/api/v1/agent-studio/definitions"
    Then the response status is 200
    And the list contains AgentDefinitionResponse objects scoped to the current tenant

  Scenario: User retrieves a specific agent definition
    Given agent definition #5 exists
    When they GET "/api/v1/agent-studio/definitions/5"
    Then the response status is 200
    And the detail includes instructions, model, tools, and version

  Scenario: User updates an agent definition
    Given agent definition #5 exists
    When they PATCH "/api/v1/agent-studio/definitions/5" with updated instructions
    Then the response status is 200
    And the instructions are saved

  Scenario: User deletes an agent definition
    Given agent definition #5 exists and has no active runs
    When they DELETE "/api/v1/agent-studio/definitions/5"
    Then the response status is 204

  Scenario: User duplicates an agent definition
    Given agent definition #5 exists
    When they POST to "/api/v1/agent-studio/definitions/5/duplicate"
    Then the response status is 201
    And a new agent is created with a "Copy of ..." name

  # ---------------------------------------------------------------------------
  # Templates
  # ---------------------------------------------------------------------------

  Scenario: User browses built-in agent templates
    When they GET "/api/v1/agent-studio/templates"
    Then the response lists AgentTemplateResponse objects with name, description, and category

  Scenario: User instantiates an agent from a template
    Given agent template #3 exists
    When they POST to "/api/v1/agent-studio/templates/3/instantiate" with optional variable overrides
    Then the response status is 201
    And a new AgentDefinition is created based on template #3

  # ---------------------------------------------------------------------------
  # Agent testing
  # ---------------------------------------------------------------------------

  Scenario: User runs a test invocation on an agent definition
    Given agent definition #5 exists
    When they POST to "/api/v1/agent-studio/definitions/5/test" with a sample input
    Then the response status is 202
    And an AgentRun is created in test mode

  Scenario: Test run output is captured and accessible
    Given a test run for agent #5 is completed
    When they GET "/api/v1/agent-studio/runs/{run_id}"
    Then the response includes the agent's output, reasoning trace, and tool calls

  # ---------------------------------------------------------------------------
  # Versioning
  # ---------------------------------------------------------------------------

  Scenario: Updating an agent definition creates a new version
    Given agent definition #5 is at version 3
    When they PATCH "/api/v1/agent-studio/definitions/5" with a change
    Then a new AgentVersion (version 4) is created
    And previous versions remain accessible

  Scenario: User sets up an A/B traffic split between two agent versions
    Given agent definition #5 has versions 3 and 4
    When they configure an AgentTrafficSplit with {"version_a": 3, "version_b": 4, "split_ratio": 0.5}
    Then 50% of new runs are routed to version 3 and 50% to version 4

  Scenario: Traffic split ratio must be between 0 and 1
    When they configure an AgentTrafficSplit with split_ratio 1.5
    Then the response status is 422

  # ---------------------------------------------------------------------------
  # Agent runs
  # ---------------------------------------------------------------------------

  Scenario: User lists agent execution runs
    When they GET "/api/v1/agent-studio/runs"
    Then the response lists AgentRunResponse objects with agent_definition_id, status, and timestamps

  Scenario: User retrieves a specific run detail
    Given agent run #30 exists
    When they GET "/api/v1/agent-studio/runs/30"
    Then the response includes output, reasoning, and a list of tool calls made during the run

  Scenario: User manually triggers an agent run
    Given agent definition #5 is active
    When they POST to "/api/v1/agent-studio/runs" with {"agent_definition_id": 5, "input_variables": {"incident_id": 100}}
    Then the response status is 202
    And an AgentRun is created with status "running"

  Scenario: User cancels a running agent run
    Given agent run #30 is in status "running"
    When they POST to "/api/v1/agent-studio/runs/30/cancel"
    Then the response status is 200
    And run #30 status transitions to "cancelled"

  Scenario: Cancelling a completed run returns an error
    Given agent run #30 is in status "completed"
    When they POST to "/api/v1/agent-studio/runs/30/cancel"
    Then the response status is 409

  # ---------------------------------------------------------------------------
  # Usage analytics
  # ---------------------------------------------------------------------------

  Scenario: User views agent usage statistics
    When they GET "/api/v1/agent-studio/usage"
    Then the response status is 200
    And the response contains total_runs, total_cost_usd, and per-agent breakdown

  # ---------------------------------------------------------------------------
  # Agent memory
  # ---------------------------------------------------------------------------

  Scenario: Analyst views an agent's persistent memory
    Given agent definition #5 has stored memory entries from previous runs
    When they GET "/api/v1/agents/memory" with filter for agent_definition_id=5
    Then the response returns AgentMemory records with context_key, context_value, and relevance_score

  Scenario: Agent memory is scoped to the user and agent definition
    Given user A has memory for agent #5 and user B has memory for agent #5
    When user A queries agent memory
    Then only user A's memory entries are returned

  # ---------------------------------------------------------------------------
  # Run status flow
  # ---------------------------------------------------------------------------

  Scenario Outline: Agent run status progresses correctly
    Given an agent run is created with status "queued"
    When the worker picks it up
    Then the status transitions to "<next_status>"

    Examples:
      | next_status |
      | running     |

    And when the agent completes successfully:
    Then the status transitions to "completed"
    And when the agent encounters an error:
    Then the status transitions to "failed"
