Feature: Script for removing repositories from cancelled subscriptions from LogScale

Background: PRe-requisites for Script running
    Given User has access to 'LogScale'
    And User has 'subscriptions' on account 

    Scenario: [HappyFlow] Remove repositories for cancelled subscriptions
        Given All subscriptions on account are 'canceled'    
        And The 'subscriptions' were canceled more than 1 year ago
        And Repositories are on 'Vijilan' LogScale
        When LogScale removal 'script' is run 
        Then All 'repositories' from all 'subscriptions' must be removed from logscale
        And Log 'message' listing the removed 'subscriptions' must be generated

    Scenario: [HappyFlow] External Logscale not remove repositories for cancelled subscriptions
        Given All subscriptions on account are 'canceled'   
        And The 'subscriptions' were canceled more than 1 year ago
        And Repositories are on 'External' LogScale
        When LogScale removal 'script' is run 
        Then None 'repositories' were removed from logscale
        And Log 'message' with nothing to be removed is displayed         

    Scenario: [HappyFlow] Not remove repositories for cancelled subscriptions less than 1 year
        Given All subscriptions on account are 'canceled'    
        But One 'subscriptions' was canceled less than 1 year ago
        When LogScale removal 'script' is run 
        Then None 'repositories' were removed from logscale
        And Log 'message' with nothing to be removed is displayed  

    Scenario Outline: [HappyFlow] There are canceled and other statuses subscriptions on account
        Given There are 'canceled' subscriptions on account
        But There are '<status>' subscriptions on account
        And The 'subscriptions' were canceled more than 1 year ago
        When LogScale removal 'script' is run 
        Then None 'repositories' were removed from logscale
        And Log 'message' with nothing to be removed is displayed
        Examples: 
            | status        |
            | new           |
            | onboarding    |
            | qa            |
            | review        |
            | ongoing       |
            | active        |            

    Scenario Outline: [HappyFlow] Run script but nothing to be removed
        Given There are '<status>' subscriptions on account
        When LogScale removal 'script' is run 
        Then Log 'message' with nothing to be removed is displayed
        Examples: 
            | status        |
            | new           |
            | onboarding    |
            | qa            |
            | review        |
            | ongoing       |
            | active        |         

    Scenario: [UnHappyFlow] Connection error with LogScale
        Given There are 'canceled' subscriptions on account
        And There are 'Active' subscriptions on account
        But There is a connection error with 'LogScale'
        When LogScale removal 'script' is run 
        Then Log 'message' with the 'error' subscribers must be displayed

    Scenario: All subscription canceled less than 1 year
        Given All subscriptions on account are 'canceled'
        But All 'subscriptions' were canceled less than 1 year ago
        When LogScale removal 'script' is run 
        Then Log 'message' with nothing to be removed is displayed