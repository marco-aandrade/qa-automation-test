Feature: Exceptions Section - Filters
  As a Partner(User)
  I want to filter my alerts on Exceptions page
  So I can get only the desired alerts listed

Background:
    Given User is logged on Portal 
    And User is on Exceptions page 

  @HappyFlow @Regression
  Scenario: Apply filters without values (default)
    Given User has the Filters opened
    When User clicks on "Apply" button
    Then All Alerts should be listed

  @HappyFlow @Regression
  Scenario: Reset Filters
    Given User has the Filters opened
    And User selects a "Company" on dropdown list
    And User selects a "Detection" on dropdown list
    When User clicks on "Reset" button
    Then The Filter input fields are cleared
    And All Alerts should be listed    

  @CW-5070 @CW-5258
  Scenario: Applying Company filters to load Detections
    Given User has the Filters opened
    When User selects a "<company>" from dropdown list 
        | company      | 
        | End Customer | 
    Then The selected "<company>" should be set on "Company" input
    And Only the "Detections" related to the "<company>" are listed on dropdown list

  @HappyFlow @Regression
  Scenario: Applying Company filters
    Given User has the Filters opened
    When User selects a "<company>" from list 
        | company      | 
        | End Customer | 
    And User clicks on "Apply" button
    Then Only the specified "<company>" Alerts are listed

  @CW-5070 @CW-5258
  Scenario: Apply Company filters with more than 1 input
    Given User has the Filters opened
    When User selects more than 1 input from "Company" dropdown list 
    And User clicks on "Apply" button
    Then Only the specified "Company" Alerts are listed 
    And selected "Company" must persist on input field 

  @HappyFlow @Regression
  @CW-5070 @CW-5258
  Scenario: Applying Detection Filters
    Given User has the Filters opened
    When User selects a "<detection>" from dropdown list 
        | detection   | 
        | Office365   | 
        | Crowdstrike | 
        | Fortigate   | 
    And User clicks on "Apply" button
    Then The selected "Detection" are listed on the input box
    And The alerts related to the selected "Detection" are listed    

  @CW-5070
  Scenario: Apply Detection filters with more than 1 input
    Given User has the Filters opened
    When User selects more than 1 input from "Detection" dropdown list 
    And User clicks on "Apply" button
    Then Only the specified "Detection" Alerts are listed 
    And selected "Detection" must persist on input field 

  @Regression
  @CW-5070
  Scenario: Applying Combined Filters
    Given User has the Filters opened
    When User selects a "<company>" and "<detection>" from dropdown list 
        | company      | detection   |
        | End Customer | Office365   |
        | End Customer | Fortigate   |
        | End Customer | Crowdstrike |
    And User clicks on "Apply" button
    Then The selected "Detection" are listed on the input box
    And The alerts related to the selected "Detection" are listed   

  Scenario: Detection selection checkbox
    Given User has the Filters opened
    When User selects more than 1 input from "Detection" dropdown list  
    Then The respective "Detection" box must be checked

  Scenario: Removing input from Company field
    Given User selects a "Company" on dropdown list
    When User clicks on "X" button on selected "Company"
    Then The selected input must be removed

  Scenario: Clearing all inputs from Company field
    Given User selects many "Companies" on dropdown list
    When User clicks on "X" button on "Company" field
    Then All inputs must be removed

  Scenario: Removing input from Detection field
    Given User select a "Detection" on dropdown list
    When User clicks on "X" button on selected "Detection"
    Then The selected input must be removed

  Scenario: Clearing all inputs from Detection field
    Given User selects many "Detections" on dropdown list
    When User clicks on "X" button on "Detection" field
    Then All inputs must be removed     
