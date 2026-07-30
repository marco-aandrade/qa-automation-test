Feature: /credentials endpoints on Revamp API
## Swagger DOC:
# https://836ec4e5-a80d-445d-877e-9227862c498f.us-4.checkpoint.security/113/4/29/172/odo%23/api/documentation

Background:
    Given User is authenticated to execute requests

# GET credentials
    Scenario: Consult Credentials from partner
        Given User input a valid 'companies[]'
        And User input a valid 'products[]'
        And User input a valid 'status[]'
        When 'GET' method is executed for '/credentials' endpoint
        Then Success '200' is returned
        And All available credentials for partner is returned

    Scenario: Consult Credentials from partner with not valid Status
        Given User input valid 'companies[]'
        And User input a valid 'products[]'
        But User input a not valid '<status>'
        When 'GET' method is executed for '/credentials' endpoint
        Then Error '400' is returned
        And Message with the not valid 'status[]' is returned 
        Examples:
            | status  |
            | integer |            
            | date    |   
            | string  |

    Scenario: Consult Credentials from partner with not valid companies
        Given User input a valid 'products[]'
        And User input a valid 'status[]'
        But User input not valid '<companies>'
        When 'GET' method is executed for '/credentials' endpoint
        Then Error '400' is returned
        And Message with the not valid 'companies[]' is returned 
        Examples:
            | companies |
            | date      |   
            | string    |  

    Scenario: Consult Credentials from partner with not valid Products
        Given User input a valid 'companies[]'
        And User input a valid 'status[]'
        But User input not valid '<products>'
        When 'GET' method is executed for '/credentials' endpoint
        Then Error '400' is returned
        And Message with the not valid 'products[]' is returned 
        Examples:
            | products  |
            | date      |   
            | string    |                        


# /credentials/{credentialId}
    Scenario: Consult specific credentials ID
        Given User input a valid '{company_id}'
        When 'GET' method is executed for '/credentials/{credentialId}' endpoint
        Then Success '200' is returned
        And Dataset with the specific '{credentialId}' data is returned

    Scenario: credentialId from other user Consult specific credentials ID
        Given User input a '{credentialId}' from another 'partner'
        When 'GET' method is executed for '/credentials/{credentialId}' endpoint
        Then Error '400' is returned
        And Message with the not possible to access 'credentialId' is returned

    Scenario: credentialId not found when Consult specific credentials ID
        Given User input a not valid '<credentialId>'
        When 'GET' method is executed for '/credentials/{credentialId}' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned
        Examples:
            | company_id    |
            | string        |            
            | date          |  


# POST /credentials      
    Scenario: Create credentials
        Given User insert a valid 'request_body'
        When 'POST' method is executed for '/credentials' endpoint
        Then Success '200' is returned
        And The 'credentials' on 'request_body' was created

    Scenario: Empty request body when creating credentials
        Given User insert an empty 'request_body'
        When 'POST' method is executed for '/credentials' endpoint
        Then Error '400' is returned
        And Message with the missing body is returned

    Scenario Outline: Request body without fields when creating credentials
        Given User insert a valid 'request_body'
        But User insert a 'request_body' with missing '<request_body_field>'
        When 'POST' method is executed for '/credentials' endpoint
        Then Error '400' is returned
        And Message with the missing field on 'request_body' is returned 
        Examples:
            | request_body_field    |
            | company_id            |
            | credential_type       |
            | credential_title      |
            | client_id             |
            | url                   |
            | client_secret         |
            | organization_id       |
            | note                  |
            | expiration_date       |

    Scenario Outline: Request body with wrong values on fields when creating credentials
        Given User insert a valid 'request_body'
        But User insert a '<value_type>' on '<request_body_field>' of 'request_body'
        When 'POST' method is executed for '/credentials' endpoint
        Then Error '400' is returned
        And Message with the wrong value on field on 'request_body' is returned 
        Examples:
            | request_body_field | value_type   |
            | company_id         | string       |
            | company_id         | date         |
            | credential_type    | integer      |
            | credential_type    | date         |
            | client_id          | integer      |
            | client_id          | date         |
            | url                | integer      |
            | url                | date         |
            | client_secret      | integer      |
            | client_secret      | date         |            
            | organization_id    | integer      |
            | organization_id    | date         |
            | note               | integer      |
            | note               | date         |
            | expiration_date    | integer      |            
            | expiration_date    | string       |


# DELETE /credentials/{credentialId}
    Scenario: Delete specific credentials ID
        Given User input a valid '{company_id}'
        When 'DELETE' method is executed for '/credentials/{credentialId}' endpoint
        Then Success '200' is returned
        And The '{credentialId}' record must not be removed from database
        And The '{credentialId}' status is changed to 'removed'
        And The 'credential' field of the '{credentialId}' is changed to '*****'       

    Scenario: Delete credentialId from other user
        Given User input a '{credentialId}' from another 'partner'
        When 'DELETE' method is executed for '/credentials/{credentialId}' endpoint
        Then Error '400' is returned
        And Message with the not possible to access 'credentialId' is returned

    Scenario: credentialId not found when delete specific credentials ID
        Given User input a not valid '<credentialId>'
        When 'DELETE' method is executed for '/credentials/{credentialId}' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned
        Examples:
            | company_id    |
            | string        |            
            | date          | 

# PATCH /credentials/{credentialId}    
    Scenario: Update credentials
        Given User insert a valid 'request_body'
        When 'PATCH' method is executed for '/credentials/{credentialId} ' endpoint
        Then Success '200' is returned
        And The 'credentials' information on 'request_body' was update

    Scenario: Update credentials expiration date
        Given User insert a valid 'request_body'
        And User inser a valid 'expiration_date'
        When 'PATCH' method is executed for '/credentials/{credentialId} ' endpoint
        Then Success '200' is returned
        And The 'credentials' information on 'request_body' was update        
        And The 'credentials' status is changed to 'expired'
        And the 'credential' encrypted value on database must be replaced to '*****'

    Scenario: Empty request body when updating credentials
        Given User insert an empty 'request_body'
        When 'PATCH' method is executed for '/credentials/{credentialId} ' endpoint
        Then Error '400' is returned
        And Message with the missing body is returned

    Scenario: Update credentialId from other user
        Given User insert a valid 'request_body'
        But User input a '{credentialId}' from another 'partner'
        When 'PATCH' method is executed for '/credentials/{credentialId}' endpoint
        Then Error '400' is returned
        And Message with the not possible to access 'credentialId' is returned

    Scenario Outline: Request body without fields when updating credentials
        Given User insert a valid 'request_body'
        But User insert a 'request_body' with missing '<request_body_field>'
        When 'PATCH' method is executed for '/credentials/{credentialId} ' endpoint
        Then Error '400' is returned
        And Message with the missing field on 'request_body' is returned 
        Examples:
            | request_body_field    |
            | note                  |
            | expiration_date       |

    Scenario Outline: Request body with wrong values on fields when updating credentials
        Given User insert a valid 'request_body'
        But User insert a '<value_type>' on '<request_body_field>' of 'request_body'
        When 'PATCH' method is executed for '/credentials/{credentialId} ' endpoint
        Then Error '400' is returned
        And Message with the wrong value on field on 'request_body' is returned 
        Examples:
            | request_body_field | value_type   |
            | note               | integer      |
            | note               | date         |
            | expiration_date    | integer      |            
            | expiration_date    | string       |                         

# /credentials/{credentialId}/download
    Scenario: Download specific credentials ID
        Given User input a valid '{company_id}'
        When 'GET' method is executed for '/credentials/{credentialId}/download' endpoint
        Then Success '200' is returned
        And The hyperlink for download the '{credentialId}' data is returned

    Scenario: credentialId from other user when Downloading specific credentials ID
        Given User input a '{credentialId}' from another 'partner'
        When 'GET' method is executed for '/credentials/{credentialId}/download' endpoint
        Then Error '400' is returned
        And Message with the not possible to access 'credentialId' is returned

    Scenario: credentialId not found when Downloading specific credentials ID
        Given User input a not valid '<credentialId>'
        When 'GET' method is executed for '/credentials/{credentialId}/download' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned
        Examples:
            | company_id    |
            | string        |            
            | date          |         


# /credentials/{credentialId}/validate
    Scenario: Validate specific credentials ID
        Given User input a valid '{company_id}'
        When 'GET' method is executed for '/credentials/{credentialId}/validate' endpoint
        Then Success '200' is returned
        And The hyperlink for download the '{credentialId}' data is returned

    Scenario: credentialId from other user when Validating specific credentials ID
        Given User input a '{credentialId}' from another 'partner'
        When 'GET' method is executed for '/credentials/{credentialId}/validate' endpoint
        Then Error '400' is returned
        And Message with the not possible to access 'credentialId' is returned

    Scenario: credentialId not found when Downloading specific credentials ID
        Given User input a not valid '<credentialId>'
        When 'GET' method is executed for '/credentials/{credentialId}/validate' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned
        Examples:
            | company_id    |
            | string        |            
            | date          |                      


# GET /credentials/export
    Scenario: Export List of Credentials from partner
        Given User input a valid 'companies[]'
        And User input a valid 'products[]'
        And User input a valid 'status[]'
        When 'GET' method is executed for '/credentials/export' endpoint
        Then Success '200' is returned
        And Message with the exported credentials is returned

    Scenario: Consult Credentials from partner with not valid Status
        Given User input valid 'companies[]'
        And User input a valid 'products[]'
        But User input a not valid '<status>'
        When 'GET' method is executed for '/credentials/export' endpoint
        Then Error '400' is returned
        And Message with the not valid 'status[]' is returned 
        Examples:
            | status  |
            | integer |            
            | date    |   
            | string  |

    Scenario: Consult Credentials from partner with not valid companies
        Given User input a valid 'products[]'
        And User input a valid 'status[]'
        But User input not valid '<companies>'
        When 'GET' method is executed for '/credentials/export' endpoint
        Then Error '400' is returned
        And Message with the not valid 'companies[]' is returned 
        Examples:
            | companies |
            | date      |   
            | string    |  

    Scenario: Consult Credentials from partner with not valid Products
        Given User input a valid 'companies[]'
        And User input a valid 'status[]'
        But User input not valid '<products>'
        When 'GET' method is executed for '/credentials/export' endpoint
        Then Error '400' is returned
        And Message with the not valid 'products[]' is returned 
        Examples:
            | products  |
            | date      |   
            | string    |              


# /credentials/filters
    Scenario: Retrieve list of credentials filters
        Given User has created 'credentials'
        When 'GET' method is executed for '/credentials/filters' endpoint
        Then Success '200' is returned
        And The hyperlink for download the '{credentialId}' data is returned
          
# /credentials/fields
    Scenario: Retrieve list of credentials fields
        Given User has created 'credentials'
        When 'GET' method is executed for '/credentials/fields' endpoint
        Then Success '200' is returned
        And The hyperlink for download the '{credentialId}' data is returned          