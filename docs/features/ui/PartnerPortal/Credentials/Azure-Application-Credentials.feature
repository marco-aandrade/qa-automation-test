Feature: Microsoft Credentials - Azure Application Credentials - Entra ID, Office365 and Microsoft Defender

Background: Pre-requisites for Credentials creation
    Given A valid account to log in on Partner Portal
    And User has a 'MSP' partner account
    And User 'Companies/Subscriptions' for 'Office365' on account
    And The 'cloud connector' project must be deployed
    And The 'revamp api' project must be deployed

    Scenario Outline: Credentials forms for Microsoft Products (Azure)
        Given User is on 'Create Credentials' page 
        And User selects a 'Company' that have 'Office365 & Microsoft Defender' subscription
        And User selects 'Office365 & Microsoft Defender' Product 
        And User inputs valid 'Credential Title' 
        And User inputs valid 'Tenant_Id'
        And User inputs valid 'Application_id'
        And User inputs valid 'secret_key'
        And User selects a 'cloud_type'
        And User selects a 'expiration_date'
        And User selects '<application_scope>' value on 'Application Scope' field
        When User 'save' the forms 
        Then The '<application_scope>' credentials was successfully stored
        Examples: 
            | application_scope  |
            | microsoft_defender |
            | microsoft_365      |
            | microsoft_entraid  |

    Scenario Outline: Credentials forms for Microsoft Products (Azure)
        Given User is on 'Create Credentials' page 
        And User selects a 'Company' that have 'Office365 & Microsoft Defender' subscription
        And User selects 'Office365 & Microsoft Defender' Product 
        And User inputs valid 'Credential Title' 
        And User inputs valid 'Tenant_Id'
        And User inputs valid 'Application_id'
        And User inputs valid 'secret_key'
        And User selects a 'cloud_type'
        And User selects a 'expiration_date'
        And User selects '<application_scope>' value on 'Application Scope' field
        And User selects another '<application_scope2>' value on 'Application Scope' field
        When User 'save' the forms 
        Then The '<application_scope>' credentials was successfully stored
        Examples: 
            | application_scope  | application_scope2 |
            | microsoft_defender | microsoft_365      |
            | microsoft_365      | microsoft_entraid  |
            | microsoft_entraid  | microsoft_defender |       

    Scenario Outline: Validate Credentials for Azure Applications
        Given I have '<application_scope>' credentials stored
        When I click on validate button
        Then A modal with '<application_scope>' label validation is opened  
        And There is an Authentication field verification
        And There is a '<field1>' permission field verification
        And There is a '<field2>' permission field verification 
        And There is a '<field3>' permission field verification
        Examples: 
            | application_scope  | field1                 | field2                  | field3                    |
            | microsoft_365      | ActivityFeed.Read      | ActivityFeed.ReadDlp    | -                         |
            | microsoft_entra_id | Directory.Read.All     | SecurityEvents.Read.All | User.Read.All             |
            | microsoft_defender | SecurityAlert.Read.All | SecurityEvents.Read.All | SecurityIncident.Read.All |

    Scenario: Validate Credentials for more than one Azure Applications scope selected
        Given User has 'Office365 & Defenders' credentials with more than one 'Application Scope'
        When I click on validate button
        Then A modal with the respective 'Application Scopes' label validation is opened  
        And There is a 'Authentication' field 
        And The respective 'permissions' must be displayed below each 'Application Scope'

    Scenario Outline: Not valid Credentials
        Given A not valid value is insert on '<credential_field>'
        When The 'Connector' validates credentials 
        Then An 'error' log message is generated 
        Examples: 
            | credential_field  |
            | client_id         |
            | tenant_id         |
            | secret_id         |
            | logscale_url      |
            | connector_id      |
            | agentName         |           

## Edit Credentials with Azure Application Scope
    Scenario: Edit Azure Credentials to change Application Scope
        Given User has '<azure_credential>' credentials stored
        When User 'edit' the credentials to select '<azure_scope>' on 'Application Scope' field
        And User 'save' the changes
        Then The '<azure_credential>' credentials was successfully updated
        And The 'microsoft_365' credentials scope was removed
        Examples: 
            | azure_credential  | azure_scope       |
            | microsoft_365     | microsoft_365     |
            | microsoft_entraid | microsoft_entraid |
            | microsoft_defender| microsoft_defender|        

    Scenario Outline: Edit Credentials - Azure
        Given I am logged in as 'Partner' view
        And There is a created 'Credential' from the 'Partner' user
        When I open 'Credentials' page 
        And I click on 'Edit' button on a 'Credential'
        And I update the '<editable_field>' with valid values
        And I click on 'Save' button
        Then The updated 'Credential' appears on Listing
        And The updated 'Credential' title must be the same as input on edit forms
        And The updated 'Credential' expiradtion date must be the same as input on edit forms    
        Examples:
            | editable_field    |
            | credential_title  |
            | expiration_date   |    

    Scenario Outline: Remove last Application Scope from Azure Credentials
        Given User has '<azure_credential>' credentials stored
        When User 'edit' the credentials to remove the only '<azure_credential>' on 'Application Scope' field
        And User 'save' the changes
        Then The '<azure_credential>' application scope was not removed
        And Error message is displayed to user
        Examples: 
            | azure_credential   |
            | microsoft_365      |
            | microsoft_entraid  |
            | microsoft_defender |