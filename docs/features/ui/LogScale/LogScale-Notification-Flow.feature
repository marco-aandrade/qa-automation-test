Feature: LogScale Notification Engine - Flow

Background: Pre-requisites for LogScale Notification Engine feature
    Given My account has an active 'Subscription'
    And My account has a Logscale 'Repository'

    Scenario: [Happy Flow] LogScale alert Job Execution flow
        Given An 'Detection' is triggered on 'LogScale' 
        And The 'HumioSQSAlertJob' is processed
        And The 'Policy Check' is successful
        And The 'Event Retrieval' processing is successful
        When The 'Job' execution is completed
        Then The Job 'status' is logged and changed to 'done'
        And An 'Alert' ticket is created on 'Partner Portal'

    Scenario: [UnHappy Flow] Notification when Job is failed to be executed
        Given An 'Detection' is triggered on 'LogScale' 
        But The 'Job' details could not be fetch from database
        When The 'HumioSQSAlertJob' is processed
        Then An 'Exception' event is generated on 'observability' repository
        And The Job 'status' is logged and changed to 'failed'
        And The Job is sent to queue for re-processing

    Scenario: Job execution before checking policy
        Given An 'Detection' is triggered on 'LogScale' 
        When The 'HumioSQSAlertJob' is processed
        Then The Job 'status' is changed to 'processing'

    Scenario: API connection failure on Job Execution
        Given An 'Detection' is triggered on 'LogScale' 
        But There is an 'API connection failure' with 'LogScale'
        When The 'HumioSQSAlertJob' is processed    
        Then An 'Exception' event is generated on 'observability' repository    
        And The Job 'status' is logged and changed to 'failed'
        And The Job is sent to queue for re-processing

    Scenario: Notification when more than one Job is concurrently processed
        Given An 'Detection' is triggered on 'LogScale' 
        But There is another 'Job' being processed in same 'LogScale' repository
        When The 'HumioSQSAlertJob' is processed
        Then An 'Alert' event is generated on 'observability' repository 
        And The job 'status' is changed to 'waiting'

    Scenario: [Happy Flow] Policy validation flow
        Given An 'Detection' is triggered on 'LogScale' 
        And The 'HumioSQSAlertJob' is processed
        When The 'Policy Check' is successful
        Then The Job 'status' is changed to 'processing'

    Scenario: Notification for Policy validation failure
        Given An 'Detection' is triggered on 'LogScale' 
        And The 'HumioSQSAlertJob' is processed
        But The 'Policy' does not complies with the 'Detection' criteria
        When The 'Policy Check' is successful
        Then An 'Exception' event is generated on 'observability' repository
        And The Job 'status' is logged and changed to 'failed'

    Scenario: [Happy Flow] Event Retrieval flow
        Given An 'Detection' is triggered on 'LogScale' 
        And The 'HumioSQSAlertJob' is processed
        And The 'Policy Check' is successful
        When The 'Event Retrieval' is processed
        Then The 'Event' is successfully retrieved from 'LogScale'
        And The 'Event' is produced on 'LogScale' repository
        And The Job 'status' is logged and changed to 'done'

    Scenario: Notification for Event duplication process
        Given An 'Detection' is triggered on 'LogScale' 
        And The 'HumioSQSAlertJob' is processed
        And The 'Policy Check' is successful
        When The 'Event Retrieval' is processed
        But There are duplicated 'Events'
        Then An 'Exception' event is generated on 'observability' repository regarding the duplicated 'Event'
        And Only one 'Event' is produced on 'LogScale' repository
        And The Job 'status' is logged and changed to 'done'
        And An 'Alert' ticket is created on 'Partner Portal'
