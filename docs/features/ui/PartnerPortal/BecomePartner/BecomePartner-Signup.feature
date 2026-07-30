Feature: Become a Partner - New Onboarding
  As a lead
  I want to create an account 
  So that I can become a Vijilan's Partner

Background: 
  Given User in on 'Signup' page
  And User has insert all 'required' fields
  But User has not insert 'email' field

  Scenario: Field placeholders
    Given User in on 'Signup' page
    When User lookup on 'required' fields placeholders 
    Then First name field must be writen as 'First name*'
    And Last name field must be writen as 'Last name*'
    And Email field must be writen as 'Company E-mail*'
    And Company Name field must be writen as 'Company name*'

  Scenario: New Partner creating new account
    Given User insert a new valid 'email@domain.com'
    And User verifies 'Captcha'
    When User clicks on 'Sign Up' button
    Then User is redirected to 'Registration successful' page

  Scenario: Existing Partner creating a new account
    Given User insert an existing email 'email@domain.com'
    And User verifies 'Captcha'
    When User clicks on 'Sign Up' button
    Then User is redirected to 'Account already exists' page
    And The message 'Hello! It appears your company already has a Vijilan account. Please contact your administrator to be added as a user. If you have any questions, please contact support@vijilan.com.' should be displayed

  Scenario: Existing Canceled Partner with creating a new account
    Given User insert an existing email 'email@domain.com'
    And 'Partner' have the 'Canceled' Status
    And User verifies 'Captcha'
    When User clicks on 'Sign Up' button
    Then User is redirected to 'Account already exists' page
    And The message 'Hello! It appears your company already has a Vijilan account. Please contact your administrator to be added as a user. If you have any questions, please contact support@vijilan.com.' should be displayed

  Scenario: 'Request new' link redirect on success page
    Given User in on 'Registration successful' page
    When User clicks on 'Request new' link
    Then An email with the new link should be sent to User email

  Scenario: 'support@vijilan.com' link redirect on success page
    Given User in on 'Registration successful' page
    When User clicks on 'support@viilan.com' link
    Then The write email window should be opened

  Scenario: 'support@vijilan.com' link redirect on success page
    Given User in on 'Registration successful' page
    When User clicks on 'support@viilan.com' link
    Then The write email window should be opened    

