Feature: Date Filter in the Ticket listing
  As a Partner(User)
  I want to filter my ticket list by date
  So that I can find specific tickets

  Background:
    Given I am logged on with a 'Partner' user in Revamp Portal
    And I go to the Tickets page
    And I have tickets associated to my account

    Scenario: Filtering Tickets by Open Date
      Given I select "Open Date" on filter dropdown list
      And I select a "<open_date_option>" in "Open Date" dropdown list
        | open_date_option |
        | Last 24 hours      |
        | Last 7 days      |
        | Last 30 days     |
        | Last 90 days     |
      When I click on "Apply" button
      Then Only the "Tickets" that were opened in the selected period must be listed

    Scenario: Filtering Tickets by Custom Date 
      Given I select "Custom Date" option on "Open Date" filter
      And I select a valid "Start Date" and "End Date"
      When I click on "Apply" button
      Then Only the "Tickets" that were opened between the "Start Date" and "End Date" must be listed 

    Scenario: Selecting End date lower than Start date on Custom Date Filter
      Given I select "Custom Date" option on "Open Date" filter
      And I select an "End Date" lower than "Start Date"
      When I click on "Apply" button
      Then An error message should be displayed to the User indicating that the End Date must be higher than Start Date

    Scenario: Selecting future year on Custom Date Filter - Open Date
        Given I select "Custom Date" option on "Open Date" filter
        And I select a year on "Start Date" later than 2027 
        When I click on "End Date" date selection
        Then The year options on "End Date" selection should begin on 2027 and go further in the future years

    Scenario: Selecting future year on Custom Date Filter - End Date
        Given I select "Custom Date" option on "Open Date" filter
        And I select a year on "End Date"
        When I click on "Start Date" date selection
        Then The year options on "Start Date" selection should end on the selected "End Date" year and go back to the past years
