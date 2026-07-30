Feature: [PartnerPortal] Assets - New Asset button
  As a Partner(User)
  I want to navigate through Assets page
  So I can create a new Asset

  Scenario: [PartnerView] Add new Asset
    Given User is logged on Portal as 'Partner' view
    And User is on Assets page
    And User Clicks on 'Select an option' dropdown list
    When User select the 'Add' Asset Action
    Then User is redirected to a new window for 'Asset' creation
    And Previous 'Asset' screen must not be reloaded

  Scenario: [VijilanView] Add new Asset
    Given User is logged on Portal as 'Vijilan' view
    And User is on Assets page
    And User Clicks on 'Select an option' dropdown list
    When User select the 'Add' Asset Action
    Then User is redirected to a new window for 'Asset' creation
    And Previous 'Asset' screen must not be reloaded    

