
# ─────────────────────────────────────────────────────────────────────────────
# FEATURE 8 — FreshService — Requesters, Categories, Departments
# POST /api/v1/integrators/freshservice/requesters
# POST /api/v1/integrators/freshservice/categories
# POST /api/v1/integrators/freshservice/departments
# ─────────────────────────────────────────────────────────────────────────────
Feature: Integrators - Freshservice PSA - API Data Endpoints
  As a Partner(User)
  I want to do requests on Freshservice API
  So I configure the Integration

  Background:
    Given the user is authenticated with a valid JWT token
    And the user has completed two-factor verification

  # ── REQUESTERS — SUCCESS ──────────────────────────────────────────────────

  Scenario: Successfully list active FreshService requesters with emails
    When I send a POST request to "/api/v1/integrators/freshservice/requesters" with body:
      """
      {
        "partner_id": 10,
        "payload": { "token": "valid-token", "url": "https://co.freshservice.com" }
      }
      """
    Then the response status code should be 200
    And the response data is a list of objects each containing "id" and "name"
    And each name is formatted as "FirstName (email@example.com)"
    And the list is sorted alphabetically by name
    And requesters without primary_email are excluded
    And inactive requesters are excluded

  Scenario: FreshService requesters handles pagination across multiple pages
    Given the FreshService API returns 100 requesters on page 1 and 50 on page 2
    When I send a POST request to "/api/v1/integrators/freshservice/requesters" with body:
      """
      {
        "partner_id": 10,
        "payload": { "token": "tk", "url": "https://co.freshservice.com" }
      }
      """
    Then the response status code should be 200
    And the response data contains 150 requesters in total

  Scenario: FreshService requesters returns raw data when full=true
    When I send a POST request to "/api/v1/integrators/freshservice/requesters" with body:
      """
      {
        "partner_id": 10,
        "payload": { "token": "tk", "url": "https://co.freshservice.com" },
        "full": true
      }
      """
    Then the response status code should be 200
    And the response data contains the raw requester objects from all pages

  # ── REQUESTERS — ERRORS ───────────────────────────────────────────────────

  Scenario: Returns 500 when FreshService returns 401 for requesters
    Given the FreshService API returns HTTP 401
    When I send a POST request to "/api/v1/integrators/freshservice/requesters" with body:
      """
      {
        "partner_id": 10,
        "payload": { "token": "bad-token", "url": "https://co.freshservice.com" }
      }
      """
    Then the response status code should be 500

  Scenario: Returns 422 when FreshService requesters payload is missing token
    When I send a POST request to "/api/v1/integrators/freshservice/requesters" with body:
      """
      {
        "partner_id": 10,
        "payload": { "url": "https://co.freshservice.com" }
      }
      """
    Then the response status code should be 422
    And the response body should contain validation errors for "token"

  # ── CATEGORIES — SUCCESS ─────────────────────────────────────────────────

  Scenario: Successfully list FreshService ticket categories
    When I send a POST request to "/api/v1/integrators/freshservice/categories" with body:
      """
      {
        "partner_id": 10,
        "payload": { "token": "tk", "url": "https://co.freshservice.com" }
      }
      """
    Then the response status code should be 200
    And the response data is a list of objects each containing "id" and "name"
    And the list is sorted alphabetically by name

  Scenario: FreshService categories returns empty list when no category field found
    Given the FreshService ticket_form_fields does not include a "category" field
    When I send a POST request to "/api/v1/integrators/freshservice/categories" with body:
      """
      {
        "partner_id": 10,
        "payload": { "token": "tk", "url": "https://co.freshservice.com" }
      }
      """
    Then the response status code should be 200
    And the response data is an empty list

  # ── DEPARTMENTS — SUCCESS ─────────────────────────────────────────────────

  Scenario: Successfully list FreshService departments
    When I send a POST request to "/api/v1/integrators/freshservice/departments" with body:
      """
      {
        "partner_id": 10,
        "payload": { "token": "tk", "url": "https://co.freshservice.com" }
      }
      """
    Then the response status code should be 200
    And the response data is a list of objects each containing "id" and "name"
    And the list is sorted alphabetically by name

  Scenario: FreshService departments handles pagination correctly
    Given the FreshService API returns 100 departments on page 1 and 30 on page 2
    When I send a POST request to "/api/v1/integrators/freshservice/departments" with body:
      """
      {
        "partner_id": 10,
        "payload": { "token": "tk", "url": "https://co.freshservice.com" }
      }
      """
    Then the response status code should be 200
    And the response data contains 130 departments in total

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: FreshService URL with trailing path is normalized to scheme+host only
    When I send a POST request to "/api/v1/integrators/freshservice/requesters" with body:
      """
      {
        "partner_id": 10,
        "payload": { "token": "tk", "url": "https://co.freshservice.com/api/v2/agents" }
      }
      """
    Then the response status code should be 200
    And FreshService API is called at "https://co.freshservice.com"

# ── CREDENTIAL VALIDATION — FRESHSERVICE — ERRORS ─────────────────────────────
    @Credentials
  Scenario: Retrieve the Freshservice credentials data 
    Given User has set the "partnerId" on header
    When User make a GET request to "/integrators/freshservice"
    Then Response has status '200'
    And Body contains "url" : "freshservice_url"
    And Body contains "api_key" : "token"

    @Credentials
  Scenario: Unable to retrieve Freshservice credentials due to missing partnerId parameter
    Given User has not "partnerId" on header
    When User make a GET request to "/integrators/freshservice"
    Then Response has status '400'
    And Body contains "message": "Bad Request"
    And Body contains "error": "Parameter 'partnerId' not set"

    @Credentials
  Scenario: Unable to retrieve Freshservice credentials due to not valid partnerId parameter
    Given User has set "partnerId" with '<value>' on header
        | value   |
        | string  | 
        | boolean |
        | float   |
    When User make a GET request to "/integrators/freshservice"
    Then Response has status '400'
    And Body contains "message": "Bad Request"
    And Body contains "error": "Parameter 'partnerId' with incorrect value"    

    @Credentials
  Scenario: Retrieving a existing Partner without credentials
    Given User has set an existing "partnerId" that doesn't have Freshservice credentials
    When User make a GET request to "/integrators/freshservice"
    Then Response has status '404'
    And Body contains "message": "Not Found"
    And Body contains "error": "'partnerId' does not have credentials"      

    @Credentials
  Scenario: Unable to connect to Database when retrieving credentials
    Given User has set the "partnerId" on header
    And The database is out of service 
    When User make a GET request to "/integrators/freshservice"
    Then Response has status '500'
    And Body contains "message": "Server Error"
    And Body contains "error" : "Unable to connect to Database"

    @UnHappyFlow
  Scenario: Unauthenticated requests on Freshservice endpoints
    Given User has set a not valid "api-token" on Authorization header
    When User make a "<method>" to "<endpoint>"
    Then Reponse has status '401'
    And Response has message "Unauthorized"