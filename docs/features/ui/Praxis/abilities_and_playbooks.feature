Feature: Abilities and Playbooks
  As a SOC engineer
  I need to manage the action library and playbook templates
  So that automated and manual response tasks are consistently defined

  Background:
    Given the user is authenticated as a Praxis analyst or admin

  # ---------------------------------------------------------------------------
  # Ability library — list and detail
  # ---------------------------------------------------------------------------

  Scenario: User browses the abilities library
    When they GET "/api/v1/abilities"
    Then the response status is 200
    And the list contains Ability objects with name, category, provider, and risk_level

  Scenario: User searches abilities by category
    When they GET "/api/v1/abilities?category=containment"
    Then only containment-category abilities are returned

  Scenario: User filters abilities by provider
    When they GET "/api/v1/abilities?provider=crowdstrike"
    Then only CrowdStrike abilities are returned

  Scenario: User retrieves a specific ability by slug
    Given ability "block-ip" exists
    When they GET "/api/v1/abilities/block-ip"
    Then the response status is 200
    And the response includes input_schema, output_schema, reversible, and risk_level

  # ---------------------------------------------------------------------------
  # Ability risk levels and approval requirements
  # ---------------------------------------------------------------------------

  Scenario Outline: High-impact abilities require approval by default
    Given ability "<ability_slug>" has risk_level "<risk>"
    When an AI agent proposes executing it
    Then the default requires_approval is "<requires_approval>"

    Examples:
      | ability_slug        | risk        | requires_approval |
      | isolate-endpoint    | critical    | true              |
      | block-domain        | high        | true              |
      | enrich-incident     | low         | false             |
      | notify-team         | low         | false             |

  Scenario: Tenant override changes approval requirement for an ability
    Given ability "block-domain" has requires_approval=true globally
    And an AbilityTenantOverride for tenant #5 sets override_requires_approval=false
    When a user in tenant #5 triggers "block-domain"
    Then the action executes without an approval step

  # ---------------------------------------------------------------------------
  # Custom ability CRUD (admin)
  # ---------------------------------------------------------------------------

  Scenario: Admin creates a custom ability
    Given the user is a platform admin
    When they POST to "/api/v1/abilities" with {"name": "isolate-vm", "category": "containment", "provider": "vsphere", "input_schema": {...}, "reversible": true, "risk_level": "high"}
    Then the response status is 201
    And the custom ability appears in the abilities library

  Scenario: Admin updates an ability
    Given ability "block-ip" exists
    When the admin PATCHes "/api/v1/abilities/block-ip" with updated input_schema
    Then the response status is 200
    And the new schema is applied

  Scenario: Admin disables an ability
    Given ability "block-ip" is enabled
    When the admin PATCHes "/api/v1/abilities/block-ip" with {"disabled_reason": "Deprecated — use block-ip-v2"}
    Then ability "block-ip" is disabled
    And agents that attempt to use "block-ip" receive a "disabled" error

  Scenario: Non-admin cannot create or modify abilities
    Given the user is not a platform admin
    When they POST to "/api/v1/abilities"
    Then the response status is 403

  # ---------------------------------------------------------------------------
  # Playbooks (workflow templates)
  # ---------------------------------------------------------------------------

  Scenario: Admin lists playbook templates
    When they GET "/api/v1/playbooks"
    Then the response lists WorkflowDefinition objects with is_template=true

  Scenario: Admin creates a playbook template
    Given the user is a platform admin
    When they POST to "/api/v1/playbooks" with a workflow graph and set is_template=true
    Then the response status is 201
    And the playbook appears in the templates list

  Scenario: Analyst instantiates a playbook to create a runnable workflow
    Given playbook template "phishing-response" exists
    When they POST to instantiate it
    Then a new WorkflowDefinition is created with is_template=false
    And it inherits the graph from "phishing-response"

  Scenario: Playbook template changes do not affect already-instantiated workflows
    Given playbook template "phishing-response" has been instantiated as workflow #7
    When the admin updates the template's graph
    Then workflow #7's graph remains unchanged

  # ---------------------------------------------------------------------------
  # Abilities on the /admin/abilities screen
  # ---------------------------------------------------------------------------

  Scenario: Platform admin views abilities with tenant override indicators
    When they navigate to "/admin/abilities"
    Then the page lists all abilities
    And abilities with per-tenant overrides show an indicator badge

  Scenario: Platform admin filters abilities by risk level
    When they navigate to "/admin/abilities?risk_level=critical"
    Then only critical-risk abilities are shown

  # ---------------------------------------------------------------------------
  # Ability autonomy tags
  # ---------------------------------------------------------------------------

  Scenario: Ability is tagged with its autonomy level in the UI
    Given ability "isolate-endpoint" requires approval
    When the user views the ability in the library
    Then the ability shows an "Approval Required" autonomy tag

  Scenario: Low-risk auto-execute abilities show an "Auto-Execute" tag
    Given ability "notify-team" has requires_approval=false
    When the user views the ability in the library
    Then the ability shows an "Auto-Execute" autonomy tag
