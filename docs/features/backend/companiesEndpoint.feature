Feature: /company endpoints on Revamp API
## https://836ec4e5-a80d-445d-877e-9227862c498f.us-4.checkpoint.security/113/4/29/172/odo%23/api/documentation

Background:
    Given User is authenticated to execute requests

# /companies/{company_id}/partners
    Scenario: Consult Partners from a specific company
        Given User input a valid '{company_id}'
        When 'GET' method is executed for '/companies/{company_id}/partners' endpoint
        Then Success '200' is returned
        And Dataset with partners associated to '{company_id}' is returned
        And Only partners from account must be listed

    Scenario: Company not found when Consult Partners from a specific company
        Given User input a not valid '<company_id>'
        When 'GET' method is executed for '/companies/{company_id}/partners' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned
        Examples:
            | company_id    |
            | string        |            
            | date          |          

# /companies
    Scenario: Return all companies endpoint
        Given User has companies on 'account'
        When 'GET' method is executed for '/companies' endpoint
        Then Success '200' is returned
        And Dataset with companies associated to 'account' is returned

    Scenario: Return all companies frontend filters
        Given User has companies on 'account'
        When 'GET' method is executed for '/companies/filters' endpoint
        Then Success '200' is returned
        And Dataset with company filters associated to 'account' is returned        

    Scenario:  Get all companies listing with filtering and relationships
        Given User has companies on 'account'
        And User input on '<contract_stages>' array parameter a valid status
        When 'GET' method is executed for '/companies/list' endpoint
        Then Success '200' is returned
        And Dataset with company listing associated to 'account' is returned 
        Examples:
            | contract_stages |
            | on hold         |

# /companies/list
    Scenario: Incorrect value for companies iltering and adding relationships
        Given User has companies on 'account'
        And User input on '<contract_stages>' array parameter a not valid status
        When 'GET' method is executed for '/companies/list' endpoint
        Then Error '400' is returned
        And Message with wrong parameter value is returned 
        Examples:
            | contract_stages |
            | integer         |            
            | date timestamp  |

# /companies/list/export
    Scenario:  Export companies listing with filtering and relationships
        Given User has companies on 'account'
        And User input on '<contract_stages>' array parameter a valid status
        When 'GET' method is executed for '/companies/list/export' endpoint
        Then Success '200' is returned
        And Dataset with export of company listing associated to 'account' is returned 
        Examples:
            | contract_stages |
            | on hold         |

    Scenario: Incorrect value for Export companies iltering and adding relationships
        Given User has companies on 'account'
        And User input on '<contract_stages>' array parameter a not valid status
        When 'GET' method is executed for '/companies/list/export' endpoint
        Then Error '400' is returned
        And Message with wrong parameter value is returned
        Examples:
            | contract_stages |
            | integer         |            
            | date timestamp  |            

# /companies/{company_id}/assets
    Scenario: Consult Assets from a specific company
        Given User input a valid '{company_id}'
        When 'GET' method is executed for '/companies/{company_id}/assets' endpoint
        Then Success '200' is returned
        And Dataset with assets associated to '{company_id}' is returned
        And Only assets from account must be listed

    Scenario: Company not found when Consult Assets from a specific company
        Given User input a not valid '<company_id>'
        When 'GET' method is executed for '/companies/{company_id}/assets' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned
        Examples:
            | company_id    |
            | string        |            
            | date          |   

# /companies/{company_id}/export-data
    Scenario: PRepare export job from a specific company
        Given User input a valid '{company_id}'
        When 'GET' method is executed for '/companies/{company_id}/export-data' endpoint
        Then Success '200' is returned
        And Dataset with export-data job associated to '{company_id}' is returned
        And The job must be sent to queue

    Scenario: Company not found when PRepare export job from a specific company
        Given User input a not valid '<company_id>'
        When 'GET' method is executed for '/companies/{company_id}/export-data' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned  
        Examples:
            | company_id    |
            | string        |            
            | date          |           

# /companies/{company_id}/products
    Scenario: Get companies products
        Given User input a valid '{company_id}'
        When 'GET' method is executed for '/companies/{company_id}/products' endpoint
        Then Success '200' is returned
        And Dataset with products associated to '{company_id}' is returned
        And Only assets from account must be listed

    Scenario: Company not found when Get companies products
        Given User input a not valid '<company_id>'
        When 'GET' method is executed for '/companies/{company_id}/products' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned   
        Examples:
            | company_id    |
            | string        |            
            | date          |        

# /companies/{company_id}/request-cancel
    Scenario: Request cancel
        Given User input a valid '{company_id}'
        And User input a valid '{contract_id}' on body
        When 'POST' method is executed for '/companies/{company_id}/request-cancel' endpoint
        Then Success '200' is returned
        And '{contract_id}' status has changed to 'canceled'
        And '{company_id}' status has changed to 'canceled'

    Scenario: Request cancel with wrong company_id
        Given User input a not valid '<company_id>'
        And User input a valid '{contract_id}' on body
        When 'POST' method is executed for '/companies/{company_id}/request-cancel' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned   
        Examples:
            | company_id    |
            | string        |            
            | date          | 

    Scenario: Request cancel with wrong contract_id
        Given User input a valid '{company_id}'
        And User input a not valid '<contract_id>' on body
        When 'POST' method is executed for '/companies/{company_id}/request-cancel' endpoint
        Then Error '400' is returned
        And Message with the not valid '<contract_id>' is returned   
        Examples:
            | contract_id |
            | string      |            
            | date        | 
            | other user  |     

    Scenario: Request cancel contract that's not associated to company_id
        Given User input a valid '{company_id}'
        And User input a '<contract_id>' from another 'company' on body
        When 'POST' method is executed for '/companies/{company_id}/request-cancel' endpoint
        Then Error '400' is returned
        And Message with the not valid '<contract_id>' is returned     

# /companies/{company_id}/switch-to-auto-renew
    Scenario: Enable/Disable switch to auto-renew contract
        Given User input a valid '{company_id}'
        And User input a valid '{contract_id}' on body
        And 'auto-renew' is '<status>'
        And 'switch' set to '<set>'
        When 'POST' method is executed for '/companies/{company_id}/switch-to-auto-renew' endpoint
        Then Success '200' is returned
        And 'auto-renew' changed to '<new_status>'
        Examples: 
            | status    | set | new_status  |
            | disabled  | 1   | enabled     |
            | enabled   | 0   | disabled    |

    Scenario: Enable/Disable switch to auto-renew contract to same status
        Given User input a valid '{company_id}'
        And User input a valid '{contract_id}' on body
        And 'auto-renew' is '<status>'
        And 'switch' set to '<set>'
        When 'POST' method is executed for '/companies/{company_id}/switch-to-auto-renew' endpoint
        Then Success '200' is returned
        And 'auto-renew' status is not changed
        Examples: 
            | status    | set |
            | disabled  | 0   |
            | enabled   | 1   |

    Scenario: Request cancel with wrong company_id
        Given User input a not valid '<company_id>'
        And 'switch' set to a valid boolean value
        When 'POST' method is executed for '/companies/{company_id}/switch-to-auto-renew' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned   
        Examples:
            | company_id    |
            | string        |            
            | date          | 

    Scenario: Request cancel with wrong switch
        Given User input a valid '{company_id}'
        And 'switch' set to '<set>'
        When 'POST' method is executed for '/companies/{company_id}/switch-to-auto-renew' endpoint
        Then Error '400' is returned
        And Message with the not valid 'switch' is returned   
        Examples:
            | set               |
            | string            |            
            | integer != 0 or 1 | 
            | date              |     

# /companies/{company_id}/add-product
    Scenario: Add product to a company
        Given User input a valid '{company_id}'
        And User insert a valid 'request_body'
        When 'POST' method is executed for '/companies/{company_id}/add-product-term' endpoint
        Then Success '200' is returned
        And The 'product' was added to '{company_id}'

    Scenario: Empty request body when Add product to a company
        Given User input a valid '{company_id}'
        And User insert an empty 'request_body'
        When 'POST' method is executed for '/companies/{company_id}/add-product-term' endpoint
        Then Error '400' is returned
        And Message with the missing body is returned

    Scenario Outline: Request body without fields when Add product to a company
        Given User input a valid '{company_id}'
        And User insert a 'request_body' with missing '<request_body_field>'
        When 'POST' method is executed for '/companies/{company_id}/add-product-term' endpoint
        Then Error '400' is returned
        And Message with the missing field on 'request_body' is returned 
        Examples:
            | request_body_field |
            | family             |
            | origin             |
            | term               |
            | id_external        |
            | user_id_external   |
            | asset_type         |

    Scenario Outline: Request body with wrong values on fields when Add product to a company
        Given User input a valid '{company_id}'
        And User insert a '<value_type>' on '<request_body_field>' of 'request_body'
        When 'POST' method is executed for '/companies/{company_id}/add-product-term' endpoint
        Then Error '400' is returned
        And Message with the wrong value on field on 'request_body' is returned 
        Examples:
            | request_body_field | value_type   |
            | family             | integer      |
            | family             | date         |
            | origin             | integer      |
            | origin             | date         |
            | term               | string       |
            | term               | date         |
            | id_external        | string       |
            | id_external        | date         |
            | user_id_external   | string       |
            | user_id_external   | date         |
            | asset_type         | integer      |            
            | asset_type         | date         |
            | asset_type         | not array    |