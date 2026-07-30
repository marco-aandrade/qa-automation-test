Feature: DUC Library - CRUD and History

Background:
    Given User is logged in as 'Vijilan' view
    And User is on 'DUC Library' page

    Scenario: DUC History
        Given User has 'DUCs' listed on Library
        And 'DUCs' has 'Detections' created
        When User clicks on 'history' button
        Then A 'history' pop up is opened 
        And All registered changes are listed

    Scenario:  Create new detection
        Given User has created a new 'DUC' on Library
        When User clicks on 'history' button on new 'DUC'
        Then A 'history' pop up is opened 
        And The created 'query' should be listed

    Scenario: Create new Detection without required fields
        Given User is on 'crate detection' screen 
        And User input all valid values on 'required' fields 
        But User does not input any value on '<required_input>'
        When User clicks on 'Save' button 
        Then Detection was not created 
        And Message with the missing '<required_inout>' must be displayed
        And The '<required_input>' field must be highlighted in red         

    Scenario: Remove detection
        Given User has 'DUCs' listed on Library
        And 'DUCs' has 'Detections'
        And User 'remove' a 'Detection' 
        When User clicks on 'history' button
        Then A 'history' pop up is opened 
        And The removed 'Detection' is listed

    Scenario: DUC Info
        Given User has 'DUCs' listed on Library
        When User clicks on 'info' button on 'DUC'
        Then A 'information' pop up is opened 
        And All 'DUC' data should be displayed

    Scenario: Detection Info
        Given User has 'DUCs' listed on Library
        And 'DUCs' has 'Detections'
        When User clicks on 'info' button on 'Detection'
        Then A 'information' pop up is opened 
        And All 'Detection' data should be displayed 

    Scenario: Edit DUC
        Given User has 'DUCs' listed on Library
        And User has edited the '<duc_field>'
        And User leaves a required 'comment'
        When User clicks on 'save' button
        And User clicks on 'history' button
        Then A 'history' pop up is opened 
        And The new data input on '<duc_field>' is listed
        And The 'comment' input on update is shown on 'history'
        Examples:
            | duc_field    |
            | enabled      |
            | name         |
            | objective    |
            | description  |
            | instructions |
            | triage team  |
            | isue agre lv | 
            | category     | 
            | severity     |
            | priority     |
            | lifespan     |

    Scenario Outline: Cancel Edit DUC
        Given User has 'DUCs' listed on Library
        And User has edited the '<duc_field>'
        When User clicks on 'Cancel' button
        And User clicks on 'history' button
        Then A 'history' pop up is opened 
        And The new data input on '<duc_field>' is NOT listed
        Examples:
            | duc_field    |
            | enabled      |
            | name         |
            | objective    |
            | description  |
            | instructions |
            | triage team  |
            | isue agre lv | 
            | category     | 
            | severity     |
            | priority     |
            | lifespan     |

    Scenario Outline: Edit Detection
        Given User has 'DUCs' listed on Library
        And 'DUCs' has 'Detections'
        And User has edited the '<detection_field>'
        And User leaves a required 'comment'
        When User clicks on 'save' button
        And User clicks on 'history' button
        Then A 'history' pop up is opened 
        And The new data input on '<detection_field>' is listed  
        And The 'comment' input on update is shown on 'history'  
        Examples:
            | detection_field          |
            | enabled                  |
            | name                     |
            | detection query          |
            | raw log query            |
            | subscriber               |
            | asset item               |
            | notific. freq.           | 
            | time window              | 
            | detection group criteria |
            | exclusion attributes     |
            | lifespan                 |

    Scenario Outline: Cancel Edit Detection
        Given User has 'DUCs' listed on Library
        And 'DUCs' has 'Detections'
        And User has edited the '<detection_field>'
        When User clicks on 'Cancel' button
        And User clicks on 'history' button
        Then A 'history' pop up is opened 
        And The new data input on '<detection_field>' is NOT listed
        Examples:
            | detection_field          |
            | enabled                  |
            | name                     |
            | detection query          |
            | raw log query            |
            | subscriber               |
            | asset item               |
            | notific. freq.           |
            | time window              |
            | detection group criteria |
            | exclusion attributes     |
            | lifespan                 |