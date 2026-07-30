Feature:  CRUD endpoint for Microsoft Defender and O365 Unification
# api/v1/credentials/
# If User is not one of these roles, it cannot execute the endpoints: 
#     'partner_master',
#     'partner_operations',
#     'partner_sales',
#     'customer_master',
#     'subscriber_analyst',
#     'organization_master',
#     'organization_operations',
#     'vijilan_master',
#     'vijilan_support',
#     'vijilan_labs'

Background: 
    Given User is authenticated to execute the endpoints
    And Partner is available to use Microsoft Connectors

#01 Create
    Scenario: Create endpoint execution for Microsoft Services
        Given User insert 'microsoft_365' on body
        And User insert 'microsoft_defender' on body
        When User executes the 'POST' method on '/credentials'
        Then A 'message' field with 'Success' is returned
        And A 'data' field with the created 'credentials' is returned
        And Status '200' is returned
        And 'application_scope' on 'credentials' table is stored as 'unified'
#02 Create
    Scenario Outline: Create endpoint execution for one option
        Given User insert '<credential>' on body
        When User executes the 'POST' method on '/credentials'
        Then A 'message' field with 'Success' is returned
        And A 'data' field with the created 'credentials' is returned
        And Status '200' is returned
        And 'application_scope' on 'credentials' table is stored as '<credential>'
        Example:
            | credential         | 
            | microsoft_365      | 
            | microsoft_defender |
#03 Create
    Scenario Outline: Create endpoint execution for one option when another is already set up
        Given User insert '<credential>' on body
        And User already have the '<other_credential>' configured
        When User executes the 'POST' method on '/credentials'
        Then A 'message' field with 'Success' is returned
        And A 'data' field with the created 'credentials' is returned
        And Status '200' is returned
        And 'application_scope' on 'credentials' table is stored as 'unified'
        Example:
            | credential         | other_credential   |
            | microsoft_365      | microsoft_defender | 
            | microsoft_defender | microsoft_365      | 
#04 Delete
    Scenario: Delete endpoint execution
        Given User insert an existing '{credential_id}' on endpoint
        When User executes the 'DELETE' method on '/credentials/{credential_id}'
        Then A 'message' field with 'Success' is returned
        And A 'data' field with the deleted 'credentials' is returned
        And Status '200' is returned
        And Respective 'credential' is removed from 'credentials' table
#05 Delete
    Scenario Outline: Delete endpoint execution for Microsoft services
        Given User insert an existing '{credential_id}' on endpoint that has '<old_credential>' on 'application_scope'
        And User selects '<credential_to_delete>'
        When User executes the 'DELETE' method on '/credentials/{credential_id}'
        Then A 'message' field with 'Success' is returned
        And A 'data' field with the deleted 'credentials' is returned
        And Status '200' is returned   
        And 'application_scope' on 'credentials' table is stored as '<new_credential>'
        Example:
            | old_credential     | credential_to_delete | new_credential     |
            | unified            | microsoft_365        | microsoft_defender |
            | unified            | microsoft_defender   | microsoft_365      |
            | microsoft_defender | microsoft_defender   | null               |
            | microsoft_defender | microsoft_365        | microsoft_defender |
            | microsoft_365      | microsoft_365        | null               |
            | microsoft_365      | microsoft_defender   | microsoft_365      |
#06 Read
    Scenario: Read endpoint execution for specific credential
        Given User insert an existing '{credential_id}' on endpoint
        When User executes the 'GET' method on '/credentials/{credential_id}'
        Then A 'message' field with 'Success' is returned
        And A 'data' field with the specific 'credentials' is returned
        And Status '200' is returned
#07 Read
    Scenario: Read endpoint for returning all credentials
        Given User has setup all requisites to execute '/credentials' endpoint
        And User selects '<credential_to_update>'
        When User executes the 'GET' method on '/credentials'
        Then A 'message' field with 'Success' is returned
        And A 'data' field with all 'credentials' available is returned
        And Status '200' is returned
#08 Update
    Scenario Outline: Update endpoint execution for Microsoft Services
        Given User insert an existing '{credential_id}' on endpoint with the '<old_credential>' registered
        And Request 'body' has the '<credential_to_update>'
        When User executes the 'PATCH' method on '/credentials/{credential_id}'
        Then A 'message' with 'Success' is returned
        And A 'data' field with updated 'credential' is returned
        And Status '200' is returned
        And 'application_scope' on 'credentials' table is stored as '<new_credential>'
        Example:
            | old_credential     | credential_to_update | new_credential     |
            | unified            | microsoft_365        | unified            |
            | unified            | microsoft_defender   | unified            |
            | microsoft_defender | microsoft_defender   | microsoft_defender |
            | microsoft_defender | microsoft_365        | unified            |
            | microsoft_365      | microsoft_365        | microsoft_365      |
            | microsoft_365      | microsoft_defender   | unified            |
#09 Other
    Scenario: Executing endpoints without Authentication
        Given User has setup all requisites to execute '/credentials' endpoint
        But The 'authentication' header is empty
        When User executes the '<method>' method on '/credentials'
        | POST   |
        | PATCH  |
        | DELETE |
        Then A 'message' with 'Unauthorized' is returned
        And Status '401' is returned
#10 Other
    Scenario: Executing endpoints with not valid Authentication
        Given User has setup all requisites to execute '/credentials' endpoint
        But The 'authentication' header has an incorrect value
        When User executes the '<method>' method on '/credentials'
        | POST   |
        | PATCH  |
        | DELETE |   
        Then A 'message' with 'Unauthorized' is returned
        And Status '401' is returned     
#11 Other
    Scenario: Executing endpoints without {id} parameter
        Given User has setup all requisites to execute '/credentials' endpoint
        When User executes the '<method>' method on '/credentials/'
        | GET    |
        | PATCH  |
        | DELETE |
        Then A 'message' with 'Method Not Allowed' is returned
        And Status '405' is returned
#12 Other
    Scenario: Create endpoint without body
        Given User has setup all requisites to execute '/credentials' endpoint
        But The 'request' does not have 'body'
        When User executes the 'POST' method on '/credentials'
        Then A 'message' with 'Bad Request' is returned
        And Status '400' is returned
#13 Other
    Scenario: Update endpoint without body
        Given User has setup all requisites to execute '/credentials' endpoint
        But The 'request' does not have 'body'    
        When User executes the 'PATCH' method on '/credentials'
        Then A 'message' with 'Bad Request' is returned
        And Status '400' is returned
#14 Other
    Scenario: Delete, Update and GET a not existing Device {id}
        Given User insert an not existing '{credential_id}' on endpoint
        When User executes the '<method>' method on '/credentials/{credential_id}'
        | GET    |
        | PATCH  |
        | DELETE |
        Then A 'message' with 'Method Not Allowed' is returned
        And A 'data' field with the missing '{credential_id}' is returned
        And Status '405' is returned

#15 Other
    Scenario Outline: Create endpoint Body with wrong values
        Given User has setup all requisites to execute '/credentials' endpoint
        But The 'request body' have the '<parameter>' with the '<value_type>'
        When User executes the 'POST' method on '/credentials'
        Then A 'message' with 'Bad Request' is returned
        And A 'data' field with the incorrect field is returned
        And Status '400' is returned
        Example:
            | parameter | value_type |
#16 Other
    Scenario Outline: Create endpoint with Missing fields
        Given User has setup all requisites to execute '/credentials' endpoint
        But The 'request body' have the '<missing_field>'
        When User executes the 'POST' method on '/credentials'
        Then A 'message' with 'Bad Request' is returned
        And A 'data' field with the missing field is returned
        And Status '400' is returned
        Example:
            | missing_field |
#17 Other
    Scenario Outline: Update endpoint with Missing fields
        Given User has setup all requisites to execute '/credentials' endpoint
        But The 'request body' have the '<missing_field>'
        When User executes the 'PATCH' method on '/credentials/{credential_id}'
        Then A 'message' with 'Bad Request' is returned
        And A 'data' field with the missing field is returned
        And Status '400' is returned
        Example:
            | missing_field |        
#18 Other
    Scenario Outline: Update endpoint Body with wrong values
        Given User has setup all requisites to execute '/credentials' endpoint
        But The 'request body' have the '<parameter>' with the '<value_type>'
        When User executes the 'PATCH' method on '/credentials/{credential_id}'
        Then A 'message' with 'Bad Request' is returned
        And A 'data' field with the incorrect field is returned
        And Status '400' is returned
        Example:
            | parameter | value_type |
#19 Other
    Scenario: Executing endpoints with Database connection error
        Given User has setup all requisites to execute '/credentials' endpoint
        But There is a 'connection error' with the Database
        When User executes the '<method>' method on '/credentials/{credential_id}'
        | GET    |
        | PATCH  |
        | DELETE | 
        Then A 'message' with 'Server Error' is returned
        And Status '500' is returned

# Azure
Scenario Outline: Create Azure Credentials with missing fields on request body
        Given User is 'authenticated' to executed requests on 'Revamp API'
        And User inputs all 'required' fields on 'request body'
        But The '<missing_field>' field is missing on 'request body'
        When User execute the 'POST' method for the '/credentials' endpoint
        Then The response status is 'Bad Request 400'
        And The 'credentials' was not created on 'database'    
        Examples:
            | missing_field     |
            | company_id        |
            | credential_type   |
            | application_scope |
            | credential_title  |
            | client_id         |
            | client_secret     |
            | organization_id   |
            | note              |
            | expiration_date   |        

    Scenario: Create Azure Credentials 
        Given User is 'authenticated' to executed requests on 'Revamp API'
        And User inputs all 'required' fields on 'request body'
        And User inputs a  '<application_scope>'
        When User execute the 'POST' method for the '/credentials' endpoint
        Then The response status is 'Success 200'
        And The 'credentials' was successfully created on 'database'
        And The 'credentials' data is returned on response
        Examples: 
            | application_scope  |
            | microsoft_defender |
            | microsoft_365      |
            | microsoft_entraid  |

    Scenario Outline: Create Azure Credentials with more than One Application Scope
        Given User is 'authenticated' to executed requests on 'Revamp API'
        And User inputs all 'required' fields on 'request body'
        And User inputs a  '<application_scope>'
        And User inputs a second '<application_scope2>'
        When User execute the 'POST' method for the '/credentials' endpoint
        Then The response status is 'Success 200'
        And The 'credentials' was successfully created on 'database'
        And The 'credentials' data is returned on response
        Examples: 
            | application_scope  | application_scope2 |
            | microsoft_defender | microsoft_365      |
            | microsoft_365      | microsoft_entraid  |
            | microsoft_entraid  | microsoft_defender |       

    Scenario Outline: Create Azure Credentials with missing fields on request body
        Given User is 'authenticated' to executed requests on 'Revamp API'
        And User inputs all 'required' fields on 'request body'
        But The '<missing_field>' field is missing on 'request body'
        When User execute the 'POST' method for the '/credentials' endpoint
        Then The response status is 'Bad Request 400'
        And The 'credentials' was not created on 'database'    
        Examples:
            | missing_field     |
            | company_id        |
            | credential_type   |
            | application_scope |
            | credential_title  |
            | client_id         |
            | client_secret     |
            | organization_id   |
            | note              |
            | expiration_date   |            