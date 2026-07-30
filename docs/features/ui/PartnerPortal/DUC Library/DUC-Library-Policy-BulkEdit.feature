Feature: DUC Library - Policy Bulk Action Edit

Background:
    Given User is logged in as 'Vijilan' view
    And User is on 'DUC Library' page

    Scenario: Policy Bulk Edit form fields
        Given User is on 'DUC Library' page 
        When User opens the 'Bulk Edit'
        Then The 'Triage Team' field is present on edit 'forms'
        And The 'Category' field is present on edit 'forms'
        And The 'Severity' field is present on edit 'forms'
        And The 'Priority' field is present on edit 'forms'

    Scenario Outline: Policy Bulk Edit change on specific fields
        Given User is on 'DUC Library' page 
        And User opens the 'Bulk Edit'
        When User changes the '<edit_field>'
        And User confirm the change for other 'DUC Detections'
        Then The '<edit_field>' field was successfully updated 
        And The other selected 'DUC Detections' was successfully updated
        Examples: 
            | edit_field    |
            | Triage Team   |
            | Category      |
            | Severity      |
            | Priority      |

    Scenario Outline: Policy Bulk Edit change reflect on other Detections
        Given User is on 'DUC Library' page 
        And User uses the 'Bulk Edit' to updated the '<edit_field>' for many 'DUC Detections'
        When User opens each 'DUC Detections' that has updated
        Then The '<edit_field>' field was successfully updated 
        Examples: 
            | edit_field    |
            | Triage Team   |
            | Category      |
            | Severity      |
            | Priority      |            

    Scenario: Policy Bulk Edit change on more than one field
        Given User is on 'DUC Library' page 
        And User opens the 'Bulk Edit'
        When User changes the '<edit_field_1>'
        And User changes the '<edit_field_2>'
        And User confirm the change
        Then No prompt regarding updating other 'DUC Detections' is displayed
        And '<edit_field_1>' field was successfully updated 
        And The '<edit_field_2>' field was successfully updated 
        Examples: 
            | edit_field_1  | edit_field_2  |
            | Triage Team   | Category      |
            | Triage Team   | Severity      |
            | Triage Team   | Priority      |
            | Category      | Severity      |
            | Category      | Priority      |
            | Severity      | Priority      |