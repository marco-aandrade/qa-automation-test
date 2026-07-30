Feature: Microsoft Essentials Dashboard

Background: Pre-requisites for Dashboard feature
    Given I am logged in as 'Partner' user 
    And My account has a 'Office 365' subscription
    And My account has a 'Microsoft Defender' subscription
    ## Yaml Repo: https://bitbucket.org/vijilan_nt/dashboard-logscale/src/main/
    
    Scenario Outline: Widget - Views
        Given I am logged in 'LogScale'
        And I select a 'Microsoft' subscription 
        When I input a '<widget_query>' on logscale 
        Then The values count must match the ones on '<widget_name>' of 'Dashboard'
        Examples: 
            | widget_query | widget_name | 

    Scenario: Applying Subscriber filter
        Given I am on 'Microsoft Dashboard' page 
        When I select a  'Subscriber' from filter 
        And I click on 'Apply'
        Then All 'Widgets' must be updated 
        And All 'widgets' must display only values related to 'Subscriber'

    Scenario: Applying Relative Time filter
        Given I am on 'Microsoft Dashboard' page 
        When I select a  '<relative_time>' from filter 
        And I click on 'Apply'
        Then All 'Widgets' must be updated 
        And All 'widgets' must display only values from the 'relative time' applied
        Examples:
            | relative_time         |
            | Last 1 day - 24h      |
            | Last 7 days - 168h    |
            | Last 14 days - 336h   |

### Template Integration
    Scenario Outline: Create Dashboard template via Partner Portal
        Given I am logged in as 'Partner' user 
        And I navigate to 'Dashboard Templates' page
        And I have a '<product_template>' subscription active
        When I select to create a new template
        And I select '<product_template>' product
        And I input a valid 'company_id'    
        And I proceed with the 'dashboard' creation
        Then The '<product_template>' template must be created successfully
        And The 'LogScale' repository should be created for the 'subscription'
        Examples:
            | product_template    |
            | Akamai              |
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |  
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Sophos              |                  
            | Microsoft Defender  |
            | Microsoft Office365 |   
            | Microsoft Entra Id  |

    Scenario: Revamp integration error when creating LogScale Dashboard template
        Given I am logged in as 'Partner' user 
        And I navigate to 'Dashboard Templates' page
        And I have a connection error with 'Revamp API'
        When I select to create a new template
        And I select 'product_template'
        And I input a valid 'company_id'    
        And I proceed with the 'dashboard' creation
        Then An error message should be displayed indicating that was not possible to create the Dashboard
        And The 'LogScale' repository should not be created or updated for the 'subscription'