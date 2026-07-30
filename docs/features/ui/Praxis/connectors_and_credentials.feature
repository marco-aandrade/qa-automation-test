Feature: Connectors and Credentials
  As a SOC engineer with Portal access
  I need to manage data source connectors and credentials
  So that Praxis can ingest security telemetry from customer environments

  Background:
    Given the user is authenticated with a valid Portal JWT

  # ---------------------------------------------------------------------------
  # Connectors — list and filters
  # ---------------------------------------------------------------------------

  Scenario: User lists all connectors
    When they GET "/api/v1/portal/connectors"
    Then the response status is 200
    And the response contains a paginated list of connector objects

  Scenario: User filters connectors by status
    When they GET "/api/v1/portal/connectors?status=online"
    Then only online connectors are returned

  Scenario: User searches connectors by name
    When they GET "/api/v1/portal/connectors?search=CrowdStrike"
    Then only connectors with "CrowdStrike" in their name are returned

  Scenario: User retrieves available connector filter options
    When they GET "/api/v1/portal/connectors/filters"
    Then the response returns available filter criteria (types, statuses, integrators)

  Scenario: User retrieves subscribers with active connectors
    When they GET "/api/v1/portal/connectors/subscribers"
    Then the response returns companies that have at least one configured connector

  Scenario: User retrieves connector creation options for a specific company
    Given company_id 7 exists
    When they GET "/api/v1/portal/connectors/create-options?company_id=7"
    Then the response returns available connector types and eligible credentials for company 7

  # ---------------------------------------------------------------------------
  # Connector detail
  # ---------------------------------------------------------------------------

  Scenario: User retrieves a specific connector by UUID
    Given connector "abc-123-uuid" exists
    When they GET "/api/v1/portal/connectors/abc-123-uuid"
    Then the response status is 200
    And the connector detail includes type, status, config, and linked credential

  Scenario: Retrieving an out-of-scope connector returns 404
    Given connector "xyz-999-uuid" belongs to a different tenant
    When the user GETs "/api/v1/portal/connectors/xyz-999-uuid"
    Then the response status is 404

  # ---------------------------------------------------------------------------
  # Connector creation and editing
  # ---------------------------------------------------------------------------

  Scenario: User creates a new connector
    When they POST to "/api/v1/portal/connectors" with valid connector data (type, company_id, credential_id)
    Then the response status is 201
    And the new connector appears in the connectors list

  Scenario: Connector edit swaps the credential only
    Given connector "abc-123-uuid" exists with credential_id "cred-old"
    When they PUT "/api/v1/portal/connectors/abc-123-uuid" with {"credential_id": "cred-new"}
    Then the response status is 200
    And the connector's credential_id is updated to "cred-new"
    And the connector type and configuration are unchanged

  Scenario: Connector enable and disable are available actions
    Given connector "abc-123-uuid" exists
    When they POST to "/api/v1/portal/connectors/abc-123-uuid/enable"
    Then the response status is 200
    And the connector status changes to "enabled"

    When they POST to "/api/v1/portal/connectors/abc-123-uuid/disable"
    Then the response status is 200
    And the connector status changes to "disabled"

  # ---------------------------------------------------------------------------
  # Credentials vault
  # ---------------------------------------------------------------------------

  Scenario: User lists all credentials
    When they GET "/api/v1/portal/credentials"
    Then the response status is 200
    And the list contains credential objects with id, name, and type (no raw secrets)

  Scenario: Credential response never exposes raw secret values
    When they GET "/api/v1/portal/credentials"
    Then no credential response object contains a raw API key, password, or token
    And sensitive fields are masked or omitted

  Scenario: User creates a new credential
    When they POST to "/api/v1/portal/credentials" with {"name": "CrowdStrike Prod", "type": "api_key", "value": "cs-key-secret"}
    Then the response status is 201
    And the credential is stored encrypted in the Portal
    And the response does not echo back the secret value

  Scenario: User updates a credential (rotates the secret)
    Given credential "cred-old" exists
    When they PUT "/api/v1/portal/credentials/cred-old" with a new secret value
    Then the response status is 200
    And the credential is updated with the new encrypted value
    And connectors using this credential automatically pick up the new value

  Scenario: Credentials are tenant-scoped
    Given the user has role "partner_admin" scoped to partner_id 42
    When they GET "/api/v1/portal/credentials"
    Then only credentials belonging to partner 42 are returned

  # ---------------------------------------------------------------------------
  # Praxis integrations (native, non-bridge)
  # ---------------------------------------------------------------------------

  Scenario: User lists Praxis-native integration accounts
    When they GET "/api/v1/integrations"
    Then the response status is 200
    And the list contains IntegrationAccount objects with provider, name, and is_enabled

  Scenario: User views integration health
    When they GET "/api/v1/integration-health"
    Then the response returns the last check status for each integration (healthy/degraded/down)

  Scenario: Integration degrades to dry-run when credentials are missing
    Given integration account for "crowdstrike" has no valid credential
    When Praxis tries to execute a CrowdStrike action
    Then the action runs in "dry_run" mode
    And the execution log indicates "dry-run: credential not configured"

  Scenario: Praxis integration with 17 supported providers
    When they GET "/api/v1/integrations"
    Then the list includes entries for: CrowdStrike, SentinelOne, Defender, Okta, Entra, M365, Jira, ServiceNow, PagerDuty, OpsGenie, Slack, Teams, Elastic, VirusTotal, Shodan, MISP, AbuseIPDB

  # ---------------------------------------------------------------------------
  # PSA integrations
  # ---------------------------------------------------------------------------

  Scenario: User configures a PSA integration (e.g., ConnectWise, Autotask)
    When they GET "/api/v1/psa-integrations"
    Then the response lists available PSA connector types and their configuration fields

  Scenario: PSA wizard renders multiselect config fields
    Given a PSA integration type with a multiselect configuration option
    When the user opens the PSA integration creation wizard
    Then multiselect dropdown fields are rendered for the configuration options
