## Cucumber POC
Feature: Login - Example 

  Scenario: Login on Partner Portal
    Given I am at the Login page
    When I input the email "a1.facilities@vijilantest.com"
    And I input the password "V!j1l@n@2023"
    And I click in "Sign in"
    Then I should see the Home Page