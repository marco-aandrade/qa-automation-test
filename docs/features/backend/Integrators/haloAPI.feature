Feature: Integrators - Halo - API
  As a Partner(I)
  I want to do requests on Halo API
  So I configure the Integration

Background: 
    Given I set the parameter "Content-Type" to "application/json"
    And I set the "Authorization" to "api-key"
    And I set the "url" to "env-url"

    @Credentials
    Scenario: Retrieve the Halo credentials data 
      Given I set the "partnerId" on header
      When I make a GET request to "/integrators/halo"
      Then Response has status '200'
      And Body contains "url" : "halo_url"
      And Body contains "api_key" : "token"

    @Credentials
    Scenario: Unable to retrieve Halo credentials due to missing partnerId parameter
      Given I not "partnerId" on header
      When I make a GET request to "/integrators/halo"
      Then Response has status '400'
      And Body contains "message": "Bad Request"
      And Body contains "error": "Parameter 'partnerId' not set"

    @Credentials
    Scenario: Unable to retrieve Halo credentials due to not valid partnerId parameter
      Given I set "partnerId" with '<value>' on header
          | value   |
          | string  | 
          | boolean |
          | float   |
      When I make a GET request to "/integrators/halo"
      Then Response has status '400'
      And Body contains "message": "Bad Request"
      And Body contains "error": "Parameter 'partnerId' with incorrect value"       

    @UnHappyFlow
    Scenario: Unauthenticated requests on Halo endpoints
      Given I set a not valid "api-token" on Authorization header
      When I make a "<method>" to "<endpoint>"
      Then Reponse has status '401'
      And Response has message "Unauthorized"

    Scenario: Sync ticket from Halo to Vijilan  
      Given I have created a ticket on Halo with the following data:
        | title               | description           | priority |
        | Test Ticket in Halo | This is a test ticket | High     |
      When I execute the Halo sync command "halo:consume_webhook" via Revamp
      Then The command "halo:consume_webhook" is executed successfully
      And A ticket with the same data is created on Vijilan

    Scenario: Sync ticket from From Vijilan to Halo 
      Given I have created a ticket on Partner Portal with the following data:
        | title                 | description           | priority |
        | Test Ticket in Portal | This is a test ticket | Meidum   |
      When I execute the Vijilan sync process via Revamp
      Then The command "integrator:sync-issues" is executed successfully
      And A ticket with the same data is created on Halo    

    Scenario Outline: Sync ticket from Halo to Vijilan with error
      Given I have created a ticket on Halo
      But There's an Integration error with '<system>'
      When I execute the Halo sync command "halo:consume_webhook" via Revamp
      Then The command "halo:consume_webhook" is executed with error
      And The error log is generated with the message "Integration error with <system>"  
      Examples:
        | system      |
        | VijilanJobs |
        | SQS         |
        | HaloWebhook |
        | Revamp      |      

    Scenario Outline: Sync ticket from Vijilan to Halo with error
      Given I have created a ticket on Partner Portal
      But There's an Integration error with '<system>'
      When I execute the Vijilan sync command "integrator:sync-issues" via Revamp
      Then The command "integrator:sync-issues" is executed with error
      And The error log is generated with the message "Integration error with <system>"  
      Examples:
        | system      |
        | VijilanJobs |
        | SQS         |
        | HaloWebhook |
        | Revamp      |

# List Clients
# POST /api/v1/integrators/halo/clients

  Scenario: Successfully list Halo clients with valid credentials
    When I send a POST request to "/api/v1/integrators/halo/clients" with body:
      """
      {
        "partner_id": 42,
        "payload": {
          "tenant_id": "t", "client_id": "c", "client_secret": "s",
          "base_url": "https://my-company.halopsa.com"
        }
      }
      """
    Then the response status code should be 200
    And the response data is a list of objects each containing "id" and "name"

  Scenario: Halo clients returns raw data when full=true
    When I send a POST request to "/api/v1/integrators/halo/clients" with body:
      """
      {
        "partner_id": 42,
        "payload": { "tenant_id": "t", "client_id": "c", "client_secret": "s", "base_url": "https://co.halopsa.com" },
        "full": true
      }
      """
    Then the response status code should be 200
    And the response body contains the raw Halo API response with nested client objects

  Scenario: Halo clients accepts optional params for pagination
    When I send a POST request to "/api/v1/integrators/halo/clients" with body:
      """
      {
        "partner_id": 42,
        "payload": { "tenant_id": "t", "client_id": "c", "client_secret": "s", "base_url": "https://co.halopsa.com" },
        "params": { "page_no": 2, "page_size": 50 }
      }
      """
    Then the response status code should be 200
    And the Halo API is called with the provided pagination params forwarded

  # ── CREDENTIAL ERRORS ────────────────────────────────────────────────────

  Scenario: Returns 500 when Halo authentication fails for clients endpoint
    Given the Halo token endpoint returns HTTP 401
    When I send a POST request to "/api/v1/integrators/halo/clients" with body:
      """
      {
        "partner_id": 42,
        "payload": { "tenant_id": "t", "client_id": "bad", "client_secret": "bad", "base_url": "https://co.halopsa.com" }
      }
      """
    Then the response status code should be 500
    And the response body should contain "Internal error"

  Scenario: Returns 500 when the Halo clients API endpoint itself fails
    Given the Halo PSA client endpoint returns HTTP 500
    When I send a POST request to "/api/v1/integrators/halo/clients" with body:
      """
      {
        "partner_id": 42,
        "payload": { "tenant_id": "t", "client_id": "c", "client_secret": "s", "base_url": "https://co.halopsa.com" }
      }
      """
    Then the response status code should be 500

  # ── REQUEST VALIDATION ERRORS ────────────────────────────────────────────

  Scenario: Returns 422 when partner_id is missing for Halo clients
    When I send a POST request to "/api/v1/integrators/halo/clients" with body:
      """
      {
        "payload": { "tenant_id": "t", "client_id": "c", "client_secret": "s", "base_url": "https://co.halopsa.com" }
      }
      """
    Then the response status code should be 422
    And the response body should contain validation errors for "partner_id"

  Scenario: Returns 422 when Halo payload credentials are incomplete
    When I send a POST request to "/api/v1/integrators/halo/clients" with body:
      """
      {
        "partner_id": 1,
        "payload": { "tenant_id": "t" }
      }
      """
    Then the response status code should be 422
    And the response body should contain "Invalid payload for halo"

  # ── EDGE CASES ───────────────────────────────────────────────────────────

  Scenario: Halo clients returns empty list when no clients exist in the account
    Given the Halo PSA client endpoint returns an empty clients array
    When I send a POST request to "/api/v1/integrators/halo/clients" with body:
      """
      {
        "partner_id": 42,
        "payload": { "tenant_id": "t", "client_id": "c", "client_secret": "s", "base_url": "https://co.halopsa.com" }
      }
      """
    Then the response status code should be 200
    And the response data is an empty list

