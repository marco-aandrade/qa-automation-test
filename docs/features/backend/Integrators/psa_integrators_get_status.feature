# Integrators - Get Status endpoint
# POST /api/v1/integrators/settings/statuses
# ─────────────────────────────────────────────────────────────────────────────

Feature: Fetch Ticket Statuses Per Integrator

  Background:
    Given the user is authenticated with a valid JWT token
    And the user has completed two-factor verification

  # ── SUCCESS ──────────────────────────────────────────────────────────────

  Scenario: Successfully fetch Halo ticket statuses
    When I send a POST request to "/api/v1/integrators/settings/statuses" with body:
      """
      {
        "integrator_type": "halo",
        "payload": {
          "tenant_id": "t", "client_id": "c", "client_secret": "s",
          "base_url": "https://my-company.halopsa.com"
        }
      }
      """
    Then the response status code should be 200
    And the response data is a list of objects each containing "id" and "name"

  Scenario: Successfully fetch Autotask ticket statuses
    When I send a POST request to "/api/v1/integrators/settings/statuses" with body:
      """
      {
        "integrator_type": "autotask",
        "payload": { "username": "user@c.com", "password": "pass" }
      }
      """
    Then the response status code should be 200
    And the response data is a list of objects each containing "id" and "name"
    And inactive statuses are excluded from the list

  Scenario: Successfully fetch FreshService ticket statuses
    When I send a POST request to "/api/v1/integrators/settings/statuses" with body:
      """
      {
        "integrator_type": "freshservice",
        "payload": { "token": "tk", "url": "https://co.freshservice.com" }
      }
      """
    Then the response status code should be 200
    And the response data includes statuses like "Open", "Pending", and "Resolved"

  # ── ERROR ─────────────────────────────────────────────────────────────────

  Scenario: Returns 500 when Halo API is unreachable while fetching statuses
    Given the Halo PSA API is unavailable
    When I send a POST request to "/api/v1/integrators/settings/statuses" with body:
      """
      {
        "integrator_type": "halo",
        "payload": { "tenant_id": "t", "client_id": "c", "client_secret": "s", "base_url": "https://down.halopsa.com" }
      }
      """
    Then the response status code should be 500
    And the response body should contain "Internal error"

  Scenario: Returns 500 when Autotask zone resolution fails during status fetch
    Given the Autotask zone information API returns an error
    When I send a POST request to "/api/v1/integrators/settings/statuses" with body:
      """
      {
        "integrator_type": "autotask",
        "payload": { "username": "user@c.com", "password": "pass" }
      }
      """
    Then the response status code should be 500

  Scenario: Returns 500 when FreshService returns 401 while fetching statuses
    Given the FreshService API returns HTTP 401 for the provided credentials
    When I send a POST request to "/api/v1/integrators/settings/statuses" with body:
      """
      {
        "integrator_type": "freshservice",
        "payload": { "token": "expired-token", "url": "https://co.freshservice.com" }
      }
      """
    Then the response status code should be 500

