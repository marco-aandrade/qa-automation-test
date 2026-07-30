Feature: Cloud Connector - Partners Access

Background: Pre-requisites for accessing Cloud COnnector Page
    Given User has a valid 'Partner' account
    And User has a valid 'Vijilan' account
    And Account has 'Subscriptions'
    And User has 'Master' role

# partner view
    Scenario: Cloud Connector access page 
        Given User logged in 'Partner Portal' as 'Partner'
        When User clicks on 'Operations > SIEM > Cloud Connectors' page 
        Then The 'Connector' page is loaded 
        And All available 'connectors' are listed 
        And The 'connectors' have the respective 'status'
        And The 'connectors' have the respective 'subscription' associated
        And There should be an 'edit' credential button on each 'connector'

    Scenario: [Partner] Filter by subscription
        Given User logged in 'Partner Portal' as 'Partner'    
        And User is on 'Cloud Connectors' page 
        When User 'filters' by subcription
        Then Only 'connectors' with the input 'subscription' are listed

    Scenario: [Partner] filter by connector status
        Given User logged in 'Partner Portal' as 'Partner'
        And User is on 'Cloud Connectors' page 
        When User 'filters' by '<status>'
        Then Only 'connectors' with the selected 'status' are listed
        Examples: 
            | status  |
            | online  |
            | offline |
            | error   |
            | removed |

    Scenario: [Partner] Edit credential
        Given User logged in 'Partner Portal' as 'Partner'
        And User is on 'Cloud Connectors' page 
        And User clicks on 'edit' credential button
        When User input a new 'expiration' date
        And User clicks on 'save' button
        Then 'Connectors' page is reloaded
        And Message with 'success' on credential update is shown
        And The 'credential' expiration date is updated

    Scenario: Wrong input for credentials
        Given User logged in 'Partner Portal' as 'Partner'
        And User is on 'Cloud Connectors' page 
        And User clicks on 'edit' credential button
        When User input a not valid 'expiration' date
        And User clicks on 'save' button
        Then 'Error' message is displayed to user
        And The 'credential' expiration date is not updated    

# vijilan view
    Scenario: [Vijilan] Connectors Page filters
        Given User logged in 'Partner Portal' as 'Vijilan'
        When User clicks on 'Operations > SIEM > Cloud Connectors' page 
        Then The 'Connector' page is loaded 
        And All available 'connectors' are listed 
        And The 'connectors' have the respective 'status'
        And The 'connectors' have the respective 'subscription' associated
        And There should be an 'edit' credential button on each 'connector'
        And There should be a 'connector type' filter
        And The available only 'status' filters are the following:
            | deploying | 
            | Offline   | 
            | Online    | 
            | Error     | 
            | Removed   | 

    Scenario: [Vijilan] Filter by connector type
        Given User logged in 'Partner Portal' as 'Vijilan'    
        And User is on 'Cloud Connectors' page 
        When User 'filters' by a connector type
        Then Only 'connectors' with the selected 'type' are listed

    Scenario: [Vijilan] Compound Filter by connector type and status
        Given User logged in 'Partner Portal' as 'Vijilan'    
        And User is on 'Cloud Connectors' page 
        And User select a 'connector type'
        And User select a '<connector_status>'
        When User 'applies' the filters
        Then Only 'connectors' with the selected 'type' are listed
        And Only 'connectors' with the selected 'status' are listed
        Examples: 
            | connector_status  |
            | deploying         | 
            | Offline           | 
            | Online            | 
            | Error             | 
            | Removed           |    
            
# Create Connector  
    Scenario: [Vijilan] Create - Azure Audit Logs
        Given User logged in 'Partner Portal' as 'Vijilan'    
        And User is on 'create Cloud Connectors' modal 
        And User selects a 'Subscriber'
        And User selects 'Azure Audit Logs' connector
        When User inputs valid 'credentials'
        Then The 'Azure Audit Logs' connector was successfully created 
        And The 'Azure Audit Logs' connector is shown on list 

    Scenario: [Vijilan] Validate - Azure Audit Logs
        Given User logged in 'Partner Portal' as 'Vijilan'    
        And User is on 'Cloud Connectors' page 
        And User selects a 'Subscriber'
        And User selects 'Azure Audit Logs' connector
        When User inputs valid 'credentials'
        Then The 'Azure Audit Logs' connector was successfully created 
        And The 'Azure Audit Logs' connector is shown on list
