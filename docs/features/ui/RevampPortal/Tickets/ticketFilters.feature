Feature: Filter the Ticket listing
  As a Partner(User)
  I want to filter my ticket list
  So that I can find specific tickets

Background:
    Given I am logged on with a 'Partner' user in Revamp Portal
    And I go to the Tickets page
    And I have tickets associated to my account
## default filter values
# Status: New | Open
# Severity: Low | Medium | High
# Issue Type: Alert | Incident | Request
  Scenario: Applying filters without values
    Given I click on the 'Open Filters' button
    And I click on the 'Open Filters' button
    When I click on "Apply" button on Filter
    Then Only tickets with 'New' and 'Open' status are listed
    And Only tickets with 'Low', 'Medium' and 'High' severity are listed
    And Only tickets with 'Alert', 'Incident' and 'Request' type are listed

  Scenario: Opening the Tickets page for the first time
    Given I opened a random page in the "Revamp Portal"
    When I go to the the "Tickets" page
    Then The tickets associated to my account are listed 
    And Only tickets with 'New' and 'Open' status are listed
    And Only tickets with 'Low', 'Medium' and 'High' severity are listed
    And Only tickets with 'Alert', 'Incident' and 'Request' type are listed    

  Scenario: Reset Filters
    Given I click on the 'Open Filters' button
    And I select a "Company" on dropdown list
    And I select a "Status" on dropdown list
    When I click on "Reset" button
    Then The Filter input fields are cleared
    And The default filter values are applied  

  # Search filter
  Scenario: Filtering Tickets by Search input
    Given User input a valid "string" on "Search" input field
    When I click on "Apply" button
    Then Only the "Tickets" that contains the "string" must be listed

    Scenario: Filtering Tickets by Multiple Fields with Search input
    Given User input a valid "string" on "Search" input field
    And I select a "<filter>" value from dropdown list 
        | filter    |
        | Type      |
        | Status    |
        | Severity  |
        | Open Date |
        | Company   |
    When I click on "Apply" button
    Then Only the "Tickets" that contains the "string" must be listed
    And Only the "Tickets" related to the "<filter>" are listed

  # Company filter
  Scenario: Filtering Tickets by Company
    Given I select a "<company>" from list 
        | company      | 
        | Vijilan-Dev  |
        | Vijilan-Prod |
    When I click on "Apply" button
    Then Only the "Tickets" related to the "<company>" are listed

  Scenario: Filtering Tickets by more than 1 Company
    Given  I select more than 1 input from "<company>" dropdown list 
        | company      | 
        | Vijilan-Dev  |
        | Vijilan-Prod |
    When I click on "Apply" button
    Then Only the "Tickets" related to the "<company>" are listed
    And Selected "<company>" must persist on input field 

  Scenario: Multiple filters  with Company
    Given I select a "<company>" from dropdown list 
        | company      | 
        | Vijilan-DEV  |
        | Vijilan-PROD  |
    And I select a "<filter>" value from dropdown list 
        | filter    |
        | Type      |
        | Status    |
        | Severity  |
        | Open Date |
    When I click on "Apply" button
    Then Only the "Tickets" related to the "<company>" are listed
    And Only the "Tickets" related to the "<filter>" are listed

  # Status filter
  Scenario: Filtering Tickets by Status
    Given I select a "<status>" from list 
        | status | 
        | new    |
        | open   |
        | closed |
    When I click on "Apply" button
    Then Only the "Tickets" related to the "<status>" are listed  

  Scenario: Filtering Tickets by more than 1 Status
    Given  I select more than 1 input from "<status>" dropdown list 
        | status | 
        | new    |
        | open   |
        | closed |
    When I click on "Apply" button
    Then Only the "Tickets" related to the "<status>" are listed
    And Selected "<status>" must persist on input field .

  Scenario: Multiple filters with Status
    Given I select a "<status>" from dropdown list 
        | status | 
        | new    |
        | open   |
        | closed |
    And I select a "<filter>" value from dropdown list 
        | filter    |
        | Type      |
        | Company    |
        | Severity  |
        | Open Date |
    When I click on "Apply" button
    Then Only the "Tickets" related to the "<status>" are listed
    And Only the "Tickets" related to the "<filter>" are listed

  # Severity filter
  Scenario: Filtering Tickets by Severity
    Given I select a "<severity>" from list 
        | severity | 
        | low      |
        | medium   |
        | high     |
    When I click on "Apply" button
    Then Only the "Tickets" related to the "<severity>" are listed  

  Scenario: Filtering Tickets by more than 1 Severity
    Given  I select more than 1 input from "<severity>" dropdown list 
        | severity | 
        | low      |
        | medium   |
        | high     |
    When I click on "Apply" button
    Then Only the "Tickets" related to the "<severity>" are listed
    And Selected "<severity>" must persist on input field     

  Scenario: Multiple filters with Severity
    Given I select a "<severity>" from dropdown list 
        | severity | 
        | low      |
        | medium   |
        | high     |
    And I select a "<filter>" value from dropdown list 
        | filter    |
        | Type      |
        | Company   |
        | Status    |
        | Open Date |
    When I click on "Apply" button
    Then Only the "Tickets" related to the "<severity>" are listed
    And Only the "Tickets" related to the "<filter>" are listed

  # Type filter
  Scenario: Filtering Tickets by Type
    Given I select a "<type>" from list 
        | type     | 
        | alert    |
        | incident |
        | request |
    When I click on "Apply" button
    Then Only the "Tickets" related to the "<type>" are listed 

  Scenario: Filtering Tickets by more than 1 Type
    Given  I select more than 1 input from "<type>" dropdown list 
        | type     | 
        | alert    |
        | incident |
        | request |
    When I click on "Apply" button
    Then Only the "Tickets" related to the "<type>" are listed
    And Selected "<type>" must persist on input field     

  Scenario: Multiple filters with Type
    Given I select a "<type>" from dropdown list 
        | type     | 
        | alert    |
        | incident |
        | request |
    And I select a "<filter>" value from dropdown list 
        | filter    |
        | Severity  |
        | Company   |
        | Status    |
        | Open Date |
    When I click on "Apply" button
    Then Only the "Tickets" related to the "<type>" are listed
    And Only the "Tickets" related to the "<filter>" are listed

  # Open Date filter
  Scenario: Filtering Tickets by Opening Date
    Given I select a "<open_date>" from list 
        | open_date     | 
        | last 24 hours |
        | last 7 days   |
        | last 15 days  |
        | last 30 days  |
    When I click on "Apply" button
    Then Only the "Tickets" related to the "<open_date>" are listed   

  Scenario: Multiple filters with Open Date
    Given I select a "<open_date>" from list 
        | open_date     | 
        | last 24 hours |
        | last 7 days   |
        | last 15 days  |
        | last 30 days  |
    And I select a "<filter>" value from dropdown list 
        | filter    |
        | Severity  |
        | Company   |
        | Status    |
        | Type      |
    When I click on "Apply" button
    Then Only the "Tickets" related to the "<open_date>" are listed
    And Only the "Tickets" related to the "<filter>" are listed    

# Input boxes selection, removal and clear
  Scenario: Status selection checkbox
    Given  I select more than 1 input from "<status>" dropdown list 
        | status | 
        | new    |
        | open   |
        | closed |  
    When I open the "Status" dropdown list
    Then The selected "<status>" box must be checked

  Scenario: Company selection checkbox
    Given  I select more than 1 input from "<company>" dropdown list 
        | company      | 
        | Vijilan-Dev  |
        | Vijilan-Prod |
    When I open the "Company" dropdown list
    Then The selected "<company>" box must be checked

  Scenario: Issue Type selection checkbox
    Given  I select more than 1 input from "<type>" dropdown list 
        | type     | 
        | alert    |
        | incident |
        | request |
    When I open the "Type" dropdown list
    Then The selected "<type>" box must be checked    

  Scenario: Severity selection checkbox
    Given  I select more than 1 input from "<severity>" dropdown list 
        | severity | 
        | low      |
        | medium   |
        | high     |
    When I open the "Severity" dropdown list
    Then The selected "<severity>" box must be checked    

  Scenario: Clearing all inputs from Filter fields
    Given I select a "<filter>" value from dropdown list 
        | filter    |
        | Severity  |
        | Company   |
        | Status    |
        | Type      |
    When I click on "X" button on "<filter>" field
    Then All inputs on "<filter>" field must be removed