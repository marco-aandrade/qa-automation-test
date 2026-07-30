Feature: Multi Factor Authentication
  As a Partner(User)
  I want to insert a Verification Code
  So that I can login into the Partner Portal

Background:
    Given User is on Login Page 
    And User inserts a valid "email_address"
    And User inserts a valid "password"
    And User clicks on "Next" button    

  @HappyFlow @Regression @Sanity
  Scenario: Verification Code validation
    Given User is on Verification Code Page
    When User inserts a Valid "Verification Code" 
    And User tries to "Login"
    Then The user is redirected to Home Page

  @UnHappyFlow
  Scenario: Insert wrong Verification Code
    Given User is on Verification Code Page
    When User inserts a not valid "Verification Code" 
    And User tries to "Login"
    Then An error message "Code Invalid" is shown    

  @HappyFlow @Regression @Sanity
  Scenario: Verification Code Resend
    Given User is on Verification Code Page
    When User clicks on "Resend Code"
    Then A new "Verification Code" should be sent to email

  Scenario: Verification Code Resend after 10minutes
    Given User is on Verification Code Page
    And User waits 10 minutes
    When User clicks on "Resend Code"
    Then A new "Verification Code" should be sent to email    

  Scenario: Resent Verification Code login
    Given User is on Verification Code Page
    And User clicks on "Resend Code"
    And User has received a new "Verification Code" 
    When User inserts a Valid "Verification Code" 
    And User tries to "Login"
    Then The user is redirected to Home Page   

  Scenario: Verification Code Retry
    Given User is on Verification Code Page
    And User inserts a Invalid "Verification Code"
    And User tries to "Login"
    When User inserts a Valid "Verification Code" 
    And User tries to "Login"
    Then The user is redirected to Home Page   

  Scenario: Terms and Conditions Page
    Given User is on Verification Code Page
    When User clicks on "Terms and Conditions" link
    Then The user is redirected "Terms and Conditions" page  

  Scenario: Privacy Policy Page
    Given User is on Verification Code Page
    When User clicks on "Privacy Policy" link
    Then The user is redirected "Privacy Policy" page      


