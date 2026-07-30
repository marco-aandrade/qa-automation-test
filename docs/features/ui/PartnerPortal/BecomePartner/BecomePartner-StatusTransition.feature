Feature: Trial Partner - Status transitioning and Subscription Status
  As a 'User'
  I want to go through 'Trial' process on 'Partner Portal' 
  So that I can have full access of 'Partner Portal' modules

  Scenario: Partner Initial status
    Given User has successfully created a 'new account'
    When User has received the 'Validation Email' email
    Then The 'partner_stage' status should be 'new'

  Scenario: Partner Initial status after validation email
    Given User has successfully created a 'new account'
    And User has received the 'Validation Email' email
    When User clicks on 'Validate Email' button
    Then A message 'E-mail successfully validated' should be displayed
    And The 'partner_stage' status should be 'Pending'    

  Scenario: Not Qualified Partner status after denial by Sales
    Given User has validated the 'Email'
    When Sales has sent the 'DENIAL' email
    Then User receives the 'DENIAL' email
    And The 'partner_stage' status should be 'Not Qualified'

  Scenario: Partner status after Sales approval
    Given User has validated the 'Email'
    When Sales has sent the 'Approval' email
    Then User receives the 'Password Setup' email
    And The 'partner_stage' status should be 'Trial'

  Scenario: Partner Status after creating password via email link
    Given User has validated the 'Email'
    And User has received the 'Password Setup' email
    When User created a new 'Password' via email link
    Then User is redirected to "Successfull" password creation page
    And 'partner_stage' status should be 'Trial'

  Scenario: Partner on Trial attemp to make a subscription
    Given User has setup the 'Partner Trial' account
    When User tries to make a new 'Subscription'
    Then The new 'Subscription' was successfully created
    And 'partner_stage' status should be 'Trial'

  Scenario: Partner on Trial attemp to make more than ONE Subscription
    Given User has setup the 'Partner Trial' account
    And 'Partner' account already have a 'Subscription'
    When User tries to make a new 'Subscription'
    Then The new 'Subscription' must not be created
    And 'partner_stage' status should be 'Trial'    

  Scenario: Subscription on Partner Trial on maximun QA
    Given User has setup the 'Partner Trial' account
    And 'Partner' account already has a 'Subscription'
    When A 'Subscription' tries to move from 'QA' to '<status>'
      | onboarding | 
      | ongoing    | 
    Then An 'error' message should be displayed regarding Partner 'Trial' status
    And 'Subscription' stayed on 'QA' status 
    And 'Partner' stayed on 'Trial' status 

  Scenario: Partner status after adding payment method created
    Given User has setup the 'Partner Trial' account
    When User registers a new 'Payment' method
    Then 'partner_stage' status should be 'Active'

  Scenario: Partner Status after partner canceling the account
    Given User has setup the 'Partner Trial' account
    When User 'Cancel' the partnership 
    Then User should not be able to login again
    And 'partner_stage' status should be 'Canceled'

  Scenario: Denied partner trying to sign up again (status change)
    Given User has an account with 'Not Qualified' status
    When User tries to 'Sign up' again 
    Then User is redirected to "Email already exists" page
    And 'partner_stage' status remain as 'Not Qualified'
  
  Scenario: Denial email trying to sign in again (status change)
    Given User has an account with 'Not Qualified' status
    When User tries to 'Log in' with its account credentials
    Then User should not be able to login again
    And 'partner_stage' status remain as 'Not Qualified'

  Scenario: Canceled Partner trying to sign in again (status change)
    Given User has an account with 'Canceled' status
    When User tries to 'Sign up' again 
    Then User is redirected to "Email already exists" page
    And 'partner_stage' status remain as 'Not Qualified'

  Scenario:  Canceled Partner trying to login in again (status change)
    Given User has an account with 'Canceled' status
    When User tries to 'Log in' with its account credentials
    Then User should not be able to login again
    And 'partner_stage' status remain as 'Not Qualified'

  Scenario: Partner Status after trial period ending
    Given User has an account with 'Trial' status
    When 'Trial' period has 'expired'
    Then 'partner_stage' status should change to 'Canceled'
