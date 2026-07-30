Feature: Admin Suite
  As a Praxis platform administrator
  I need to manage system-wide settings, users, SLA policies, and integrations
  So that the platform is correctly configured for all partner tenants

  Background:
    Given the user is authenticated as a platform admin (is_platform_admin=true)

  # ---------------------------------------------------------------------------
  # IAM — User and role management
  # ---------------------------------------------------------------------------

  Scenario: Admin lists all platform users
    When they GET "/api/v1/users"
    Then the response status is 200
    And the list contains User objects with email, is_active, and is_platform_admin flags

  Scenario: Admin invites a new user via email
    When they POST to "/api/v1/invitations" with {"email": "newanalyst@partner.com", "tenant_node_id": 5, "role_id": 2}
    Then the response status is 201
    And a UserInvitation is created with status "pending"
    And an invitation email is sent to "newanalyst@partner.com"

  Scenario: Invited user accepts their invitation
    Given a UserInvitation with a valid token exists for "newanalyst@partner.com"
    When they POST to "/api/v1/accept-invite" with the invitation token and their chosen password
    Then the response status is 200
    And a new Praxis User account is created and activated
    And the UserInvitation status changes to "accepted"

  Scenario: Expired invitation token is rejected
    Given a UserInvitation that expired 24 hours ago
    When the user tries to accept it
    Then the response status is 410 (Gone) or 400 with "Invitation expired"

  Scenario: Admin creates a new role
    When they POST to "/api/v1/roles" with {"name": "tier1_analyst", "max_scope": "partner"}
    Then the response status is 201
    And the role appears in the roles list

  Scenario: Admin assigns a role to a user with an expiry date
    When they POST to create a UserRoleBinding for user #10 with role #3 in tenant_node #5 and expires_at "2027-01-01"
    Then the binding is created
    And after the expiry date the binding is no longer honored

  Scenario: Admin creates a service account
    When they POST to "/api/v1/service-accounts" with {"name": "SIEM Ingestor", "tenant_node_id": 5}
    Then the response status is 201
    And an API key is returned (shown once only)
    And subsequent GETs do not expose the key value

  # ---------------------------------------------------------------------------
  # Autonomy policies
  # ---------------------------------------------------------------------------

  Scenario: Admin views current autonomy policies
    When they GET "/api/v1/autonomy"
    Then the response lists AutonomyPolicy objects with max_auto_impact and approval_from settings

  Scenario: Admin updates the autonomy policy for a tenant
    When they PATCH "/api/v1/autonomy/{tenant_id}" with {"max_auto_impact": "low"}
    Then the response status is 200
    And future action executions for that tenant are limited to impact level "low"

  Scenario: Actions exceeding the autonomy policy auto-require approval
    Given the autonomy policy for tenant T sets max_auto_impact to "low"
    When an AI agent proposes a "high" impact action
    Then the decision is "approval_required" regardless of any other configuration

  # ---------------------------------------------------------------------------
  # SLA policies
  # ---------------------------------------------------------------------------

  Scenario: Admin creates an SLA policy
    When they POST to "/api/v1/sla" with {"name": "Gold", "severity_mapping": {"critical": 1, "high": 4, "medium": 24}, "response_time_hours": 1, "resolution_time_hours": 8}
    Then the response status is 201
    And the SLA policy is available for assignment to tenant nodes

  Scenario: Admin lists all SLA policies
    When they GET "/api/v1/sla"
    Then the response lists all SLAPolicy objects

  Scenario: SLA breach triggers an alert
    Given a case has an SLA policy with resolution_time_hours=4
    And the case has been open for 4 hours without resolution
    When the SLA monitor evaluates the case
    Then the case.sla_status changes to "breached"
    And a notification is sent to the assigned analyst

  # ---------------------------------------------------------------------------
  # Parsers
  # ---------------------------------------------------------------------------

  Scenario: Admin creates a new log parser
    When they POST to "/api/v1/parsers" with {"name": "Cisco ASA Parser", "input_format": "syslog", "parser_logic": "..."}
    Then the response status is 201
    And the parser is available for use in ingestion sources

  Scenario: Admin previews a parser against sample input
    Given parser #3 exists
    When they POST to "/api/v1/parser-preview" with {"parser_id": 3, "sample_input": "...syslog line..."}
    Then the response shows the parsed JSON output and any errors

  Scenario: Admin saves a parser source
    When they POST to "/api/v1/parser-source" with updated parser logic
    Then the response status is 200
    And the new version is saved

  Scenario: Admin lists all parsers
    When they GET "/api/v1/parsers"
    Then the response lists Parser objects with name, version, and input_format

  Scenario: Admin edits an existing parser
    Given parser #3 exists
    When they PATCH "/api/v1/parsers/3" with updated parser_logic
    Then the response status is 200

  Scenario: Admin deletes an unused parser
    Given parser #3 is not used by any ingestion source
    When they DELETE "/api/v1/parsers/3"
    Then the response status is 204

  # ---------------------------------------------------------------------------
  # Ingestion sources
  # ---------------------------------------------------------------------------

  Scenario: Admin creates an ingestion source
    When they POST to "/api/v1/ingestion-sources" with {"name": "Prod Firewall", "source_type": "syslog", "parser_id": 3}
    Then the response status is 201
    And the source starts ingesting events

  Scenario: Admin views dead-letter queue items
    When they GET "/api/v1/ingestion-dlq"
    Then the response lists failed-ingestion records with error_reason and retry_count

  Scenario: Admin retries a dead-letter queue item
    Given a DLQ item #7 with retry_count < 3
    When the admin triggers a retry
    Then the item is reprocessed and removed from the DLQ on success

  # ---------------------------------------------------------------------------
  # Branding
  # ---------------------------------------------------------------------------

  Scenario: Admin customizes tenant branding
    When they POST to "/api/v1/branding" with {"tenant_node_id": 5, "logo_url": "https://cdn.partner.com/logo.png", "primary_color": "#0047AB"}
    Then the response status is 201
    And the branding is applied to the partner's Praxis environment

  Scenario: Branding update replaces existing branding
    Given TenantBranding for tenant #5 exists
    When they PATCH "/api/v1/branding" with an updated primary_color
    Then the response status is 200
    And the new color is applied

  # ---------------------------------------------------------------------------
  # Email configuration
  # ---------------------------------------------------------------------------

  Scenario: Admin configures email notification settings
    When they POST to "/api/v1/email-config" with SMTP credentials and sender address
    Then the response status is 201
    And future notifications use the configured SMTP provider

  # ---------------------------------------------------------------------------
  # Webhooks
  # ---------------------------------------------------------------------------

  Scenario: Admin creates an outbound webhook endpoint
    When they POST to "/api/v1/webhooks" with {"url": "https://siem.partner.com/events", "events": ["incident.created", "case.escalated"]}
    Then the response status is 201
    And the webhook fires when the subscribed events occur

  Scenario: Inbound webhook is authenticated before processing
    Given a webhook endpoint exists at "/api/v1/webhooks/{id}/ingest"
    When an inbound POST arrives without a valid HMAC signature
    Then the response status is 401 and the event is discarded

  # ---------------------------------------------------------------------------
  # MSSP (multi-tenant management)
  # ---------------------------------------------------------------------------

  Scenario: Admin views all tenants in the MSSP dashboard
    When they GET "/api/v1/mssp"
    Then the response lists all partner tenants with health and incident counts

  Scenario: Admin views a specific tenant's details
    Given tenant_id 10 exists
    When they GET "/api/v1/mssp/tenants/10"
    Then the response returns tenant details including sla_status and open_case_count

  Scenario: Admin provisions a new partner tenant
    When they POST to "/api/v1/provisioning" with {"tenant_name": "New Partner Corp"}
    Then the response status is 201
    And a new TenantNode is created at /platform/new-partner-corp

  # ---------------------------------------------------------------------------
  # System settings and observability
  # ---------------------------------------------------------------------------

  Scenario: Admin reads a global system setting
    When they GET "/api/v1/system-settings?key=max_ai_budget_usd"
    Then the response returns the current setting value

  Scenario: Admin updates a global system setting
    When they PUT "/api/v1/system-settings" with {"key": "max_ai_budget_usd", "value": "5000"}
    Then the response status is 200
    And the new value takes effect immediately

  Scenario: Admin views Prometheus metrics
    When they GET "/metrics"
    Then the response contains Prometheus-formatted counters for request_count, llm_latency, and adapter_errors

  # ---------------------------------------------------------------------------
  # Calibration
  # ---------------------------------------------------------------------------

  Scenario: Admin tunes detection severity thresholds
    When they PATCH "/api/v1/calibration" with {"detection_rule_id": 8, "severity_threshold": 0.75}
    Then the response status is 200
    And detection rule #8 only fires when confidence exceeds 0.75

  # ---------------------------------------------------------------------------
  # AI budget management
  # ---------------------------------------------------------------------------

  Scenario: Admin sets a monthly AI spend budget for a tenant
    When they POST to "/api/v1/ai-budget" with {"tenant_node_id": 5, "monthly_budget_usd": 1000}
    Then the response status is 201
    And new AI runs for tenant 5 are blocked when the budget is exhausted

  Scenario: AI run is blocked when monthly budget is exceeded
    Given tenant 5 has spent $1000 of their $1000 budget this month
    When an agent run is triggered for tenant 5
    Then the run is rejected with "AI budget exhausted for this period"

  # ---------------------------------------------------------------------------
  # Audit log
  # ---------------------------------------------------------------------------

  Scenario: Admin queries the audit log
    When they GET "/api/v1/audit?user_id=10&event_type=case.created"
    Then the response returns AuditLog records matching the filters

  Scenario: Audit log is tamper-evident via hash chain
    Given audit log entries have prev_hash and entry_hash fields
    When the admin runs the audit integrity check
    Then the hash chain is valid (each entry's prev_hash matches the previous entry's entry_hash)

  Scenario: Modifying an audit log entry breaks the hash chain
    Given the audit log has entries with a valid hash chain
    When an entry is modified directly in the database
    Then the integrity check reports a broken chain at that entry
