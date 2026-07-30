Feature: LogScale Parsers

Background: PRe-requisites 
    Given User is logged in as 'Vijilan' account
    And 'LogScale' is connected to server

    Scenario: [HappyFlow] Create New Parser
        Given User is on 'Create New Parser' page 
        When User input a valid 'Name'
        And User selects a 'Product'
        And User insert a valid 'JSON Parser'
        And User clicks on 'SAve' button 
        Then The 'Parser' was successfully created message is displayed
        And The new 'Parser' was added to listing

    Scenario: Create Parser with JSON format not valid
        Given User is on 'Create New Parser' page 
        When User input a valid 'Name'
        And User selects a 'Product'
        But User insert a valid not valid 'JSON' on Parser field 
        And User clicks on 'SAve' button 
        Then Error message on 'Parser' field is displayed to user        

    Scenario: [HappyFlow] Cancel Create New Parser
        Given User is on 'Create New Parser' page 
        And User input a valid 'Name'
        And User selects a 'Product'
        And User insert a valid 'JSON Parser'
        When User clicks on 'Cancel' button 
        Then User is redirected to 'SIEM > Parser' page
        And The 'Parser' was not created 

    Scenario: View Parser
        Given User is on 'SIEM > Parser' page
        When User clicks on 'View' button of a 'Parser'
        Then A Modal with the 'Parser' JSON is displayed

    Scenario: Edit Parser Page 
        Given User is on 'SIEM > Parser' page
        When User clicks on 'edit' button of a 'Parser' on list
        Then Edit 'Parser' page is opened 
        And The 'name' field is blocked to input
        And The 'prpduct' field is blocked to input 
        And The 'parser' field is possible to input

    Scenario: Edit Parser Page with success
        Given User is on 'Parser Edit' page
        When User insert a valid 'JSON' on Parser field 
        And User clicks on 'SAve' button 
        Then The 'Parser' was successfully edited message is displayed
        And The 'parser' JSON on 'view' button was updated

    Scenario Outline: Edit Parser with JSON format not valid
        Given User is on 'Parser Edit' page
        When User insert a '<json_format>' on Parser field 
        And User clicks on 'SAve' button 
        Then Error message on 'Parser' field is displayed to user
        Examples:
            | json_format       |
            | key without value |
            | not closing array | 
            | not closing json  |
