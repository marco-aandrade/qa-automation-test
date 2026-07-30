Feature: POlicy Creation - Backend

Background: Policy Setup
    Given the system has two LogScale servers configured
    And the "us" server is available at "{LOGSCALE_URL}"   
    And the "au" server is available at "{LOGSCALE_AU_URL}"
    And the environment variables LOGSCALE_AU_URL and LOGSCALE_AU_TOKEN are defined
    And There are partners with active subscriptions linked to both "us" and "au" LogScale servers

    Scenario Outline: Create policy and sync to LogScale successfully
        Given a valid policy payload
        When the policy is created in Aurora
        Then the system should send the policy to LogScale "<server_region>" server
        And LogScale should return success response
        And the policy should be marked as "synced"
        Examples: 
            | server_region |
            | au            |
            | us            |

    Scenario Outline: Policy is applied to the correct LogScale server
        Given a policy configured for "<server_region>" server
        When the policy is synced
        Then the Detections must be sent to the "<server_region>" LogScale server
        Examples: 
            | server_region |
            | au            |
            | us            |

    Scenario Outline: LogScale is unavailable during policy sync
        Given LogScale "<server_region>" server is down
        When the system tries to sync a policy
        Then the request should timeout or fail
        And the system should retry or log the failure
        And the policy should not be marked as synced  
        Examples: 
            | server_region |
            | au            |
            | us            |  

    Scenario: Resync policy to LogScale
       Given an existing policy not synced
       When the resync command is executed
       Then the policy should be resent to LogScale
       And its status should be updated  

    Scenario: Detection is triggered by policy
      Given a policy exists in LogScale
      And a matching log event occurs
      When the system processes the event
      Then a detection should be created
      And it should be linked to the correct policy

    Scenario: Search detection by issue ID
        Given detections exist for an issue
        When the user searches by issue_id
        Then the system should return matching detections
        And respect pagination and sorting

    Scenario: Policy changed but not reflected in detections
        Given a policy was updated
        And not yet synced to LogScale
        When detections are generated
        Then they should reflect the old configuration
        And system should indicate sync mismatch  