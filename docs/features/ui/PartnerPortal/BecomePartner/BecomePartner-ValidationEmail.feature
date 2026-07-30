Feature: Become a Partner - Setting Password
  As a 'User'
  I want to validate my 'Email' 
  So that I can access Partner Portal

Background: 
  Given User input 'First Name' as 'FirstName'
  And User input 'Last Name' as 'LastName'
  And User input 'Company Name' as 'TestCompany'
  And User input 'Email' as 'testing.email@vijilan.com'
  And 'Email' was not used before on 'Sign Up'

  Scenario: Validation email
    Given User has received the 'Validation' email 
    When User clicks on 'Validation Email' link 
    Then User is redirected to "Validation" page
    And A message 'E-mail successfully validated' should be displayed

  Scenario: Expired link
    Given User has received the 'Valition' email 
    And The 'Validation Email' link has expired
    When User clicks on 'Validation Email' link 
    Then User is redirected to "Exception" page
    And The 'Exception' page notifies that the link has expired

  Scenario: Using the Validation link more than once
    Given User has received the 'Approval' email 
    And The 'Validation Email' link was already used
    When User clicks on 'Validation Email' link 
    Then User is redirected to "Exception" page
    And The 'Exception' page notifies that the link is not available

  Scenario: Validation email text verification
    Given User has received the 'Validation' email 
    When User opened the 'Validation' email 
    Then The content 1st line message is 'Dear Partner,'
    And The content 2nd line message is 'Thank you for signing up with Vijilan! We're excited to have you join our network.'
    And The content 3rd line message is 'To ensure the security of your account and to activate all features, please validate your email address by clicking the button below:'
    And The content 4th line message is 'Validate My Email Address' button
    And The content 5th line message is 'Validate email' link
    And The content 6th line message is 'Welcome aboard!'
    And The content 7th line message is 'Sincerely,'
    And The content 8th line message is 'The Vijilan Team'

# Validation of existing emails CW-6740
  Scenario: Signup with already existing email notification
    Given An User 'email' that is registered for an 'Partner' account 
    And User insert his 'email' on 'signup'
    And User inputs all other required 'data' for signup
    And User verifies 'Captcha'
    When User clicks on 'Sign Up' button
    Then User is redirected to 'Account already exists' page
    And The message 'Hello! It appears your company already has a Vijilan account. Please contact your administrator to be added as a user. If you have any questions, please contact support@vijilan.com.' should be displayed
    And The 'Master' user role receives the signup attemp notification on respective 'email' 

# Validation of existing emails CW-6740
  Scenario: Signup with already existing email notification for account master
    Given An User 'email domain' that is registered for an 'Partner' account 
    And User insert his 'email' on 'signup'
    And User inputs all other required 'data' for signup
    And User verifies 'Captcha'
    When User clicks on 'Sign Up' button
    Then User is redirected to 'Account already exists' page
    And The message 'Hello! It appears your company already has a Vijilan account. Please contact your administrator to be added as a user. If you have any questions, please contact support@vijilan.com.' should be displayed
    And The 'Master' user role receives the signup attemp notification on respective 'email'


    