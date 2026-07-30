@ui @login
Feature: Vijilan ID - SSO Login
  As a Partner(User)
  I want to use my IDP login and password
  So I can access the Partner Portal

  @success @login
  Scenario Outline: Redirect from Portals to Vijilan ID page
    Given I am at the "<portal>" Login page
    When I click on Login with SSO button
    Then I should be redirected to the Vijilan SSO login page
    Examples:
      | portal |
      | legacy |
      | revamp |

  @success @login
  Scenario Outline: Redirect from Vijilan ID to SSO page
    Given I am at the Vijilan SSO Login page
    And I input the email "a1.facilities@vijilantest.com"
    When I click on sso sign in button
    Then The IDP login page associated to the email must open   

  @success @login
  Scenario Outline: Success in IDP SSO Login
    Given I am at the IDP SSO Login page
    When I successfully login at the SSO system
    Then I am redirected to the "Partner Portal" home page

  @failure @login
  Scenario Outline: Incorrect data type input in Vijilan ID login
    Given I am at the Vijilan ID page
    And I input the email "<email_type>"
    When I click on sso sign in button
    Then An SSO login error message is displayed to user
    Examples:
      | email_type |
      | integer    |
      | no_domain  |
      | date       |  

  @failure @login
  Scenario Outline: User does not have associated IDP to SSO
    Given I am at the Vijilan SSO Login page
    And I input the email "a1.facilities@vijilantest.com"
    But The user email does not have a IDP associated
    When I click on sso sign in button
    Then An SSO login error message is displayed to user

  @failure @login
  Scenario Outline: User is not registered in Vijilan
    Given I am at the Vijilan SSO Login page
    But The user email does not have account in Vijilan
    When I click on sso sign in button
    Then An SSO login error message is displayed to user   

  @failure @login
  Scenario Outline: User partner account is on Trial
    Given I am at the Vijilan SSO Login page
    But The user email "account" has the "<partner_status>"
      | new   |
      | trial |
    When I click on sso sign in button
    Then An SSO login error message is displayed to user         

  @failure @login
  Scenario Outline: Uncessfull Login with empty fields
    Given I am at the Login page
    And I input the email ""
    And I input the password ""
    And I click in "Sign in"
    Then I should see the error message "Username or email address field is required."