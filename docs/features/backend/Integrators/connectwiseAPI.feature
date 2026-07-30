Feature: Integrators - Connectwise - API
  As a Partner(User)
  I want to do requests on ConnectWise API
  So I configure the Integration

Background: 
    Given User has set the parameter "Content-Type" to "application/json"
    And User has set the parameter "system" to "connectwise-manage"
    And User has set the parameter "cwtoken" to "token"
    And User has set the "url" to "env-url"

    @Credentials
  Scenario: Retrieve the Connectwise credentials data 
    Given User has set the "partnerId" on header
    When User make a GET request to "/integrators/connnectwise"
    Then Response has status '200'
    And Body contains "site": "url"
    And Body contains "site_url": "url"
    And Body contains "my_company_id" : "company_id"
    And Body contains "public_key" : "public_key"
    And Body contains "private_key" : "token"

    @Credentials
  Scenario: Unable to retrieve connectwise credentials due to missing partnerId parameter
    Given User has not "partnerId" on header
    When User make a GET request to "/integrators/connnectwise"
    Then Response has status '400'
    And Body contains "message": "Bad Request"
    And Body contains "error": "Parameter 'partnerId' not set"

    @Credentials
  Scenario: Unable to retrieve connectwise credentials due to not valid partnerId parameter
    Given User has set "partnerId" with '<value>' on header
        | value   |
        | string  | 
        | boolean |
        | float   |
    When User make a GET request to "/integrators/connnectwise"
    Then Response has status '400'
    And Body contains "message": "Bad Request"
    And Body contains "error": "Parameter 'partnerId' with incorrect value"    

    @Credentials
  Scenario: Retrieving a existing Partner without credentials
    Given User has set an existing "partnerId" that doesn't have connectwise credentials
    When User make a GET request to "/integrators/connnectwise"
    Then Response has status '404'
    And Body contains "message": "Not Found"
    And Body contains "error": "'partnerId' does not have credentials"      

    @Credentials
  Scenario: Unable to connect to Database when retrieving credentials
    Given User has set the "partnerId" on header
    And The database is out of service 
    When User make a GET request to "/integrators/connnectwise"
    Then Response has status '500'
    And Body contains "message": "Server Error"
    And Body contains "error" : "Unable to connect to Database"

    @Configure
  Scenario: Retrieve the Service Boards
    Given User is authenticated on connectwise 
    When User make a GET request to "service/boards/"
    Then Response has status '200'
    And Body contains the "<service_boards>"
        | service_boards |
        |                |

    @UnHappyFlow
  Scenario: Unauthenticated requests on connectwise endpoints
    Given User has set a not valid "cwtoken" parameter
    When User make a "<method>" to "<endpoint>"
    Then Reponse has status '401'
    And Response has message "Unauthorized"

    @UnHappyFlow
  Scenario: Unauthenticated requests on connectwise endpoints
    Given User has set an incorrect "cwtoken"
    When User make a "<method>" to "<endpoint>"
    Then Reponse has status '401'
    And Response has message "Unauthorized"    

  Scenario: Set the Connectwise board status configuration

  Scenario: Get the Coonnectwise board configuration statuses

  Scenario: Bad request when trying to set the board status with incorrect input for each field

  Scenario: Bad request when trying to set the board status for missing fields




    
    
    
    
    







