Feature: Security Hardening and Data Protection
  As the Praxis platform
  I must enforce security best practices
  So that customer data is protected and the platform is not exploited

  # ---------------------------------------------------------------------------
  # Secret and credential security
  # ---------------------------------------------------------------------------

  Scenario: Integration credentials are stored encrypted at rest
    Given an IntegrationAccount is created with API key "cs-secret-key"
    When the account is retrieved from the database
    Then the raw API key is NOT stored in plaintext
    And the key is encrypted using the configured KEK (AWS KMS or local)

  Scenario: Platform warns on startup if INTEGRATION_ENCRYPTION_KEY is missing in production
    Given the environment is production
    And INTEGRATION_ENCRYPTION_KEY is not set
    When the application starts
    Then a warning is logged indicating missing encryption configuration

  Scenario: WEBHOOK_SECRET missing in production generates a startup warning
    Given the environment is production
    And WEBHOOK_SECRET is not set
    When the application starts
    Then a warning is logged about the missing webhook secret

  Scenario: API responses never expose raw credentials
    When any GET endpoint returns integration, credential, or connector data
    Then the response body does not contain raw API keys, passwords, or tokens
    And sensitive fields are masked with "***" or omitted

  # ---------------------------------------------------------------------------
  # Praxis never writes directly to Portal DB
  # ---------------------------------------------------------------------------

  Scenario: Praxis routes all Portal mutations through devmsp-backend HTTP API
    Given a mutation is needed on Portal data (ticket, asset, connector)
    When Praxis processes that mutation
    Then Praxis sends an HTTP request to devmsp-backend
    And Praxis does NOT connect directly to the Portal MySQL/PostgreSQL database

  Scenario: Portal HTTP bridge enforces EnsureServiceAccount middleware
    Given a request arrives at a praxis.php route in devmsp-backend
    When the JwtMiddleware and EnsureServiceAccount middleware evaluate it
    Then unauthenticated or non-service-account requests are rejected with 401/403

  # ---------------------------------------------------------------------------
  # Audit log integrity
  # ---------------------------------------------------------------------------

  Scenario: Audit log entries form an unbroken SHA-256 hash chain
    Given 100 audit log entries exist
    When the hash chain is verified
    Then each entry's entry_hash = SHA256(prev_hash + payload)
    And no gaps or inconsistencies exist

  Scenario: Platform admin action is recorded in the audit log
    Given a platform admin performs a sensitive action (delete user, update SLA)
    When the action completes
    Then an AuditLog entry is created with the admin's actor_user_id and event_type

  # ---------------------------------------------------------------------------
  # Soft-delete and data recovery
  # ---------------------------------------------------------------------------

  Scenario: Deleting a case soft-deletes it with a timestamp
    Given case #42 exists
    When they DELETE "/api/v1/cases/42"
    Then the response status is 204
    And case #42 has a non-null deleted_at timestamp in the database
    And case #42 no longer appears in GET "/api/v1/cases"

  Scenario: Soft-deleted data can be restored by a platform admin
    Given case #42 has deleted_at set
    When a platform admin issues a restore command
    Then case #42's deleted_at is set to null
    And the case reappears in the active case list

  # ---------------------------------------------------------------------------
  # Idempotency
  # ---------------------------------------------------------------------------

  Scenario: Duplicate webhook delivery does not create duplicate events
    Given an inbound webhook event with ID "evt-abc123" has already been processed
    When the same event is delivered again (replay attack / network retry)
    Then the duplicate is detected via ActionIdempotency
    And no duplicate detection, case, or action is created

  # ---------------------------------------------------------------------------
  # CORS and security headers
  # ---------------------------------------------------------------------------

  Scenario: CORS policy only allows configured origins
    Given CORS is configured for "https://portal.vijilan.com"
    When a cross-origin request arrives from "https://attacker.com"
    Then the response does not include "Access-Control-Allow-Origin: https://attacker.com"

  Scenario: Health check endpoint is publicly accessible without auth
    When an anonymous GET is made to "/health"
    Then the response status is 200
    And the response does not expose internal system details

  # ---------------------------------------------------------------------------
  # MFA enforcement
  # ---------------------------------------------------------------------------

  Scenario: Platform admin can enforce MFA for all users in a tenant
    Given a tenant policy requires MFA
    When a user in that tenant logs in without MFA enabled
    Then they are redirected to the MFA setup flow before gaining access

  # ---------------------------------------------------------------------------
  # Rate limiting
  # ---------------------------------------------------------------------------

  Scenario: Repeated failed login attempts are rate-limited
    Given a user submits 10 incorrect passwords in 60 seconds
    When the 11th request arrives
    Then the response status is 429 (Too Many Requests)
    And a retry-after header is included

  # ---------------------------------------------------------------------------
  # Tenant data isolation
  # ---------------------------------------------------------------------------

  Scenario: Praxis user cannot access another tenant's cases
    Given user A belongs to tenant /platform/partner1
    And case #99 belongs to tenant /platform/partner2
    When user A tries to GET "/api/v1/cases/99"
    Then the response status is 404 (not 403, to avoid confirming existence)

  Scenario: Praxis user cannot access another tenant's agent definitions
    Given user A belongs to tenant /platform/partner1
    And agent definition #50 belongs to tenant /platform/partner2
    When user A GETs "/api/v1/agent-studio/definitions/50"
    Then the response status is 404

  Scenario: Tenant data is not leaked in paginated list endpoints
    Given user A belongs to tenant /platform/partner1
    When user A GETs any paginated list endpoint
    Then no records belonging to other tenants appear in any page of results
