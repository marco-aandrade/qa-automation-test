Feature: Cribl Integration and Data Ingestion
  As a SOC engineer
  I need to manage Cribl log pipelines and monitor ingestion health
  So that security telemetry flows reliably into Praxis

  Background:
    Given the user is authenticated with a valid Portal JWT (tier: vijilan or partner)

  # ---------------------------------------------------------------------------
  # Cribl workspaces
  # ---------------------------------------------------------------------------

  Scenario: User lists Cribl workspaces
    When they GET "/api/v1/portal/cribl"
    Then the response status is 200
    And the list contains Cribl workspace objects with name and status

  Scenario: User navigates to Cribl workspaces page
    When they navigate to "/cribl/workspaces"
    Then the page lists available Cribl workspaces in the current tenant scope

  Scenario: Partner-tier user sees only their tenant's workspaces
    Given the user has role "partner_admin" for partner 42
    When they GET "/api/v1/portal/cribl"
    Then only workspaces belonging to partner 42 are returned

  # ---------------------------------------------------------------------------
  # Cribl packs
  # ---------------------------------------------------------------------------

  Scenario: User lists available Cribl data packs
    When they GET "/api/v1/portal/cribl/packs"
    Then the response lists available Cribl packs with name and description

  Scenario: User navigates to Cribl packs page
    When they navigate to "/cribl/packs"
    Then the page displays the available packs for the current tenant

  Scenario: Template MSP01 pack cannot be mutated
    Given the "templateMSP01" Cribl pack exists
    When any user attempts to modify the "templateMSP01" pack
    Then the modification is blocked with an error "templateMSP01 is a protected template"

  Scenario: User creates a new Cribl pack from a template
    Given "templateMSP01" exists as a base template
    When they create a new pack based on "templateMSP01"
    Then a copy of the pack is created with a new name
    And the original "templateMSP01" is unchanged

  # ---------------------------------------------------------------------------
  # Detection use cases (DUC library — Portal bridge)
  # ---------------------------------------------------------------------------

  Scenario: User browses the DUC library
    When they GET "/api/v1/portal/detection-use-cases"
    Then the response lists detection use case templates available for the tenant

  Scenario: User navigates to the DUC library page
    When they navigate to "/duc-library"
    Then the page shows available detection use case templates with category and description

  Scenario: User browses DUC templates (builder)
    When they navigate to "/duc-templates"
    Then the page shows the DUC builder for creating custom use cases

  Scenario: Vijilan admin publishes a new DUC to all partners
    Given the user has role "vijilan_analyst"
    When they POST to "/api/v1/portal/detection-use-cases" with a new DUC definition
    Then the DUC is available in the library for all partner tenants

  # ---------------------------------------------------------------------------
  # SOC templates (Portal bridge)
  # ---------------------------------------------------------------------------

  Scenario: User views SOC email templates
    When they GET "/api/v1/portal/soc-templates"
    Then the response lists SOC communication templates for incident notifications

  Scenario: User creates a SOC template
    When they POST to "/api/v1/portal/soc-templates" with {"name": "Critical Escalation", "body": "Dear {customer}..."}
    Then the response status is 201
    And the template is available for use in escalation workflows

  # ---------------------------------------------------------------------------
  # Ingestion sources
  # ---------------------------------------------------------------------------

  Scenario: Admin creates a syslog ingestion source
    Given the user is a platform admin
    When they POST to "/api/v1/ingestion-sources" with {"name": "Firewall Syslog", "source_type": "syslog", "parser_id": 3}
    Then the response status is 201
    And the source starts listening for events

  Scenario: Admin creates an S3 ingestion source
    When they POST to "/api/v1/ingestion-sources" with {"name": "CloudTrail S3", "source_type": "s3", "bucket": "my-audit-bucket"}
    Then the response status is 201
    And the source is configured to poll the S3 bucket for new logs

  Scenario: Ingestion source tracks cursor for resumable ingestion
    Given ingestion source #5 has processed events up to timestamp T
    When new events arrive after timestamp T
    Then only events after T are ingested (no re-processing)
    And the IngestionSourceCursor is updated to the latest event timestamp

  # ---------------------------------------------------------------------------
  # Dead-letter queue
  # ---------------------------------------------------------------------------

  Scenario: Failed events land in the DLQ
    Given an event arrives that the assigned parser cannot parse
    When the ingestion pipeline processes it
    Then an IngestionDLQ record is created with the error_reason
    And the event is NOT discarded permanently

  Scenario: DLQ items can be retried after a parser fix
    Given DLQ item #7 failed due to a parser error that is now fixed
    When the admin retries DLQ item #7
    Then the event is re-processed successfully
    And the DLQ item is removed

  Scenario: DLQ items with max retries exceeded are marked as failed
    Given DLQ item #8 has retry_count = 3 (max)
    When the admin views the DLQ
    Then item #8 is shown with status "max_retries_exceeded"
    And no further automatic retries are attempted

  # ---------------------------------------------------------------------------
  # Integrators (Portal bridge)
  # ---------------------------------------------------------------------------

  Scenario: Vijilan admin lists integration partners
    Given the user has role "vijilan_analyst"
    When they GET "/api/v1/portal/integrators"
    Then the response lists available integration partner entries

  Scenario: Admin views an integrator's supported connector types
    Given integrator "crowdstrike-integrator" exists
    When they GET "/api/v1/portal/integrators/crowdstrike-integrator"
    Then the response shows supported connector types and configuration schemas
