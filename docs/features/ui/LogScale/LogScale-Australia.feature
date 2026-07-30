Feature: LogScale Australia Server Support
  As a support team member
  I want to ensure that partner workspaces can be associated with the correct LogScale server based on their region
  So that we can provide reliable log management services to our customers in both the US and Australia

Background:
    Given the system has two LogScale servers configured
    And the "us" server is the default LogScale server
    And the "au" server is the Australian LogScale server

  # Success Scenarios
  Scenario: Subscribing to a product creates the repository on both servers with the same name
    Given the company "ACME Corp" has no active product subscription
    When a product subscription is created for "ACME Corp"
    Then a LogScale repository named "acme-corp" should be created on the US server
    And a LogScale repository named "acme-corp" should be created on the AU server
    And both repositories should share the exact same name "acme-corp"
    And no CompanySiem record should exist for "ACME Corp" yet
    And no Cribl workgroup provisioning should be triggered at this stage

  Scenario: Repository creation status is tracked per server after subscription
    Given a product subscription has just been created for "ACME Corp"
    When the subscription wizard queries the repository status
    Then the US server repository status for "ACME Corp" should be "created"
    And the AU server repository status for "ACME Corp" should be "created"
    And the chosen server status should be "pending_selection"

  Scenario: Repository removal after Onboarding by support team
    Given a product subscription has just been created for "ACME Corp"
    And the there are repositories for "ACME Corp" on both the US and AU servers
    And the support team has selected "<server_region>" as the active server for "ACME Corp"
    When the support team confirms the server selection
    Then the "<other_region>" server repository for "ACME Corp" should be removed
    Example: server removal
        | server_region | other_region |
        | us            | au           |
        | au            | us           |

# Error Scenarios
  Scenario: US server is unavailable during repository creation on subscription
    Given the US LogScale server is returning a 503 error
    When a product subscription is created for "ACME Corp"
    Then the system should attempt to create the repository on the US server up to 3 times
    And after exhausting retries, the US repository creation should be marked as "failed"
    And the AU repository should still be created successfully
    And a system alert should be logged: "Failed to create LogScale repository on US server for ACME Corp"
    And the support team should be notified that manual intervention is needed on the US server
    And the subscription itself should not be rolled back
    
  Scenario: AU server is unavailable during repository creation on subscription
    Given the AU LogScale server is returning a connection timeout
    When a product subscription is created for "ACME Corp"
    Then the US repository "acme-corp" should be created successfully
    And the AU repository creation should fail after retries
    And the AU repository creation should be marked as "failed"
    And a warning should be logged with the AU server error details
    And the onboarding wizard should reflect that the AU repository is in an error state

  Scenario: Both servers are unavailable during repository creation
    Given both the US and AU LogScale servers are unreachable
    When a product subscription is created for "ACME Corp"
    Then both repository creation attempts should fail after retries
    And the subscription should still be persisted in the database
    And both repository statuses should be marked as "failed"
    And a critical alert should be raised for the operations team
    And the onboarding wizard should not allow server selection until at least one repository is healthy

  Scenario Outline: Deletion of unchosen server repository fails during onboarding
    Given "ACME Corp" has repositories on both servers
    And the support team has selected "<server_region>" as the active server
    And the "<other_region>" server is returning a 500 error when deleting the repository
    When the support team confirms the server selection
    Then the CompanySiem record should still be created pointing to the "<server_region>" server
    And the ingest token and parser records should be created for the "<server_region>" server
    And the "<other_region>" repository deletion failure should be logged as a warning
    And the system should schedule a background retry to delete the "<other_region>" repository
    And the wizard should display a warning for the "<other_region>": "repository deletion failed — a retry has been scheduled"
    Example: Deletion failure
        | server_region | other_region |
        | us            | au           |
        | au            | us           |