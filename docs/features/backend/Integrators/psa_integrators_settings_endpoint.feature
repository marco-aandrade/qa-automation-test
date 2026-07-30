# Store Integrator
# POST /api/v1/integrators/settings
# ─────────────────────────────────────────────────────────────────────────────
Feature: Store Integrator Settings

  Background:
    Given the user is authenticated with a valid JWT token
    And the user has completed two-factor verification

  # ── SUCCESS ──────────────────────────────────────────────────────────────
  Scenario: Successfully create a Halo integrator for a partner
    Given no Halo integrator exists for partner 42
    When I send a POST request to "/api/v1/integrators/settings" with body:
      """
      {
        "partner_id": 42,
        "integrator_type": "halo",
        "credentials": {
          "tenant_id": "t1",
          "client_id": "c1",
          "client_secret": "s1",
          "base_url": "https://company.halopsa.com"
        },
        "config": {
          "status_created": 1,
          "status_escalated": 2,
          "status_vijilan_escalated": 3,
          "status_closed": 4,
          "ticket_type_alert": 10,
          "ticket_type_incident": 11,
          "ticket_type_request": 12
        }
      }
      """
    Then the response status code should be 201
    And the response body should contain an "id" field
    And an Integrator record is created with partner_id 42 and type "halo"
    And credentials are stored JWE-encoded
    And the initial status is "new"
    And a "ValidateIntegratorCredentialsJob" is dispatched
    And a "SetupIntegratorWebhooksJob" is not dispatched

  Scenario: Successfully create an Autotask integrator and setup webhooks
    Given no Autotask integrator exists for partner 55
    When I send a POST request to "/api/v1/integrators/settings" with body:
      """
      {
        "partner_id": 55,
        "integrator_type": "autotask",
        "credentials": {
          "username": "user@company.com",
          "password": "api-secret"
        },
        "config": {
          "status_created": 1,
          "status_escalated": 2,
          "status_vijilan_escalated": 3,
          "status_closed": 4,
          "queue": 29683442
        }
      }
      """
    Then the response status code should be 201
    And a "ValidateIntegratorCredentialsJob" is dispatched
    And a "SetupIntegratorWebhooksJob" is dispatched

  Scenario: Successfully create a FreshService integrator with optional fields
    Given no FreshService integrator exists for partner 10
    When I send a POST request to "/api/v1/integrators/settings" with body:
      """
      {
        "partner_id": 10,
        "integrator_type": "freshservice",
        "credentials": {
          "token": "fs-api-token",
          "url": "https://mycompany.freshservice.com"
        },
        "config": {
          "status_created": 2,
          "status_escalated": 3,
          "status_vijilan_escalated": 3,
          "status_closed": 5,
          "requester": null,
          "category": 7,
          "tag": "vijilan"
        }
      }
      """
    Then the response status code should be 201
    And the response body should contain an "id" field

  Scenario: Store integrator with explicit status
    Given no Halo integrator exists for partner 99
    When I send a POST request to "/api/v1/integrators/settings" with body:
      """
      {
        "partner_id": 99,
        "integrator_type": "halo",
        "credentials": { "tenant_id": "t", "client_id": "c", "client_secret": "s", "base_url": "https://x.halopsa.com" },
        "config": { "status_created": 1, "status_escalated": 2, "status_vijilan_escalated": 3, "status_closed": 4, "ticket_type_alert": 1, "ticket_type_incident": 2, "ticket_type_request": 3 },
        "status": "validated"
      }
      """
    Then the response status code should be 201
    And the Integrator record has status "validated"

  # ── INTEGRATION ERRORS ───────────────────────────────────────────────────

  Scenario: Returns 400 when an integrator already exists for partner and type
    Given a Halo integrator already exists for partner 42
    When I send a POST request to "/api/v1/integrators/settings" with body:
      """
      {
        "partner_id": 42,
        "integrator_type": "halo",
        "credentials": { "tenant_id": "t", "client_id": "c", "client_secret": "s", "base_url": "https://x.halopsa.com" },
        "config": { "status_created": 1, "status_escalated": 2, "status_vijilan_escalated": 3, "status_closed": 4, "ticket_type_alert": 1, "ticket_type_incident": 2, "ticket_type_request": 3 }
      }
      """
    Then the response status code should be 400
    And the response body should contain "Integrator settings already exist for this partner"

  # ── REQUEST VALIDATION ERRORS ────────────────────────────────────────────

  Scenario: Returns 422 when partner_id is missing
    When I send a POST request to "/api/v1/integrators/settings" with body:
      """
      {
        "integrator_type": "halo",
        "credentials": {},
        "config": {}
      }
      """
    Then the response status code should be 422
    And the response body should contain validation errors for "partner_id"

  Scenario: Returns 422 when Autotask config is missing queue field
    When I send a POST request to "/api/v1/integrators/settings" with body:
      """
      {
        "partner_id": 55,
        "integrator_type": "autotask",
        "credentials": { "username": "u", "password": "p" },
        "config": {
          "status_created": 1,
          "status_escalated": 2,
          "status_vijilan_escalated": 3,
          "status_closed": 4
        }
      }
      """
    Then the response status code should be 422
    And the response body should contain validation errors for "queue"

  Scenario: Returns 422 when Halo config is missing ticket_type fields
    When I send a POST request to "/api/v1/integrators/settings" with body:
      """
      {
        "partner_id": 42,
        "integrator_type": "halo",
        "credentials": { "tenant_id": "t", "client_id": "c", "client_secret": "s", "base_url": "https://x.halopsa.com" },
        "config": {
          "status_created": 1,
          "status_escalated": 2,
          "status_vijilan_escalated": 3,
          "status_closed": 4
        }
      }
      """
    Then the response status code should be 422
    And the response body should contain validation errors for "ticket_type_alert"
    And the response body should contain validation errors for "ticket_type_incident"
    And the response body should contain validation errors for "ticket_type_request"

  Scenario: Returns 422 when status value is not allowed
    When I send a POST request to "/api/v1/integrators/settings" with body:
      """
      {
        "partner_id": 1,
        "integrator_type": "halo",
        "credentials": { "tenant_id": "t", "client_id": "c", "client_secret": "s", "base_url": "https://x.halopsa.com" },
        "config": { "status_created": 1, "status_escalated": 2, "status_vijilan_escalated": 3, "status_closed": 4, "ticket_type_alert": 1, "ticket_type_incident": 2, "ticket_type_request": 3 },
        "status": "invalid_status"
      }
      """
    Then the response status code should be 422
    And the response body should contain validation errors for "status"

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: Freshservice tag is optional and can be null
    Given no FreshService integrator exists for partner 77
    When I send a POST request to "/api/v1/integrators/settings" with body:
      """
      {
        "partner_id": 77,
        "integrator_type": "freshservice",
        "credentials": { "token": "t", "url": "https://x.freshservice.com" },
        "config": { "status_created": 2, "status_escalated": 3, "status_vijilan_escalated": 3, "status_closed": 5, "category": 7 }
      }
      """
    Then the response status code should be 201

  Scenario: Freshservice requester is optional and can be null
    Given no FreshService integrator exists for partner 78
    When I send a POST request to "/api/v1/integrators/settings" with body:
      """
      {
        "partner_id": 78,
        "integrator_type": "freshservice",
        "credentials": { "token": "t", "url": "https://x.freshservice.com" },
        "config": { "status_created": 2, "status_escalated": 3, "status_vijilan_escalated": 3, "status_closed": 5, "requester": null, "category": 7 }
      }
      """
    Then the response status code should be 201