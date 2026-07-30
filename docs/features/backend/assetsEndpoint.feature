Feature: /assets endpoints on Revamp API
## Swagger DOC:
# https://836ec4e5-a80d-445d-877e-9227862c498f.us-4.checkpoint.security/113/4/29/172/odo%23/api/documentation

Background:
    Given User is authenticated to execute requests

# GET /assets
    Scenario: Consult list of assets
        Given User has created 'assets'
        When 'GET' method is executed for '/assets' endpoint
        Then Success '200' is returned
        And All assets from 'partner' is returned

    Scenario: Consult list of assets by company_id
        Given User has created 'assets'
        And User input a valid 'company_id' on parameters
        When 'GET' method is executed for '/assets' endpoint
        Then Success '200' is returned
        And All assets from 'company_id' is returned

    Scenario: Consult list of assets using company_id from another partner
        Given User has created 'assets'
        But User input a 'company_id' from another 'partner' on parameters
        When 'GET' method is executed for '/assets' endpoint
        Then Error '401' is returned
        And Message with not possible to access the asset from 'company_id' is returned      

# GET /assets/export
    Scenario: export list of assets
        Given User has created 'assets'
        When 'GET' method is executed for '/assets/export' endpoint
        Then Success '200' is returned
        And The list of exported 'assets' is returned

    Scenario: export list of assets by company_id
        Given User has created 'assets'
        And User input a valid 'company_id' on parameters
        When 'GET' method is executed for '/assets/export' endpoint
        Then Success '200' is returned
        And The list of exported 'assets' by 'company_id' is returned

    Scenario: export list of assets using company_id from another partner
        Given User has created 'assets'
        But User input a 'company_id' from another 'partner' on parameters
        When 'GET' method is executed for '/assets/export' endpoint
        Then Error '401' is returned
        And Message with not possible to access the asset from 'company_id' is returned


# PATCH /assets/bulk/action/activate
    Scenario: Bulk action - assets activate
        Given User input more than one valid 'asset_id[]'
        When 'PATCH' method is executed for '/assets/bulk/action/activate' endpoint
        Then Success '200' is returned
        And Message with activation of all assets input on 'asset_id[]' parameter was returned

    Scenario: Bulk action - assets activate using asset_id from another partner
        Given User input more than one valid 'asset_id[]'
        But One of the 'assets_id' is from another 'partner'
        When 'PATCH' method is executed for '/assets/bulk/action/activate' endpoint
        Then Error '401' is returned
        And Message with the not possible to remove the 'asset_id' is returned    

    Scenario: Bulk action - assets activate but asset_id wrong format   
        Given User input more than one valid 'asset_id[]'
        But One of the 'assets_id' is not valid '<asset_format>'
        When 'PATCH' method is executed for '/assets/bulk/action/activate' endpoint
        Then Error '401' is returned
        And Message with the wrong value on field on 'asset_id[]' is returned 
        Examples:
            | asset_format  |
            | string        |            
            | date          |  
            | not array     |           

# PATCH /assets/bulk/action/remove
    Scenario: Bulk action - assets remove
        Given User input more than one valid 'asset_id[]'
        When 'PATCH' method is executed for '/assets/bulk/action/remove' endpoint
        Then Success '200' is returned
        And Message with removal of all assets input on 'asset_id[]' parameter was returned

    Scenario: Bulk action - assets remove using already removed asset_id
        Given User input more than one valid 'asset_id[]'
        But 'assets_id' was already removed
        When 'PATCH' method is executed for '/assets/bulk/action/remove' endpoint
        Then Success '200' is returned
        And Message with all assets input on 'asset_id[]' parameter was removed    

    Scenario: Bulk action - assets remove using asset_id from another partner 
        Given User input more than one valid 'asset_id[]'
        But One of the 'assets_id' is from another 'partner'
        When 'PATCH' method is executed for '/assets/bulk/action/remove' endpoint
        Then Error '401' is returned
        And Message with the not possible to remove the 'asset_id' is returned

    Scenario: Bulk action - assets remove but asset_id wrong format   
        Given User input more than one valid 'asset_id[]'
        But One of the 'assets_id' is not valid '<asset_format>'
        When 'PATCH' method is executed for '/assets/bulk/action/remove' endpoint
        Then Error '401' is returned
        And Message with the wrong value on field on 'asset_id[]' is returned 
        Examples:
            | asset_format  |
            | string        |            
            | date          |  
            | not array     |       


# GET /assets/items
    Scenario: Consult all asset items
        Given User has created 'assets'
        When 'GET' method is executed for '/assets/items' endpoint
        Then Success '200' is returned
        And The 'items' associated to 'assets' is returned    

# GET /assets/items/filters
    Scenario: Consult all asset items filtered by type, vendor and family
        Given User has created 'assets'
        When 'GET' method is executed for '/assets/items/filters' endpoint
        Then Success '200' is returned
        And The 'filtered' associated to 'assets' items is returned


# GET /assets/details/{id}
    Scenario: Consult asset details by id
        Given User input a valid asset '{id}'
        When 'GET' method is executed for '/assets/details/{id}' endpoint
        Then Success '200' is returned
        And The details of the asset '{id}' is returned   

    Scenario: Consult asset details by id from another partner
        Given User input a valid asset '{id}' from another 'partner'
        When 'GET' method is executed for '/assets/details/{id}' endpoint
        Then Error '401' is returned
        And Message with not possible to access the asset '{id}' is returned           

    Scenario: Consult asset details by id with wrong input type
        Given User input a not valid '<asset_id>'
        When 'GET' method is executed for '/exceptions/{asset_id}/fields' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned
        Examples:
            | asset_id  |
            | string    |            
            | date      |     

# GET /assets/create/filters
    Scenario: Create assets filter by company_id
        Given User input a valid 'company_id'
        When 'GET' method is executed for '/assets/create/filters' endpoint
        Then Success '200' is returned
        And The created asset filters from the 'company_id' is returned    

    Scenario: Create assets filter by company_id from another partner
        Given User input a 'company_id' from another 'partner'
        When 'GET' method is executed for '/assets/create/filters' endpoint
        Then Error '400' is returned
        And Message with the not possible to access 'company_id' is returned    

    Scenario: Create assets filter by company_id wrong input format
        Given User input a not valid '<company_id>'
        When 'GET' method is executed for '/assets/create/filters' endpoint
        Then Error '400' is returned
        And Message with the wrong value on field on 'company_id' is returned
        Examples:
            | company_id    |
            | string        |            
            | date          |    

# GET /assets/create/{assets_type_id}/fields
    Scenario: Create assets fields by asset_type_id
        Given User input a valid asset '{assets_type_id}'
        When 'GET' method is executed for '/assets/create/{assets_type_id}/fields' endpoint
        Then Success '200' is returned
        And The created fields from asset '{assets_type_id}' is returned 

    Scenario: Create assets fields by asset_type_id wrong input format
        Given User input a not vlaid valid asset '<assets_type_id>'
        When 'GET' method is executed for '/assets/create/{assets_type_id}/fields' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned
        Examples:
            | asset_id  |
            | string    |            
            | date      | 

# POST /assets/create
    Scenario: Create assets
        Given User insert a valid 'request_body'
        And User insert a valid 'company_id'
        When 'POST' method is executed for '/assets/create' endpoint
        Then Success '200' is returned
        And The 'asset' on 'request_body' was created    

    Scenario: Create asset without request body
        Given User insert an empty 'request_body'
        When 'POST' method is executed for '/assets/create' endpoint
        Then Error '400' is returned
        And Message with the missing body is returned      

    Scenario Outline: Create asset with missing fields on request body
        Given User insert a valid 'request_body'
        But User insert a 'request_body' with missing '<request_body_field>'
        When 'POST' method is executed for '/assets/create' endpoint
        Then Error '400' is returned
        And Message with the missing body is returned 
        Examples:
            | request_body_field    |
            | company_id            |            
            | asset_info_source     |
            | info_source_type      |
            | asset_data_volume     |
            | asset_note            |
            | asset_model           |         
            | asset_hostname        |
            | asset_ip_address      |
            | asset_family_id       |

    Scenario: Create asset with company_id from another partner
        Given User insert an empty 'request_body'
        But User insert a valid 'company_id' from another 'partner'
        When 'POST' method is executed for '/assets/create' endpoint
        Then Error '400' is returned
        And Message with the not possible to create asset due to 'company_id' is returned    

# DELETE /assets/remove/{id}
    Scenario: Delete asset by id
        Given User input a valid asset '{id}'
        When 'DELETE' method is executed for '/assets/remove/{id}' endpoint
        Then Success '200' is returned
        And The specific asset '{id}' is deleted    

    Scenario: Delete asset by id which was already removed
        Given User input a valid asset '{id}'
        But Asset '{id}' was already removed
        When 'DELETE' method is executed for '/assets/remove/{id}' endpoint
        Then Error '400' is returned
        And The asset '{id}' was not found  

    Scenario: Delete asset by id from another partner
        Given User input a valid asset '{id}' from another 'partner'
        When 'DELETE' method is executed for '/assets/remove/{id}' endpoint
        Then Error '401' is returned
        And Message with the not possible to access asset '{id}' is returned    

    Scenario: Delete asset by id with wrong input type
        Given User input a not valid '<asset_id>' on '{id}'
        When 'DELETE' method is executed for '/assets/remove/{id}' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned
        Examples:
            | asset_id  |
            | string    |            
            | date      | 

# GET /assets/filters
    Scenario: Consult all asset filters    
        Given User has created 'assets'
        When 'GET' method is executed for '/assets/filters' endpoint
        Then Success '200' is returned
        And The current 'filters' associated to 'assets' is returned


# PATCH /assets/edit/{assetId}
    Scenario: Edit assets
        Given User insert a valid 'request_body'
        And User insert a valid '{asset_id}'
        When 'PATCH' method is executed for '/assets/edit/{assetId}' endpoint
        Then Success '200' is returned
        And The 'asset_id' information was updated as on 'request_body'

    Scenario: Edit asset without request body
        Given User insert an empty 'request_body'
        And User insert a valid '{asset_id}'
        When 'PATCH' method is executed for '/assets/edit/{assetId}' endpoint
        Then Success '200' is returned
        And Message with the missing 'request_body' is returned

    Scenario: Edit asset with assetId from another partner  
        Given User insert a valid 'request_body'
        But User insert a valid '{asset_id}' from another 'partner'
        When 'PATCH' method is executed for '/assets/edit/{assetId}' endpoint
        Then Error '401' is returned
        And Message with not possible to access 'asset_id' is returned  

    Scenario: Edit asset with assetId wrong format   
        Given User insert a valid 'request_body'
        But User insert a not valid '<asset_id>'
        When 'PATCH' method is executed for '/assets/edit/<assetId>' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned
        Examples:
            | asset_id |
            | string   |            
            | date     | 

    Scenario Outline: Edit asset with missing fields on request body
        Given User insert a valid 'request_body'
        But User insert a 'request_body' with missing '<request_body_field>'
        When 'POST' method is executed for '/assets/create' endpoint
        Then Success '200' is returned
        And Only the '<request_body_field>' must not be updated
        Examples:
            | request_body_field     |
            | asset_info_source      |
            | info_source_type       |
            | asset_data_volume      |
            | asset_note             |
            | asset_model            |         
            | asset_hostname         |
            | asset_full_name        |
            | asset_ip_address       |
            | high_availability      |
            | high_availability_list |            
            
   
# POST /assets/discover
    Scenario: Discover assets
        Given User insert a valid 'request_body'
        When 'POST' method is executed for '/assets/discover' endpoint
        Then Success '200' is returned
        And The 'assets' of a 'company_id' was discovered

    Scenario: Discover assets without request body
        Given User insert an empty 'request_body'
        When 'POST' method is executed for '/assets/discover' endpoint
        Then Error '400' is returned
        And Message with the missing body is returned    

    Scenario: Discover assets with missing fields from request body
        Given User insert a valid 'request_body'
        But User insert a 'request_body' with missing '<request_body_field>'
        When 'POST' method is executed for '/assets/discover' endpoint
        Then Error '400' is returned
        And Message with the missing field on 'request_body' is returned 
        Examples:
            | request_body_field |
            | company_id         |            
            | product_name       |

    Scenario: Discover assets with company_id from another partner
        Given User insert a valid 'request_body'
        But User input a 'company_id' from another 'partner'
        When 'POST' method is executed for '/assets/discover' endpoint
        Then Error '400' is returned
        And Message with the wrong value on field on 'request_body' is returned       

# POST /assets/import
    Scenario: Import assets
        Given User insert a valid 'request_body'
        When 'POST' method is executed for '/assets/import' endpoint
        Then Success '200' is returned
        And The 'assets' of a 'company_id' from 'file' was imported

    Scenario: Import assets without request body
        Given User insert an empty 'request_body'
        When 'POST' method is executed for '/assets/import' endpoint
        Then Error '400' is returned
        And Message with the missing body is returned        

    Scenario: IMport assets with missing fields from request body
        Given User insert a valid 'request_body'
        But User insert a 'request_body' with missing '<request_body_field>'
        When 'POST' method is executed for '/assets/import' endpoint
        Then Error '400' is returned
        And Message with the missing field on 'request_body' is returned 
        Examples:
            | request_body_field |
            | company_id         |            
            | files              |    

    Scenario: Import assets with company_id from another partner   
        Given User insert a valid 'request_body'
        But User input a 'company_id' from another 'partner'
        When 'POST' method is executed for '/assets/import' endpoint
        Then Error '401' is returned
        And Message with the not possible to access 'company_id' is returned

    Scenario: IMport assets with null value on files field
        Given User insert a valid 'request_body'
        But User input 'files' key with empty string
        When 'POST' method is executed for '/assets/import' endpoint
        Then Success '200' is returned
        And The 'assets' of a 'company_id' from 'file' was imported

# GET /assets/check-events/{id}
    Scenario: Check assets events by ID
        Given User input a valid asset '{id}'
        When 'GET' method is executed for '/assets/check-events/{id}' endpoint
        Then Success '200' is returned
        And Events from the specific asset '{id}' is returned    

    Scenario: Check assets events by ID from another partner
        Given User input a valid asset '{id}' from another 'partner'
        When 'GET' method is executed for '/assets/check-events/{id}' endpoint
        Then Error '401' is returned
        And Message with the not possible to access asset '{id}' is returned 

    Scenario: Check assets events by ID wrong input format    
        Given User input a not valid '<asset_id>' on '{id}'
        When 'GET' method is executed for '/assets/check-events/{id}' endpoint
        Then Error '400' is returned
        And Message with the not valid endpoint is returned
        Examples:
            | asset_id  |
            | string    |            
            | date      | 
