Feature: [PartnerPortal] Assets - Filter
  As a Partner(User)
  I want to filter my Assets on Assets page
  So I can get only the desired Assets listed

Background:
    Given User is logged on Portal as 'Partner' view
    And User is on Assets page

  Scenario: Vendor item listing
    Given User clicks on 'Vendor' field 
    When User selects a 'Vendor' from list 
    Then A series of existing 'Vendor' should be listed

  Scenario: Filter assets by Vendor
    Given User clicks on 'Vendor' field 
    When User selects a 'Vendor' from list 
    And User clicks on 'search' button
    Then Only related Assets from the selected 'Vendor' should be listed

  Scenario: Filter assets by Search box
    Given User clicks on 'Search' field 
    When User input a 'String' on 'Search' box
    And User clicks on 'search' button
    Then Only related Assets which contains the input 'String' should be listed

  Scenario: Field placeholders - Search and Vendor
    Given User is on 'Assets' Page
    When User lookup on 'required' fields placeholders 
    Then Subscriber field must be writen as 'all subscribers' on input box
    And Subscriber status field must be writen as 'all subscription status' on input box
    And 'Search' field must be writen as 'type words to match' on input box
    And 'Vendor' field must be writen as 'all vendors' on input box
    And Type field must be writen as 'all types' on input box