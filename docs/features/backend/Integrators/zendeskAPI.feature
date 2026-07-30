Feature: Integrators - Zendesk - API
  As a Partner(User)
  I want to do requests on Zendesk API
  So I configure the Integration

Background: 
    Given User has set the parameter "Content-Type" to "application/json"
    And User has set the "Authorization" to "api-key"
    And User has set the "url" to "env-url"

    @Credentials
  Scenario: Retrieve the Zendesk credentials data 
    Given User has set the "partnerId" on header
    When User make a GET request to "/integrators/Zendesk"
    Then Response has status '200'
    And Body contains "url" : "Zendesk_url"
    And Body contains "api_key" : "token"

    @Credentials
  Scenario: Unable to retrieve Zendesk credentials due to missing partnerId parameter
    Given User has not "partnerId" on header
    When User make a GET request to "/integrators/Zendesk"
    Then Response has status '400'
    And Body contains "message": "Bad Request"
    And Body contains "error": "Parameter 'partnerId' not set"

    @Credentials
  Scenario: Unable to retrieve Zendesk credentials due to not valid partnerId parameter
    Given User has set "partnerId" with '<value>' on header
        | value   |
        | string  | 
        | boolean |
        | float   |
    When User make a GET request to "/integrators/Zendesk"
    Then Response has status '400'
    And Body contains "message": "Bad Request"
    And Body contains "error": "Parameter 'partnerId' with incorrect value"    

    @Credentials
  Scenario: Retrieving a existing Partner without credentials
    Given User has set an existing "partnerId" that doesn't have Zendesk credentials
    When User make a GET request to "/integrators/Zendesk"
    Then Response has status '404'
    And Body contains "message": "Not Found"
    And Body contains "error": "'partnerId' does not have credentials"      

    @Credentials
  Scenario: Unable to connect to Database when retrieving credentials
    Given User has set the "partnerId" on header
    And The database is out of service 
    When User make a GET request to "/integrators/Zendesk"
    Then Response has status '500'
    And Body contains "message": "Server Error"
    And Body contains "error" : "Unable to connect to Database"

    @UnHappyFlow
  Scenario: Unauthenticated requests on Zendesk endpoints
    Given User has set a not valid "api-token" on Authorization header
    When User make a "<method>" to "<endpoint>"
    Then Reponse has status '401'
    And Response has message "Unauthorized"