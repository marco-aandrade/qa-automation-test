# Autotask — Queues and Statuses
# POST /api/v1/integrators/autotask/queues
# POST /api/v1/integrators/autotask/statuses
Feature: Integrators - Autotask PSA — Queues and Statuses
  As a Partner(User)
  I want to do requests on autotask API
  So I configure the Integration

Background: 
    Given User has set the parameter "Content-Type" to "application/json"
    And User has set the "Authorization" to "api-key"
    And User has set the "url" to "env-url"

    @Credentials
  Scenario: Retrieve the autotask credentials data 
    Given User has set the "partnerId" on header
    When User make a GET request to "/integrators/autotask"
    Then Response has status '200'
    And Body contains "url" : "autotask_url"
    And Body contains "api_key" : "token"

    @Credentials
  Scenario: Unable to retrieve autotask credentials due to missing partnerId parameter
    Given User has not "partnerId" on header
    When User make a GET request to "/integrators/autotask"
    Then Response has status '400'
    And Body contains "message": "Bad Request"
    And Body contains "error": "Parameter 'partnerId' not set"

    @Credentials
  Scenario: Unable to retrieve autotask credentials due to not valid partnerId parameter
    Given User has set "partnerId" with '<value>' on header
        | value   |
        | string  | 
        | boolean |
        | float   |
    When User make a GET request to "/integrators/autotask"
    Then Response has status '400'
    And Body contains "message": "Bad Request"
    And Body contains "error": "Parameter 'partnerId' with incorrect value"    

    @Credentials
  Scenario: Retrieving a existing Partner without credentials
    Given User has set an existing "partnerId" that doesn't have autotask credentials
    When User make a GET request to "/integrators/autotask"
    Then Response has status '404'
    And Body contains "message": "Not Found"
    And Body contains "error": "'partnerId' does not have credentials"      

    @Credentials
  Scenario: Unable to connect to Database when retrieving credentials
    Given User has set the "partnerId" on header
    And The database is out of service 
    When User make a GET request to "/integrators/autotask"
    Then Response has status '500'
    And Body contains "message": "Server Error"
    And Body contains "error" : "Unable to connect to Database"

    @UnHappyFlow
  Scenario: Unauthenticated requests on autotask endpoints
    Given User has set a not valid "api-token" on Authorization header
    When User make a "<method>" to "<endpoint>"
    Then Reponse has status '401'
    And Response has message "Unauthorized"

  # ── SUCCESS (QUEUES) ──────────────────────────────────────────────────────

  Scenario: Successfully list Autotask queues with valid credentials
    When I send a POST request to "/api/v1/integrators/autotask/queues" with body:
      """
      {
        "partner_id": 55,
        "payload": { "username": "user@company.com", "password": "api-secret" }
      }
      """
    Then the response status code should be 200
    And the response data is a list of objects each containing "id" and "name"
    And inactive queues are excluded

  Scenario: Autotask queue list returns empty when no active queues found
    Given the Autotask ticket fields endpoint returns a queueID field with no active picklist values
    When I send a POST request to "/api/v1/integrators/autotask/queues" with body:
      """
      {
        "partner_id": 55,
        "payload": { "username": "user@company.com", "password": "api-secret" }
      }
      """
    Then the response status code should be 200
    And the response data is an empty list

  # ── SUCCESS (STATUSES) ────────────────────────────────────────────────────

  Scenario: Successfully list Autotask statuses with valid credentials
    When I send a POST request to "/api/v1/integrators/autotask/statuses" with body:
      """
      {
        "partner_id": 55,
        "payload": { "username": "user@company.com", "password": "api-secret" }
      }
      """
    Then the response status code should be 200
    And the response data is a list of objects each containing "id" and "name"

  # ── CREDENTIAL / INTEGRATION ERRORS ──────────────────────────────────────

  Scenario: Returns 500 when Autotask zone resolution fails for queues
    Given the Autotask zoneInformation API returns HTTP 403
    When I send a POST request to "/api/v1/integrators/autotask/queues" with body:
      """
      {
        "partner_id": 55,
        "payload": { "username": "user@company.com", "password": "api-secret" }
      }
      """
    Then the response status code should be 500
    And the response body should contain "Internal error"

  Scenario: Returns 500 when Autotask zone URL is empty in the response
    Given the Autotask zoneInformation API returns HTTP 200 with an empty "url" field
    When I send a POST request to "/api/v1/integrators/autotask/statuses" with body:
      """
      {
        "partner_id": 55,
        "payload": { "username": "user@company.com", "password": "api-secret" }
      }
      """
    Then the response status code should be 500

  Scenario: Returns 500 when Autotask ticket fields API returns HTTP 401
    Given the Autotask zone resolves correctly
    And the Autotask ticket fields endpoint returns HTTP 401
    When I send a POST request to "/api/v1/integrators/autotask/queues" with body:
      """
      {
        "partner_id": 55,
        "payload": { "username": "bad-user@company.com", "password": "wrong" }
      }
      """
    Then the response status code should be 500

  # ── REQUEST VALIDATION ERRORS ────────────────────────────────────────────

  Scenario: Returns 422 when Autotask queues payload is missing username
    When I send a POST request to "/api/v1/integrators/autotask/queues" with body:
      """
      {
        "partner_id": 55,
        "payload": { "password": "pass" }
      }
      """
    Then the response status code should be 422
    And the response body should contain validation errors for "username"

  Scenario: Returns 422 when partner_id is not an integer for statuses
    When I send a POST request to "/api/v1/integrators/autotask/statuses" with body:
      """
      {
        "partner_id": "not-an-int",
        "payload": { "username": "u", "password": "p" }
      }
      """
    Then the response status code should be 422

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: Autotask zone URL has trailing slash and is correctly normalized
    Given the Autotask zone API returns "https://webservices5.autotask.net/atservicesrest/"
    When I send a POST request to "/api/v1/integrators/autotask/queues" with body:
      """
      {
        "partner_id": 55,
        "payload": { "username": "u@c.com", "password": "p" }
      }
      """
    Then the API call to fetch ticket fields is made to "https://webservices5.autotask.net/atservicesrest/v1.0/Tickets/entityInformation/fields"

# Autotask Webhook Setup (post-store handler)
  # ── SUCCESS ──────────────────────────────────────────────────────────────

  Scenario: Successfully sets up Autotask ticket and note webhooks after store
    Given a new Autotask integrator is stored for partner 55
    And Autotask credentials are valid
    When the "SetupIntegratorWebhooksJob" is processed
    Then a Ticket Webhook is created in Autotask with name "Vijilan Ticket Webhook"
    And a Ticket Note Webhook is created in Autotask with name "Vijilan Ticket Note Webhook"
    And the webhook is subscribed to create, update, and delete events
    And fields [CompanyID, TicketNumber, Description, Status, Priority, QueueID] are registered on the ticket webhook
    And field [Description] is registered on the note webhook
    And the integrator's setup column is updated with webhook IDs and GUIDs

  # ── ERROR ─────────────────────────────────────────────────────────────────

  Scenario: Webhook setup fails when Autotask auth is invalid
    Given a new Autotask integrator is stored for partner 55
    And the Autotask credentials are invalid
    When the "SetupIntegratorWebhooksJob" is processed
    Then the integrator's setup column is updated with "status" equal to "error"
    And the setup record contains an "error" message
    And the setup record contains a "failed_at" timestamp

  Scenario: Webhook setup fails when the Autotask webhook endpoint returns an error
    Given a new Autotask integrator is stored for partner 55
    And the Autotask API returns HTTP 500 when creating the ticket webhook
    When the "SetupIntegratorWebhooksJob" is processed
    Then the integrator's setup column stores the error details without rethrowing


