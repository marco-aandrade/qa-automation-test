Feature: Microsoft Connectors - Azure Application Scope - Entra ID, Office365 and Microsoft Defender

Background: Pre-requisites for cloud connnector execution
    Given A valid account to log in on Partner Portal
    And User has a 'MSP' partner account
    And User 'Companies/Subscriptions' for 'Office365' on account
    And User 'Office365 & Microsoft Defender' Credentials for all 'Azure Application' scopes
    And The 'cloud connector' project must be deployed
    And The 'revamp api' project must be deployed

    Scenario Outline: Credential selection for Connector Creation for Microsoft Products (Azure) 
        Given User is on 'Create Cloud Connector' page
        And User selects '<azure_cloud_connector>' Product 
        And User selects a 'Company/Subscription'
        When Clicks on 'Credential' dropdownlist
        Then Only 'credentials' related to The '<application_scope>' must be listed
        Examples: 
            | azure_cloud_connector |
            | microsoft_defender    |
            | microsoft_365         |
            | microsoft_entraid     |

    Scenario Outline: Connector Creation for Microsoft Products (Azure)
        Given User is on 'Create Cloud Connector' page
        And User selects '<azure_cloud_connector>' Product 
        And User selects a 'Company/Subscription'
        And User selects a 'Credential' for the connector
        When User 'save' the forms 
        Then The '<application_scope>' cloud connector was successfully created
        And The selected 'Credential' must be displayed on created 'Connector' details
        Examples: 
            | azure_cloud_connector |
            | microsoft_defender    |
            | microsoft_365         |
            | microsoft_entraid     |

    Scenario Outline: Connector information for Microsoft Products (Azure)
        Given User is on 'Cloud Connector' page
        And There are recently created '<azure_cloud_connector>' Connectors listed
        And User input '<azure_cloud_connector>' on Connector Type field 
        When User clicks on 'search' button
        Then Only '<application_scope>' Connectors are listed
        And There is a 'Name' field
        And There is a 'Credential' field that must match the one selected on creation
        And There is a 'Status' field 
        And There is a 'Created' field
        And There is a 'Repository' field
        And There is a 'type' field that must be '<azure_cloud_connector>'
        And There are 'Action' buttons
        Examples: 
            | azure_cloud_connector |
            | Microsoft Defender    |
            | Office365             |
            | Microsoft EntraId     |

    Scenario Outline: Connector execution for Microsoft Products (Azure)
        Given User is on SSH of EC2 machine where 'Cloud Connector' project is deployed
        When User executes '<azure_cloud_connector_command>'  
        Then The '<application_scope>' cloud connector command is run
        And Init connector log message is displayed 
        And The connector execution is sent to Redis queue processing
        And Connectors with not valid credentials are skipped 
        And Connector activity logs is sent to 'LogScale'
        Examples: 
            | azure_cloud_connector_command     |
            | php artisan msdefender:connector  |
            | php artisan office365:connector   |
            | php artisan msentraid:connector   |