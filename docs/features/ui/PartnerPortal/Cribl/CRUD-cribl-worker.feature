Feature: CRUD - Cribl Worker

Background: Pre-requisites for Cirbl WOrker
    Given User has a 'Vijilan' account
    And User has a 'Partner' account
    And Account has 'Cribl' workers created

# Listing
    Scenario: [Vijilan] Cribl Worker listing
        Given User is logged in as 'Vijilan' view 
        When User clicks on 'Vijilan > Cribl'
        Then User is redirected to 'Cribl' page 
        And The 'cribl' workers are listed 
        And The 'status' is shown is each worker
        And The 'worker name' is shown is each worker
        And The 'streamer version' is shown
        And The 'leader version' is shown

    Scenario: [Vijilan] Cribl streamer version comparison with leader version
        Given User is logged in as 'Vijilan' view 
        And User has a Cribl worker with a 'streamer version' is '<comparison>' than a 'leader version'
        When User clicks on 'Vijilan > Cribl'
        Then User is redirected to 'Cribl' page 
        And The 'streamer version' is highlighted in '<color>'
        And The 'leader version'  is highlighted in '<color>'
        Examples: 
            | comparison | color |
            | greater    | green |
            | lower      | red   |
            | equal      | green |

    Scenario: [Partner] Cribl Worker listing
        Given User is logged in as 'Partner' view 
        When User clicks on 'Operations > Cribl'
        Then User is redirected to 'Cribl' page 
        And The 'cribl' workers are listed 
        And The 'status' is shown is each worker
        And The 'worker name' is shown is each worker
        And The 'streamer version' is shown
        And The 'leader version' is shown

# Create
    Scenario: [Vijilan] Cribl Worker create
        Given User is logged in as 'Vijilan' view 
        And User is on 'Vijilan > Cribl' page
        When User clicks on 'Action' dropdownlist
        And User selects 'Create Worker' option
        Then The 'cribl worker' create modal is opened

    Scenario: [Happy Flow][Vijilan] Cribl Worker create process
        Given User is logged in as 'Vijilan' view 
        And User has opened the 'create cribl worker' modal
        And There are 'Subscription/Company' with 'worker group' created        
        When User selects a 'Subscription/Company' from list
        And User input further required fields for creation
        And User 'save' the creation 
        Then The 'Cribl' listing page is refreshed       
        And The newly created 'Cribl worker' is listed
        And The newly created 'cribl worker' has 'new' status
        And The newly created 'cribl worker' name must match the one input on creation process

    Scenario: [Vijilan] Cancel Cribl Worker create process
        Given User is logged in as 'Vijilan' view 
        And User has opened the 'create cribl worker' modal
        When User selects a 'Subscription/Company' from list
        And User input further required fields for creation
        But User 'cancel' the creation 
        Then The 'Cribl' listing page is refreshed       
        And There are not new 'cribl workers' on list        

    Scenario: [Vijilan] Cribl Worker create process, but subscription not have workergroup
        Given User is logged in as 'Vijilan' view 
        And User has opened the 'create cribl worker' modal
        But The only 'Subscription/Company' does not have 'worker group' created
        When User selects a 'Subscription/Company' from list
        Then The dropdownlist must not have any available 'Subscription/Company' to select       

# Remove
    Scenario: [Vijilan] Remove Cribl Worker button
        Given User is logged in as 'Vijilan' view 
        When User clicks on 'Vijilan > Cribl'
        Then User is redirected to 'Cribl' page 
        And The 'cribl' workers are listed 
        And The 'Remove' button is shown on every worker

    Scenario: [Vijilan] Remove Cribl Worker button action
        Given User is logged in as 'Vijilan' view 
        And User clicks on 'Vijilan > Cribl'
        When User clicks on 'Remove' button
        And User 'confirm' the modal
        Then 'Cribl' page is reloaded
        And The message of 'removed' cribl worker is shown
        And The removed 'cribl' worker is not listed

    Scenario: [Vijilan] Cancel Remove Cribl Worker button operation
        Given User is logged in as 'Vijilan' view  
        And User clicks on 'Vijilan > Cribl'
        When User clicks on 'Remove' button
        And User 'cancel' the modal
        Then 'Cribl' page is reloaded
        And All workers are listed with respective status not changed     
        And The 'Remove' button is shown on every worker 

    Scenario: [Partner] Not show remove Cribl worker Button
        Given User is logged in as 'Partner' view 
        When User clicks on 'Operations > Cribl'
        Then User is redirected to 'Cribl' page 
        And The 'cribl' workers are listed 
        And The 'Remove' button is not shown

    Scenario: [Vijilan] Remove Cribl Worker, but with active subscription
        Given User is logged in as 'Vijilan' view 
        And User has an 'active' subscription with more than one 'Cribl' worker
        When User 'Removes' one 'Cribl' worker from subscription
        Then 'Cribl' page is reloaded
        And The 'Cribl' worker status must be changed to 'removed'        
        And The 'Cribl API' must not remove the associated pair in 'Cribl Manage' system

    Scenario: [Vijilan] Remove Cribl Worker and subscription inactive
        Given User is logged in as 'Vijilan' view 
        And User has an 'inactive' subscription with only one 'Cribl' worker
        When User 'Removes' one 'Cribl' worker from subscription
        Then 'Cribl' page is reloaded
        And The 'Cribl' worker status must be changed to 'removed'
        And The 'Cribl API' must remove the associated pair in 'Cribl Manage' system

    Scenario: [Vijilan] Deactivate subscription and Remove all Cribl Workers
        Given User is logged in as 'Vijilan' view 
        And There are more than one 'Cribl' on subscription
        When User has deactivated the respective subscription
        Then Then all 'Cribl' worker statuses must be changed to 'removed'
        And The 'Cribl API' must remove the associated pair in 'Cribl Manage' system        

# Create Cribl After Trial
    Scenario: Automatic Create cribl group after partner being activated
        Given User has a 'Trial' partner account 
        When A 'Vijilan' user has 'approved' the 'Trial' account 
        Then The 'partner' status changed to 'Active'
        And A new 'cribl workspace' is created to the 'account' with the 'Organization Prefix' is created 

    Scenario: API Error when automatic Create cribl group after partner being activated
        Given User has a 'Trial' partner account 
        But There is an 'connection error' with 'Cribl API'
        When A 'Vijilan' user has 'approved' the 'Trial' account 
        Then An 'error' log message is produced on server 
        And The new 'cribl workspace' is not created to the 'partner'

    Scenario: Not automatically Create cribl group after partner on trial changed to  being activated
        Given User has a 'trial' partner account 
        When A 'Vijilan' user has 'denied' the 'trial' account 
        Then The 'partner' status changed to 'Not Qualified'
        And The new 'cribl workspace' is not created to the 'partner'