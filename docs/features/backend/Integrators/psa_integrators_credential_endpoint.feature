# Credential Validation (all integrators)
# POST /api/v1/integrators/settings/validate-credentials
# ─────────────────────────────────────────────────────────────────────────────
Feature: Integrator Credential Validation

  Background:
    Given the user is authenticated with a valid Bearer token
    And the user has completed two-factor verification

  # ── SUCCESS ──────────────────────────────────────────────────────────────
  Scenario: Successfully validate PSA credentials
    When I send a POST request to "/api/v1/integrators/settings/validate-credentials" with all required fields in request body
      | required_fields |
      | integrator_type |
      | tenant_id       |
      | client_id       |
      | client_secret   |
      | base_url        |
    Then the response status code should be 200
    And the response body should contain "valid" equal to true

  Scenario: Successfully validate Autotask credentials
    When I send a POST request to "/api/v1/integrators/settings/validate-credentials" with all required fields in request body
      | required_fields | value             |
      | integrator_type | autotask          |
      | payload.username        | valid@company.com |
      | payload.password        | valid-api-secret  |
    Then the response status code should be 200
    And the response body should contain "valid" equal to true

  Scenario: Successfully validate FreshService credentials
    When I send a POST request to "/api/v1/integrators/settings/validate-credentials" with all required fields in request body
      | required_fields | value             |
      | integrator_type | freshservice          |
      | payload.token        | valid-freshservice-api-token |
      | payload.url        | https://mycompany.freshservice.com  |
    Then the response status code should be 200
    And the response body should contain "valid" equal to true

  # ── CREDENTIAL ERRORS ────────────────────────────────────────────────────
  Scenario: Validation fails when Halo client_secret is wrong
    When I send a POST request to "/api/v1/integrators/settings/validate-credentials" with all required fields in request body
      | required_fields |
      | integrator_type |
      | tenant_id       |
      | client_id       |
      | client_secret   |
      | base_url        |
    But the "client_secret" field contains an incorrect value
    Then the response status code should be 200
    And the response body should contain "valid" equal to false

  Scenario: Validation fails when Autotask username does not exist
    When I send a POST request to "/api/v1/integrators/settings/validate-credentials" with all required fields in request body
      | required_fields | value             |
      | integrator_type | autotask          |
      | payload.username        | valid@company.com |
      | payload.password        | valid-api-secret  |
    But the "payload.username" field contains an email that does not exist in Autotask
    Then the response status code should be 200
    And the response body should contain "valid" equal to false

  Scenario: Validation fails when FreshService token is revoked
    When I send a POST request to "/api/v1/integrators/settings/validate-credentials" with all required fields in request body
      | required_fields | value             |
      | integrator_type | freshservice          |
      | payload.token        | valid-freshservice-api-token |
      | payload.url        | https://mycompany.freshservice.com  |
    But the "payload.token" field contains a token that has been revoked in FreshService
    Then the response status code should be 200
    And the response body should contain "valid" equal to false

  # ── REQUEST VALIDATION ERRORS ────────────────────────────────────────────
  Scenario: Returns 422 when integrator_type is missing
    When I send a POST request to "/api/v1/integrators/settings/validate-credentials" with all required fields in request body
    But the "integrator_type" field is missing is missing
    Then the response status code should be 422
    And the response body should contain validation errors for "integrator_type"

  Scenario: Returns 422 when integrator_type is not supported
    When I send a POST request to "/api/v1/integrators/settings/validate-credentials" with all required fields in request body
    But the "integrator_type" field contains an unsupported value (e.g. "unsupported_type")
    Then the response status code should be 422
    And the response body should contain validation errors for "integrator_type"

  Scenario: Returns 422 when Halo payload is missing required fields
    When I send a POST request to "/api/v1/integrators/settings/validate-credentials" with all required fields in request body
      | required_fields |
      | integrator_type |
      | tenant_id       |
      | client_id       |
      | client_secret   |
      | base_url        |
    But one of the required fields below for Halo credentials is missing
      | tenant_id       |
      | client_id       |
      | client_secret   |
      | base_url        |
    Then the response status code should be 422
    And the response body should contain validation errors for "tenant_id", "client_id", "client_secret", or "base_url" depending on which field is missing

  Scenario: Returns 422 when Halo base_url is not a valid URL
    When I send a POST request to "/api/v1/integrators/settings/validate-credentials" with all required fields in request body
      | required_fields |
      | integrator_type |
      | tenant_id       |
      | client_id       |
      | client_secret   |
      | base_url        |
    But the "base_url" field contains an invalid URL (e.g. "not-a-url")
    Then the response status code should be 422
    And the response body should contain validation errors for "base_url"

  Scenario: Returns 422 when FreshService payload is missing token
    When I send a POST request to "/api/v1/integrators/settings/validate-credentials" with all required fields in request body
      | required_fields | value             |
      | integrator_type | freshservice          |
      | payload.token        | valid-freshservice-api-token |
      | payload.url        | https://mycompany.freshservice.com  |
    But the "payload.token" field is missing
    Then the response status code should be 422
    And the response body should contain validation errors for "token"

  # ── EDGE CASES ───────────────────────────────────────────────────────────
  Scenario: Returns 422 when payload is not an array
    When I send a POST request to "/api/v1/integrators/settings/validate-credentials" with all required fields in request body
    But the "payload" field is missing is not array
    Then the response status code should be 422
    And the response body should contain validation errors for "payload"

  Scenario: Unauthenticated request returns 401
    Given the user is not authenticated
    When I send a POST request to "/api/v1/integrators/settings/validate-credentials" with all required fields in request body
    Then the response status code should be 401