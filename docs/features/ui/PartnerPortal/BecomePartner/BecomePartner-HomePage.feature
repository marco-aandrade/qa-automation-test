Feature: Become a Partner - Home Page
  As a 'Partner' on Trial
  I want to login on 'Partner Portal' 
  So that I can access the available modules

Background: 
  Given I have successfully created a 'new account'
  And I have setup a new 'Password'
  And My 'account' is on 'Trial' status

  Scenario: Home Page placeholders
    Given User is on 'Login' page
    And User insert valid 'Username'
    And User insert respective 'Password'
    And User insert the correct 'Captcha'
    When User clicks on 'Login' button 
    Then User is redirected to 'Home' page
    And 'Schedule a Demo' box have a 'Arrow' icon
    And 'Schedule a Demo' box have the text 'Our team will help you with a walkthrough the Partner Portal'
    And 'Start Monitoring your Clients' box have a 'Arrow' icon
    And 'Start Monitoring your Clients' box have the text '30-day opt-out period to begin using Partner POrtal to monitor your clients with no commitment'
    And 'Connect your PSA' box have a 'Locker' icon instead of 'Arrow'
    And 'Connect your PSA' box have a text 'Available only for Paid Subscription'

  Scenario: Home page options redirection on PSA
    Given User is on 'Home' page
    When User clicks on 'Connect your PSA' button
    Then User is redirected to 'Trial limitation' page
    
  Scenario: Home page options redirection on Schedule Demo
    Given User is on 'Home' page
    When User clicks on 'Schedule a Demo' button
    Then User is redirected to 'Schedule a Demo' page

  Scenario: Home page options redirection on Start Monitoring your Clients
    Given User is on 'Home' page
    When User clicks on 'Start Monitoring your Clients' button
    Then User is redirected to 'Sales' page