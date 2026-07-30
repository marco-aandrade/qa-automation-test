@ui @login
Feature: Login
  As a Partner(User)
  I want to insert my email and password
  So I can receive a Verification Code

  @success @login
  Scenario Outline: Login
    Given I am at the Login page
    When I input the email "a1.facilities@vijilantest.com"
    And I input the password "M@rco123!@#"
    And I click in "Sign in"
    Then I should see the Home Page 

  @failure @login
  Scenario Outline: Uncessfull Login
    Given I am at the Login page
    And I input the email "a1.facilities@vijilantest.com"
    And I input the password "notapassword123"
    And I click in "Sign in"
    Then I should see the error message "Sorry, unrecognized username or password."

  @failure @login
  Scenario Outline: Uncessfull Login with empty fields
    Given I am at the Login page
    And I input the email ""
    And I input the password ""
    And I click in "Sign in"
    Then I should see the error message "Username or email address field is required."