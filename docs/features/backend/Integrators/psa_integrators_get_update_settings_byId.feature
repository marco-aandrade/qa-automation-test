# Get and Update Integrator by ID
# GET  /api/v1/integrators/settings/{id}
# PUT  /api/v1/integrators/settings/{id}
# ─────────────────────────────────────────────────────────────────────────────

Feature: Show and Update Integrator Settings

  Background:
    Given the user is authenticated with a valid JWT token
    And the user has completed two-factor verification

  # ── SUCCESS (SHOW) ────────────────────────────────────────────────────────

  Scenario: Successfully retrieve an existing integrator by ID
    Given an integrator exists with id 7 for partner 42 and type "halo"
    When I send a GET request to "/api/v1/integrators/settings/7"
    Then the response status code should be 200
    And the response body should contain "integrator.id" equal to 7

  Scenario: Retrieve integrator with get_fields=true fetches dynamic fields
    Given an integrator exists with id 7 for partner 42 and type "halo"
    And the stored Halo credentials can authenticate successfully
    When I send a GET request to "/api/v1/integrators/settings/7?get_fields=true"
    Then the response status code should be 200
    And the response body should contain "integrator" key
    And the response body should contain "fields" key with integrator-specific field options

  # ── ERROR (SHOW) ──────────────────────────────────────────────────────────

  Scenario: Returns 404 when integrator ID does not exist
    When I send a GET request to "/api/v1/integrators/settings/99999"
    Then the response status code should be 404

  # ── SUCCESS (UPDATE) ──────────────────────────────────────────────────────

  Scenario: Successfully update integrator credentials
    Given an integrator exists with id 7 for partner 42 and type "halo"
    When I send a PUT request to "/api/v1/integrators/settings/7" with body:
      """
      {
        "credentials": {
          "tenant_id": "new-tenant",
          "client_id": "new-client-id",
          "client_secret": "new-secret",
          "base_url": "https://my-company.halopsa.com"
        }
      }
      """
    Then the response status code should be 200
    And the credentials are stored re-encoded with JWE

  Scenario: Successfully update integrator status to expired
    Given an integrator exists with id 7 for partner 42 and type "halo"
    When I send a PUT request to "/api/v1/integrators/settings/7" with body:
      """
      { "status": "expired" }
      """
    Then the response status code should be 200
    And the Integrator record has status "expired"

  Scenario: Successfully update integrator config only
    Given an integrator exists with id 7 for partner 42 and type "autotask"
    When I send a PUT request to "/api/v1/integrators/settings/7" with body:
      """
      {
        "config": {
          "status_created": 10,
          "status_escalated": 11,
          "status_vijilan_escalated": 12,
          "status_closed": 13,
          "queue": 99
        }
      }
      """
    Then the response status code should be 200
    And the Integrator config is updated with the new values

  # ── ERROR (UPDATE) ────────────────────────────────────────────────────────

  Scenario: Returns 404 when updating a non-existent integrator
    When I send a PUT request to "/api/v1/integrators/settings/99999" with body:
      """
      { "status": "validated" }
      """
    Then the response status code should be 404

  Scenario: Returns 422 when updating credentials with invalid Halo fields
    Given an integrator exists with id 7 for partner 42 and type "halo"
    When I send a PUT request to "/api/v1/integrators/settings/7" with body:
      """
      {
        "credentials": {
          "tenant_id": "t"
        }
      }
      """
    Then the response status code should be 422
    And the response body should contain validation errors for "client_id"

  Scenario: Returns 422 when updating with an invalid status value
    Given an integrator exists with id 7
    When I send a PUT request to "/api/v1/integrators/settings/7" with body:
      """
      { "status": "not_a_real_status" }
      """
    Then the response status code should be 422
    And the response body should contain validation errors for "status"

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: PUT with no fields provided does not fail and returns the integrator
    Given an integrator exists with id 7
    When I send a PUT request to "/api/v1/integrators/settings/7" with body:
      """
      {}
      """
    Then the response status code should be 200

# Get Integrator by Partner ID
# POST /api/v1/integrators/settings/get-integrator
  # ── SUCCESS ──────────────────────────────────────────────────────────────

  Scenario: Successfully retrieve integrator by partner_id and type
    Given an integrator exists for partner 42 with type "halo"
    When I send a POST request to "/api/v1/integrators/settings/get-integrator" with body:
      """
      { "partner_id": 42, "integrator_type": "halo" }
      """
    Then the response status code should be 200
    And the response body should contain "integrator.partner_id" equal to 42
    And the response body should contain decoded credentials

  Scenario: Retrieve integrator with get_fields=true returns fields alongside integrator
    Given an integrator exists for partner 42 with type "autotask"
    And the stored Autotask credentials can authenticate successfully
    When I send a POST request to "/api/v1/integrators/settings/get-integrator" with body:
      """
      { "partner_id": 42, "integrator_type": "autotask", "get_fields": true }
      """
    Then the response status code should be 200
    And the response body should contain "fields" key

  # ── ERROR ─────────────────────────────────────────────────────────────────

  Scenario: Returns 404 when no integrator exists for the given partner and type
    When I send a POST request to "/api/v1/integrators/settings/get-integrator" with body:
      """
      { "partner_id": 9999, "integrator_type": "halo" }
      """
    Then the response status code should be 404
    And the response body should contain "Integrator not found"

  Scenario: Returns 422 when partner_id is missing
    When I send a POST request to "/api/v1/integrators/settings/get-integrator" with body:
      """
      { "integrator_type": "halo" }
      """
    Then the response status code should be 422

  Scenario: Returns 422 when integrator_type is not a valid PSA type
    When I send a POST request to "/api/v1/integrators/settings/get-integrator" with body:
      """
      { "partner_id": 42, "integrator_type": "unknown_psa" }
      """
    Then the response status code should be 422

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: Credentials decoding failure returns empty credentials array without 500
    Given an integrator exists for partner 42 with type "halo"
    And the stored JWE credentials are corrupted
    When I send a POST request to "/api/v1/integrators/settings/get-integrator" with body:
      """
      { "partner_id": 42, "integrator_type": "halo" }
      """
    Then the response status code should be 200
    And the "integrator.credentials" field should be an empty array