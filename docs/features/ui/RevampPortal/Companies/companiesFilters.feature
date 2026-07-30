Feature: Exceptions Section - Filters
  As a Partner(User)
  I want to filter a company's status on Companies page
  So I can get only the desired companies and status listed

Background:
    Given User is logged on Portal 
    And User is on Companies page 

  @HappyFlow
  Scenario: Apply filters without values (default)
    Given User has the Filters opened
    When User clicks on "Apply" button
    Then All Companies should be listed

  @HappyFlow
  Scenario: Reset Filters
    Given User has the Filters opened
    And User selects a "Company" on dropdown list
    And User selects a "Status" on dropdown list
    When User clicks on "Reset" button
    Then The Filter input fields are cleared
    And All Companies should be listed    

  Scenario: Applying Company filters
    Given User has the Filters opened
    When User selects a "<company>" from list 
        | company      | 
        | End Customer | 
    And User clicks on "Apply" button
    Then Only the specified "<company>" are listed

  Scenario: Apply Company filters with more than 1 input
    Given User has the Filters opened
    When User selects more than 1 input from "Company" dropdown list 
    And User clicks on "Apply" button
    Then Only the specified "Company" are listed
    And Selected "Company" must persist on input field 

  Scenario: Applying Status Filters
    Given User has the Filters opened
    When User selects a "<status>" from dropdown list 
        | status         | 
        | New            | 
        | Onboarding     | 
        | Ongoing        | 
        | On-Hold        | 
        | Change Request | 
        | Canceled       | 
    And User clicks on "Apply" button
    Then Selected "Status" must persist on input field 
    And The "Companies" related to the selected "Status" are listed    

  @CW-5069
  Scenario: Apply Status filters with more than 1 input
    Given User has the Filters opened
    When User selects more than 1 input from "Status" dropdown list 
    And User clicks on "Apply" button
    Then Selected "Status" must persist on input field 
    And The "Companies" related to the selected "Status" are listed 

  Scenario: Applying Combined Filters
    Given User has the Filters opened
    When User selects a "<company>" and "<status>" from dropdown list 
        | company      | status         | 
        | End Customer | New            | 
        | End Customer | Onboarding     | 
        | End Customer | Ongoing        | 
        | End Customer | On-Hold        | 
        | End Customer | Change Request | 
        | End Customer | Canceled       | 
    And User clicks on "Apply" button
    Then Selected "Status" must persist on input field 
    And Selected "Company" must persist on input field
    And The alerts related to the selected "Detection" are listed  
    And The "Companies" related to the selected "Status" are listed 
  
  @CW-5069
  Scenario: Applying Combined Filters with more than 1 status
    Given User has the Filters opened
    When User selects a "<company>" from list
        | company      | 
        | End Customer | 
    And User selects more than 1 input from "Status" dropdown list          
    And User clicks on "Apply" button
    Then Selected "Status" must persist on input field 
    And Selected "Company" must persist on input field
    And The "Companies" related to the selected "Status" are listed     

  @CW-5069
  Scenario: Status selection checkbox
    Given User has the Filters opened
    When User selects more than 1 input from "Status" dropdown list   
    Then The respective "Status" box must be checked
    And The "Status" names must be reflected on input field

  Scenario: Removing input from Company field
    Given User selects a "Company" on dropdown list
    When User clicks on "X" button on selected "Company"
    Then The selected input must be removed

  Scenario: Clearing all inputs from Company field
    Given User selects many "Companies" on dropdown list
    When User clicks on "X" button on "Company" field
    Then All inputs must be removed

  Scenario: Removing input from Status field
    Given User select a "Status" on dropdown list
    When User clicks on "X" button on selected "Status"
    Then The selected input must be removed

  Scenario: Clearing all inputs from Status field
    Given User selects many "Status" on dropdown list
    When User clicks on "X" button on "Status" field
    Then All inputs must be removed     
