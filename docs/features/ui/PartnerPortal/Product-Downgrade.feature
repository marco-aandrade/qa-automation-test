Feature: Downgrade Service - ThreatRemediate to ThreatRespond
## Main DB Tables: product(index), pp_contract_history, contract_company and pending_conversion

Background: Account config to downgrade
    Given 'Partner' has 'ThreatRemediate' subscription active
    And 'Partner' has 'ThreatRespond' subscription active
    And User has access to a 'Vijilan View' account 
    And User has a not expired 'contract' 

    Scenario: Downgrade button on Partner Portal as Vijilan View
        Given User is logged in as 'Vijilan View'
        When User open the 'Sales/Subscription' page
        Then The 'downgrade' button must be available in 'ThreatRemediate' subscriptions
        And The 'downgrade' button must NOT be available in 'ThreatRespond' subscriptions

    Scenario: Downgrade button not visible for partners
        Given User is logged in as 'Partner View'
        When User open the 'Sales/Subscription' page
        Then The 'downgrade' button must not be available in any product        

    Scenario: Downgrade redirect to forms page
        Given User is logged in as 'Vijilan View'
        And User open the 'Sales/Subscription' page    
        When User clicks on 'downgrade' button on 'ThreatRemediate' subscription 
        Then User is redirected to 'downgrade' forms page

    Scenario: Downgrade from ThreatRemediate to ThreatRespond
        Given User is logged in as 'Vijilan View'
        And User is on 'downgrade' forms page
        And User selects the 'ThreatRespond' product on list 
        And User input a 'reason'
        When User clicks on 'save' button
        Then User is redirected to  'Sales/Subscription' page
        And Respective 'ThreatRemediate' subscription status is changed to 'change request'

    Scenario: [Database] Downgrade from ThreatRemediate to ThreatRespond
        Given User is logged in as 'Vijilan View'
        When User execute a 'downgrade' on a 'ThreatRemediate' subscription
        Then The 'current_product_machine' should have the 'trx_' product prefix
        And The 'new_product_machine' should have the only the 'trx_' product postfix
        And 'conversion' date should be the 'contract' expiration date
        And 'status' must be 'pending'
        And 'reason' must be 'string' input on 'downgrade' process

    Scenario: History after downgrade
        Given User is logged in as 'Vijilan View'
        And User executes a 'downgrade' on a 'ThreatRemediate' subscription
        When User clicks on 'History' button
        Then 'History' pop up is opened
        And The message 'Vijilan change service from...' is displayed
        And The status change to 'change request' is displayed 
        And The 'Vijilan' user name is displayed 
        And The operation 'timestamp' is displayed 

    Scenario: Command to execute the downgrade routine
        Given There is a 'pending' downgrade on queue
        When The downgrade 'command' is executed 
        Then Status on 'pending_conversions' is changed to 'complete' 

    Scenario: [Database] Downgrade from ThreatRemediate to ThreatRespond annual contract price
        Given User is logged in as 'Vijilan View'
        And The subscription is 'annual' renew
        When User execute a 'downgrade' on the 'ThreatRemediate' subscription
        And 'Vijilan' user confirm the 'downgrade'
        Then The 'contract price' will be updated after 'expiration' date
        And The 'product' will be updated after 'expiration' date

    Scenario: [Database] Downgrade from ThreatRemediate to ThreatRespond monthly contract price
        Given User is logged in as 'Vijilan View'
        And The subscription is 'monthly' renew
        When User execute a 'downgrade' on the 'ThreatRemediate' subscription
        And 'Vijilan' user confirm the 'downgrade'
        Then The 'contract price' is automatically updated
        And The 'product' is automatically downgraded