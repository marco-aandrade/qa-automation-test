Feature: Subscription - Status Transition

Background: Pre-requisites for subscriptions status transition
    Given I have a 'Partner' account with Subscriptions
    And I am logged in as 'Vijilan' user 

    Scenario: [Happy Flow] Status Transition
        Given I am in 'Subscription' page 
        And There are 'Subscription' with the '<initial_status>' status listed
        When I click on 'action' button on the 'Subscription'
        And I 'approve' the transition
        Then The 'Subscription' status is changed to '<final_status>'
        Examples: 
            | initial_status    | final_status  |
            | new               | onboarding    |
            | onboarding        | qa            |
            | qa                | review        |
            | review            | ongoing       |

    Scenario: QA - Status Transition
        Given User in on 'Subscription' page 
        And There is 'subscriptions' with the 'qa' status
        When User clicks on 'action' button 
        And User '<option>' the transition 
        Then The 'Subscription' status changed to '<final_status>'
        Examples: 
            | option    | final_status  |
            | approve   | review        |
            | reject    | onboarding    |

    Scenario: New - Status Transition
        Given User in on 'Subscription' page 
        And There is 'subscriptions' with the 'new' status
        When User clicks on 'delete' button 
        And User '<option>' the transition 
        Then The 'Subscription' status changed to '<final_status>'
        Examples: 
            | option    | final_status  |
            | cancel    | new           |
            | accept    | delete        |     

    Scenario: Change Request - Status Transition
        Given User in on 'Subscription' page 
        And There is 'subscriptions' with the 'change request' status
        When User clicks on 'action' button 
        And User '<option>' the transition 
        Then The 'Subscription' status changed to '<final_status>'
        Examples: 
            | option    | final_status  |
            | approve   | review        |
            | reject    | qa            |     

    Scenario: Cancel Request - Status Transition
        Given User in on 'Subscription' page 
        And There is 'subscriptions' with the 'cancel request' status
        When User clicks on 'cancel' button 
        And User '<option>' the transition 
        Then The 'Subscription' status changed to '<final_status>'
        Examples: 
            | option    | final_status   |
            | approve   | cancelled      |
            | cancel    | cancel request |                               