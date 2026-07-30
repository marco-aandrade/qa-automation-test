Feature: Discovery Feature testing

Background: 
    Given A valid account to log in on Partner Portal
    And User has a 'MSP' partner account
    And User has a 'Enterprise' partner account
    And User has 'Cloud Connector' products associated into the accounts
    And User has 'Companies/Subscriptions' on account

@generic
    Scenario: Discovery button feature validation
        Given User is on 'Subscription' page
        And User has 'Products' from list
        And User has valid 'Credentials' for the 'Subscriptions'
        When User clicks on 'Discovery' button on the 'Subscription'
        Then A message showing that 'Discover' process is displayed to user
        And New devices were found 
        And The 'scope' value is incremented
        And A 'log' message with the information is produced on 'server'

@generic
    Scenario: Discovery button when Credentials are expired
        Given User is on 'Subscription' page
        And User has 'Products' from list
        And User has expired 'Credentials' for the 'Subscriptions'
        When User clicks on 'Discovery' button on the 'Subscription'
        Then An 'error' message is displayed to User
        And New devices were found 
        And The 'scope' value is incremented
        And A 'log' message with the 'error' information is produced on 'server'

@generic
    Scenario: Discovery feature when there is a Database error
        Given User is on 'Subscription' page
        And User has 'Products' from list
        And User has valid 'Credentials' for the 'Subscriptions'
        But There is an 'Connection Error' with 'Aurora DB'
        When User clicks on 'Discovery' button on the 'Subscription'
        Then An 'error' message is displayed to User
        And The 'scope' value doesn't change
        And A 'log' message with the 'error' information is produced on 'server'

@microsoft
    Scenario: Discovery button for Microsoft products
        Given User is on 'Subscription' page
        And User has '<product_subscription>' from list
            | Microsoft Defender  |
            | Microsoft Office365 |
            | Unified (Azure)     |
        And User has valid 'Credentials' for the 'Subscriptions'
        When User clicks on 'Discovery' button on the 'Subscription'
        Then A message showing that 'Discover' process is displayed to user
        And New devices were found 
        And The 'scope' value is incremented
        And A 'log' message with the information is produced on 'server'

@microsoft
    Scenario: new Microsoft assets stored after Discovery
        Given Has found new devices with the 'Discovery' of '<product_subscription>' from list
            | Microsoft Defender  |
            | Microsoft Office365 |
            | Unified (Azure)     |
        And User is on 'Subscription' page 
        When User clicks on 'Assets' button within the 'Product'
        Then User is redirected to 'Assets' page 
        And The newly Discovered 'Assets' are listed
        And 'Vendor' field is 'Microsoft'
        And 'Family' field is the same as '<product_subscription>'

@microsoft
    Scenario: Discovery button when Microsoft Credentials are expired
        Given User is on 'Subscription' page
        And User has '<product_subscription>' from list
            | Microsoft Defender  |
            | Microsoft Office365 |
            | Unified (Azure)     |
        And User has expired 'Credentials' for the 'Subscriptions'
        When User clicks on 'Discovery' button on the 'Subscription'
        Then An 'error' message is displayed to User
        And The 'scope' value doesn't change
        And A 'log' message with the 'error' information is produced on 'server'    

@microsoft
    Scenario: Discovery button for Microsoft Credentials when there is a Database error
        Given User is on 'Subscription' page
        And User has '<product_subscription>' from list
            | Microsoft Defender  |
            | Microsoft Office365 |
            | Unified (Azure)     |
        And User has valid 'Credentials' for the 'Subscriptions'
        But There is an 'Connection Error' with 'Aurora'
        When User clicks on 'Discovery' button on the 'Subscription'
        Then An 'error' message is displayed to User
        And The 'scope' value doesn't change   
        And A 'log' message with the 'error' information is produced on 'server'    