Feature: Become a Partner - Setting Password
  As a 'Partner'
  I want to create a new password 
  So that I can access Partner Portal

Background: 
  Given User has successfully created a 'new account'
  And User has 'First Name' as 'FirstName'
  And User has 'Last Name' as 'LastName'
  And User has 'Company Name' as 'TestCompany'
  And User has 'Email' as 'testing.password@gmail.com'

  Scenario: Approval email for pasword creation
    Given User has received the 'Approval' email 
    When User clicks on 'Password creation' link 
    Then User is redirected to "First Login" page

  Scenario: New password creation 
    Given User is on "First Login" page
    When User insert a 'Password' that follow the rules
    And  User confirms the 'Password'
    And User clicks on 'Confirm' button
    Then User is redirected to "Successfull" password creation page

  Scenario: Not valid password creation 
    Given User is on "First Login" page
    When User insert a 'Password' which doesn't follow the rules
    And  User confirms the 'Password' on 'Confirmation' field
    And User clicks on 'Confirm' button
    Then An exception should notify user that 'Password' doesn't follow the rules

  Scenario: Not valid password confirmation
    Given User is on "First Login" page
    When User insert a 'Password' that follow the rules
    And  User insert a different 'Password' on 'Confirmation' field
    And User clicks on 'Confirm' button
    Then An exception should notify user that 'Confirmation' isn't the same as 'Password'   

  Scenario: Expired link
    Given User has received the 'Approval' email 
    And The 'Password creation' link has expired
    When User clicks on 'Password creation' link 
    Then User is redirected to "Exception" page
    And The 'Exception' page notifies that the link has expired

  Scenario: Using the new password link more than once
    Given User has received the 'Approval' email 
    And The 'Password creation' link was already used
    When User clicks on 'Password creation' link 
    Then User is redirected to "Exception" page
    And The 'Exception' page notifies that the link is not available

  Scenario: Approval email text validation
    Given User has received the 'Approval' email 
    When User opened the 'Approval' email 
    Then The content 1st line message is 'Hello, FirstName LastName.'
    And The content 2nd line message is 'You are now a Vijilan Partner and the next step is to activate your account on our Partner Portal!'
    And The content 3rd line message is 'You can log in by clicking this link or copying and pasting it into your browser:'
    And The content 4th line message is 'Password creation' link
    And The content 5th line message is 'This link can only be used once to log in and will take you to a page where you can set your password.'
    And The content 6th line message is 'Username: testing.password@gmail.com'
    And The content 7th line message is 'Password: *Your password is set when you first log in'
    And The content 8th line message is 'Vijilan Service Delivery Team (954) 334-9988 X2'
    And The content 9th line message is 'CONFIDENTIALITY NOTICE -- This email is intended only for the person(s) named in the message header. Unless otherwise stated. Contains confidential information. Disclosure authorized and/or exempt under law. You have received this message in error. Please inform the sender or the error or delete the message.'