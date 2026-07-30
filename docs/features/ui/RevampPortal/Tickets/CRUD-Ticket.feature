Feature: CRUD - Ticket Revamp Portal
  As a Partner(User)
  I want to create, edit or close a ticket
  So that I can manage an issue

Background:
  Given I am logged in Revamp Portal 
  And I go to the Tickets page

  # Create
  Scenario: Add a new Ticket with all inputs filled
    Given I open the "Add Ticket" forms
    When I input valid values on required fields
    And I click on "Add Ticket" confirm button
    Then A new Ticket is created
    And The new Ticket must be listed
    And The new ticket is also created into the Legacy Portal
    And Th new ticket has the same information on both Revamp and Legacy Portals

  Scenario Outline: Add a new Ticket error
    Given I open the "Add Ticket" forms
    When User leave the "<input_field>" blank
    And I input valid values on other required fields
    And I click on "Add Ticket" confirm button
    Then A new Ticket should not be created 
    And An error message should be displayed about the blank field
    Examples: 
      | input_field  |
      | Company Name |
      | Team         |
      | Severity     |
      | Subject      |
      | Description  |

  Scenario: Create Ticket with attachment
    Given I open the "Add Ticket" forms
    When I input valid values on required fields
    And I upload an "attachment" to the forms
    And I click on "Add Ticket" confirm button
    Then A new Ticket is created
    And The new Ticket must be listed
    And The attachment must be inside the ticket
    And The attachment in new ticket must be the same on both Revamp and Legacy Portals   

  # Close Ticket Sync
  Scenario: Sync status of a closed Ticket in Revamp with Legacy Portal
    Given I close a "Ticket" on "Revamp Portal"
    When I open the "Issue" section on "Legacy Portal"
    And I filter by "Closed" status
    Then The ticket changed the status to "Closed" on "Revamp Portal" must be listed as "Closed" on "Legacy Portal" 

  Scenario: Sync status of a closed Ticket in Legacy with Revamp Portal
    Given I close a "Ticket" on "Legacy Portal"
    When I open the "Issue" section on "Revamp Portal"
    And I filter by "Closed" status
    Then The ticket changed the status to "Closed" on "Legacy Portal" must be listed as "Closed" on "Revamp Portal"   

  # Sync status
  Scenario Outline: Sync status of a Ticket changed in Revamp with Legacy Portal
    Given I change the status of a "Ticket" to "<new_status>" on "Revamp Portal"
    When I open the "Issue" section on "Legacy Portal"
    And I filter by "<new_status>" status
    Then The ticket changed the status to "<new_status>" on "Revamp Portal" must be listed as "<new_status>" on "Legacy Portal"
    Examples:
      | new_status |
      | New        |
      | Open       |
      | Closed     |
