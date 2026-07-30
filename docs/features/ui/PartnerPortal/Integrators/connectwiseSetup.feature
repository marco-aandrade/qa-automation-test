Feature: Integrators - Setup - ConnectWise
  As a Partner(User)
  I want to setup my ConnectWise Integrator
  So I can sync my tickets with Vijilan

Background:
    Given User is logged on Portal 
    And User is on ConnectWise Integrators page

    @GetStarted
  Scenario: [Get Started] Helpful guide link
    Given User at "Get Started" page 
    When User click on "helpful guide" hyperlink
    Then User is redirected to "ConnectWise" tutorial page

    @GetStarted
  Scenario: [Get Started] Proceed to next step
    Given User at "Get Started" page 
    When User click on "Next" button
    Then User is redirected to "Credentials" step page

    @Credentials @HappyFlow
  Scenario: [Credentials] Insert a valid API credentials data and proceed to next step
    Given User at "Credentials" page
    And User has input valid data all the required fields
    When User click on "Next" button
    Then User is redirected to "Review" step page

    @Credentials @UnHappyFlow
  Scenario: [Credentials] Not valid API credentials for setup
    Given User at "Credentials" page
    And User has input valid data all the required fields
    But Did not input for "<required_field>"
      | required_field    |
      | site              |
      | site_url          |
      | client_company_id |
      | publicKey         |
      | privateKey        |
    When User click on "Next" button
    Then An "Error Message" regarding the incorrect "<required_field>" is prompted

    @Credentials
  Scenario: [Credentials] Test API Connnection
    Given User at "Credentials" page
    And User has selected an item on all the required fields
    When User click on "Test Connection" button
    Then The "Done! Credential has been validated successfully!" success message is shown to user  

    @Credentials
  Scenario: [Credentials] Testing API Connnection with error
    Given User at "Credentials" page
    And User has input valid data all the required fields
    But User has input not valid input "<required_field>"
      | required_field    |
      | site              |
      | site_url          |
      | client_company_id |
      | publicKey         |
      | privateKey        |
    When User click on "Test Connection" button
    Then The "Invalid Credentials" error message is shown to user          

    @Configure @HappyFlow
  Scenario: [Configure] Select the service status for each case and proceed to next step
    Given User at "Configure" page
    And User has selected an item on all the required fields
    When User click on "Next" button
    Then User is redirected to "Review" step page
    And All input information must be listed

    @Configure @UnHappyFlow
  Scenario: [Configure] Not selecting a required service status
    Given User at "Configure" page
    And User has selected an item on all the required fields
    But Did not select for "<required_field>"
      | required_field       |
      | security_board       |
      | created_at_client    |
      | escalated_to_client  |
      | escalated_to_vijilan |
      | closed_in_client     |
      | closed_in_vijilan    |
      | default_note_type    |
    When User click on "Next" button
    Then An "Error Message" regarding the missing "<required_field>" is prompted

    @Review
  Scenario: [Review] Finish up the credentials setup
    Given User at "Review" page 
    When User click on "Next" button
    Then User is redirected to "Get Started" home page
    And All input information must be listed

  Scenario: Returning to previous page 
    Given User at "<page>" page 
      | page        |
      | Get Started |
      | Configure   | 
      | Credentials |
      | Review      |
    When User click on "Back" button
    Then User is redirected to "<page>" previous step

  Scenario: Canceling operation
    Given User at "<page>" page 
      | page        |
      | Get Started |
      | Configure   | 
      | Credentials |
      | Review      |
    When User click on "X (cancel)" button
    Then User is redirected to "Integrator" home page



   