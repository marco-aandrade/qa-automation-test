Feature: Integrators - Setup - Halo
  As a Partner(User)
  I want to setup my Halo Integrator
  So I can sync my tickets with Vijilan

Background:
    Given I am logged in Revamp Portal
    And I am in Halo Integrators page

    @GetStarted
  Scenario: [Get Started] Helpful guide link
    Given I am at 'Halo Integrator' page in "Get Started" section
    When I click on "helpful guide" hyperlink
    Then I am redirected to "Halo" tutorial page

    @GetStarted
  Scenario: [Get Started] Proceed to next step
    Given I am at 'Halo Integrator' page in "Get Started" section
    When I click on "Next" button
    Then I am redirected to "Credentials" step section

    @Credentials @HappyFlow
  Scenario: [Credentials] Insert a valid API credentials data and proceed to next step
    Given I am at 'Halo Integrator' page in "Credentials" section
    And I input valid data in all required fields
    When I click on "Next" button
    Then I am redirected to "Review" step section

    @Credentials @UnHappyFlow
  Scenario Outline: [Credentials] Not valid API credentials for setup
    Given I am at 'Halo Integrator' page in "Credentials" section
    And I input valid data in all required fields
    But I leave "<required_field>" blank
    When I click on "Next" button
    Then An "Error Message" regarding the incorrect "<required_field>" is prompted
    Examples:  
      | required_field   |
      | halo_url         |
      | user_api_key     |

    @Credentials
  Scenario: [Credentials] Test API Connnection
    Given I am at 'Halo Integrator' page in "Credentials" section
    And I input valid data in all "Credentials" required fields
    When I click on "Test Connection" button
    Then The "Done! Credential has been validated successfully!" success message is shown to user

    @Credentials
  Scenario: [Credentials] Testing API Connnection with error
    Given I am at 'Halo Integrator' page in "Credentials" section
    And I input valid data in all "Credentials" required fields
    But I input a not valid value for "<required_field>"
      | required_field   |
      | halo_url         |
      | user_api_key     |
    When I click on "Test Connection" button
    Then The "Invalid Credentials" error message is shown to user       

    @Configure @HappyFlow
  Scenario: [Configure] Select the service status for each case and proceed to next step
    Given I am at 'Halo Integrator' page in "Configure" section
    And I select an item on all the required fields
    When I click on "Next" button
    Then I am redirected to "Review" step page
    And All input information must be listed

    @Configure @UnHappyFlow
  Scenario: [Configure] Not selecting a required service status
    Given I am at 'Halo Integrator' page in "Configure" section
    And I select an item for all "Configure" required fields
    But I leave "<required_field>" blank
      | required_field       |
      | created_at_client    |
      | escalated_to_client  |
      | escalated_to_vijilan |
      | closed_in_client     |
      | closed_in_vijilan    |
      | requester            |
    When I click on "Next" button
    Then An "Error Message" regarding the missing "<required_field>" is prompted

    @Review
  Scenario: [Review] Finish up the credentials setup
    Given I am at 'Halo Integrator' page in "Review" section
    When I click on "Next" button
    Then I am redirected to "Get Started" section
    And All input information must be listed

  Scenario: Returning to previous page 
    Given I am at 'Halo Integrator' page in "<page>" section
      | page        |
      | Get Started |
      | Configure   | 
      | Credentials |
      | Review      |
    When I click on "Back" button
    Then I am redirected to "<page>" previous step

  Scenario: Canceling operation
    Given I am at 'Halo Integrator' page in "<page>" section
      | page        |
      | Get Started |
      | Configure   | 
      | Credentials |
      | Review      |
    When I click on "X (cancel)" button
    Then I am redirected to "Integrator" home page



   