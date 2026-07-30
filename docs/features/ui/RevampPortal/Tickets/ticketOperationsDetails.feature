Feature: Ticket Operations and Information (ticketOperationsDetails.feature)
  As a Partner(User)
  I want to see Ticket details
  So I can manage the information

Background:
  Given I am logged into Revamp Portal 
  And I am on Tickets page
  And I opened a "Ticket"

# Buttons
  Scenario: Assign a Ticket 
    Given I click on "Assign ticket to"
    And I select an "Agent" from dropdown list
    When I click on "Save" button
    Then The "Ticket was successfully assigned" notification is displayed 
    And The new assinged "Agent" should be displayed on "Info" 

  Scenario: Close a Ticket 
    Given I click on "Close Ticket"
    And I insert a "Resolution Note"
    When I click on "Change status to Closed" button
    Then The "Ticket closed" notification is displayed 
    And The "Ticket" should have the "Closed" status

  Scenario: ReOpen a Ticket 
    Given I opened a closed "Ticket"
    When I click on "ReOpen Ticket"
    Then The "Ticket reopened with success" notification is displayed 
    And The "Ticket" should have the "Open" status

# Status sync
  Scenario: Ticket closed on Revamp must sync with Partner Portal
    Given I have closed a "Ticket" on "Revamp Portal"
    And I open the "Issue" section on "Partner Portal"
    When I search for the "Ticket" closed
    Then The "Ticket" must have the "Closed" status on "Partner Portal" 

  Scenario: Ticket closed on Partner Portal must sync with Revamp
    Given I have closed a "Ticket" on "Partner Portal"
    And I open the "Tickets" section on "Revamp Portal"
    When I search for the "Ticket" closed
    Then The "Ticket" must have the "Closed" status on "Revamp Portal"     

  Scenario: Sync Ticket Status on Revamp and Partner Portal
    Given A "Ticket" has changed "<status>" on "Revamp Portal"
      | status |
      | New    |
      | Open   |
      | Closed |
    And I open the "Issue" section on "Partner Portal"
    When I search for the "Ticket" that changed status
    Then The "Ticket" must have the "<status>" status on "Partner Portal"    

# Notes
  @CW-4652
  Scenario Outline: Add a Public/Private Note to Ticket
    Given I opened a "Ticket"
    When I click on "Add Note"
    And I select the "<type>" via toggle button
    And I input a "string" on note box
    And I click on "Submit" button
    Then A new note with the "string" should be displayed on Ticket
    Examples:
      | type    |
      | Private |
      | Public  | 

  @CW-4652
  Scenario Outline: Add a Public/Private Note with attachment to Ticket
    Given I opened a "Ticket"
    When I click on "Add Note"
    And I select the "<type>" via toggle button
    And I upload an "attachment"
    And I click on "Submit" button
    Then A new note with the "attachment" should be displayed on Ticket
    Examples:
      | type    |
      | Private |
      | Public  |

  @CW-4652
  Scenario Outline: Add a Public/Private Note with not supported attachment file to Ticket with Error
    Given I opened a "Ticket"
    When I click on "Add Note"
    And I select the "<type>" via toggle button
    And I upload an not supported "attachment" file type
    And I click on "Submit" button
    But The system has overdue the submission timeout
    Then An Error message should be displayed to the User
    Examples:
      | type    |
      | Private |
      | Public  |  

  @CW-4652
  Scenario Outline: Add a Public/Private Note with a larger than possible attachment file to Ticket with Error
    Given I opened a "Ticket"
    When I click on "Add Note"
    And I select the "<type>" via toggle button
    And I upload an "attachment" file larger than the allowed size
    And I click on "Submit" button
    But The system has overdue the submission timeout
    Then An Error message should be displayed to the User
    Examples:
      | type    |
      | Private |
      | Public  |                           