Feature: Vijilan API server endpoints validation

# Still needs to be refined
# READ ENDPOINTS
    Scenario: READ endpoint with success
        Given User is 'authenticated' to use 'Vijilan API' 
        When Method 'GET' is executed on 'endpoint'
        Then Status should be '200' success
        And 'Success' message is returned

    Scenario: READ endpoint with filters
        Given User is 'authenticated' to use 'Vijilan API' 
        And '<parameter>' has a valid value
        When Method 'GET' is executed on 'endpoint'
        Then Status should be '200' success
        And 'Success' message is returned

    Scenario: Database connection error for Read endpoint
        Given User is 'authenticated' to use 'Vijilan API' 
        But There is a 'Database' connection error
        When Method 'GET' is executed on 'endpoint'
        Then Status should be '500' Error
        And 'INternal server error' message is returned

    Scenario: Unauthenticated Execute READ endpoint
        Given User is NOT 'authenticated' to use 'Vijilan API' 
        When Method 'GET' is executed on 'endpoint'
        Then Status should be '401' Error
        And 'Unauthorized' message is returned   

    Scenario: Not supported method for READ endpoint
        Given User is 'authenticated' to use 'Vijilan API'  
        When Method '<method>' is executed on 'endpoint'
            | POST   |
            | PUT    |
            | DELETE |
            | PATCH  |
        Then Status should be '405' Error
        And 'Method not Allowed' message is returned          

# UPDATE ENDPOINTS
    Scenario: Create new record
        Given User is 'authenticated' to use 'Vijilan API' 
        And 'body' has all valid 'keys/values'
        When Method 'POST' is executed on 'endpoint/{id}'
        Then Status should be '200' success
        And 'Success' message is returned

    Scenario: Update specific record
        Given User is 'authenticated' to use 'Vijilan API' 
        And '{id}' has a valid value
        And 'body' has all valid 'keys/values'
        When Method 'PUT' is executed on 'endpoint/{id}'
        Then Status should be '200' success
        And 'Success' message is returned
        And The specific 'id' was updated

    Scenario: Database connection error for UPDATE endpoint
        Given User is 'authenticated' to use 'Vijilan API' 
        And '{id}' has a valid value
        And 'body' has all valid 'keys/values'
        But There is a 'Database' connection error
        When Method 'PUT' is executed on 'endpoint/{id}'
        Then Status should be '500' Error
        And 'INternal server error' message is returned

    Scenario: UPDATE endpoint without body
        Given User is 'authenticated' to use 'Vijilan API' 
        And '{id}' has a valid value
        But 'body' does not have values
        When Method 'PUT' is executed on 'endpoint/{id}'
        Then Status should be '400' Error
        And 'Bad Request' message is returned        

    Scenario: Unauthenticated Execute UPDATE endpoint
        Given User is NOT 'authenticated' to use 'Vijilan API' 
        And '{id}' has a valid value
        And 'body' has all valid 'keys/values'
        When Method 'PUT' is executed on 'endpoint/{id}'
        Then Status should be '401' Error
        And 'Unauthorized' message is returned  

    Scenario: Not supported method for UPDATE endpoint
        Given User is 'authenticated' to use 'Vijilan API'  
        When Method '<method>' is executed on 'endpoint'
            | GET    |
            | DELETE |
            | PATCH  |
        Then Status should be '405' Error
        And 'Method not Allowed' message is returned           

## Permission
    Scenario: Newly created Authentication Secret to execute GET endpoints
        Given User has created a new 'secret' to use 'Vijilan API'
        And 'body' has all valid 'keys/values'
        When Method 'GET' is executed on 'endpoint/'
        Then Status should be '200' Success
        And Only account/company related 'data' should be returned

    Scenario: Newly revoked Authentication Secret to block GET endpoints execution
        Given User has created a new 'secret' to use 'Vijilan API'
        But User has 'revoked' the newly created 'secret'
        And 'body' has all valid 'keys/values'
        When Method 'GET' is executed on 'endpoint/'
        Then Status should be '401' Error
        And 'Unauthorized' message is returned

    Scenario: Newly created Authentication Secret to execute UPDATE endpoints
        Given User has created a new 'secret' to use 'Vijilan API'
        And 'body' has all valid 'keys/values'
        And '{id}' has a valid value
        When Method 'PUT' is executed on 'endpoint/{id}'
        Then Status should be '200' Success
        And Only account/company related 'data' should be returned

    Scenario: Newly revoked Authentication Secret to block UPDATE endpoints execution
        Given User has created a new 'secret' to use 'Vijilan API'
        But User has 'revoked' the newly created 'secret'
        And '{id}' has a valid value
        And 'body' has all valid 'keys/values'
        When Method 'PUT' is executed on 'endpoint/{id}'
        Then Status should be '401' Error
        And 'Unauthorized' message is returned

    Scenario: Newly created Authentication Secret to execute CREATE endpoints
        Given User has created a new 'secret' to use 'Vijilan API'
        And 'body' has all valid 'keys/values'
        When Method 'POST' is executed on 'endpoint/{id}'
        Then Status should be '200' Success
        And Only account/company related 'data' should be returned

    Scenario: Newly revoked Authentication Secret to block CREATE endpoints execution
        Given User has created a new 'secret' to use 'Vijilan API'
        But User has 'revoked' the newly created 'secret'
        And 'body' has all valid 'keys/values'
        When Method 'POST' is executed on 'endpoint/{id}'
        Then Status should be '401' Error
        And 'Unauthorized' message is returned                 


# POST {{base_url}}api/auth/login
# Methods
# sem client_id
# sem client_secret
# sem body

# POST {{base_url}}api/auth/logout
# Methods
# testar bearer token invalidada
# resposta
# sem body

