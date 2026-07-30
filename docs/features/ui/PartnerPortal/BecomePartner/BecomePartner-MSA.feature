Feature: Become a Partner - MSA Agreement
  As a 'Partner'
  I want to accept the MSA Agreement 
  So that I can access Partner Portal

Background: 
  Given User has successfully created a 'new account'
  And User has setup a new 'Password'
  And User has never logged in before

## MSA Agreement
  Scenario: MSA agreement pop up
    Given User inserts a valid 'Username'
    And User inserts the respective 'Password'
    When User log in by first time on 'Partner Portal'
    Then The 'MSA agreement' page must be displayed to user

  Scenario: MSA agreement pop up acceptance
    Given User log in by first time on 'Partner Portal'
    When Clicks on Agreement 'Checkbox'
    And Clicks on 'Save'
    Then User must be redirect to "Sales" Page (https://partner.vijilan.com/sales/subscription/create)

  Scenario: Not checking MSA agreement
    Given User log in by first time on 'Partner Portal'
    When Clicks on 'Save'
    Then User must remain on 'MSA agreement' page
    And An error message to accept the 'MSA agreement' Checkbox should be displayed

# MSA Agreement for already signed partners
  Scenario: Not signed MSA Agreement
    Given Partner is on 'Active' status
    And Partner has 'Master' role 
    But Partner has not signed the 'MSA Agreement'
    When 'MSA' signature hack Job is run 
    Then The partner has received the 'Dear client, your Master Service Agreement (MSA) is pending. Please sign it to complete your account setup. Click here to sign' message

  Scenario Outline: Not signed MSA Agreement, but partner not Master role
    Given Partner is on 'Active' status
    And Partner has '<user_roles>' role 
    But Partner has not signed the 'MSA Agreement'
    When 'MSA' signature hack Job is run 
    Then The 'MSA' notification message must not be displayed to user
    Examples:
      | user_roles  |
      | Operations  |
      | Sales       |
      | Billing     |
      | Contact     |

  Scenario: Not signed MSA Agreement, click on page
    Given Partner has not signed the 'MSA Agreement'
    And Partner has received the MSA Agreement Notification
    When 'MSA' clicks on 'click here to sign' button 
    Then Partner is redirected to MSA Agreement page  