Feature:  Policy versus LogScale Alert synchronization audit

Background: PRe-requisites to test Job
    Given Stack is connected with 'LogScale'
    And Account with ative 'Subscription'
    And Account with created 'Detections'
    And Account with valid 'Policy'

    Scenario: Vijilan Detection from Policy exists on LogScale
        Given There are 'detections' created on 'Policy'
        And 'detections' from 'Policy' are created on 'LogScale'
        When Audit job is run 
        Then 'Success' log message is produced 
        And The 'Policy' history is not updated
        And Detections are not updated in any system        

    Scenario: Vijilan Detection from Policy does not exists on LogScale
        Given There are 'detections' created on 'Policy'
        But 'detections' from 'Policy' does not exists on 'LogScale'
        When Audit job is run 
        Then Log message with the 'action details' is produced
        And A 'Logscale' alert is created 
        And The 'Policy' history is updated

    Scenario: Vijilan Detection from Policy not equivalent on LogScale
        Given There are 'detections' created on 'Policy'
        And 'detections' from 'Policy' are created on 'LogScale'
        But The respective 'detections' from 'Policy' does not match on 'LogScale'
        When Audit job is run 
        Then Log message with the 'action details' is produced
        And A 'Logscale' alert is created 
        And The 'Policy' history is updated   

    Scenario: LogScale alert present but not equivalent to Vijilan Detection on Policy
        Given There are 'detections' created on 'LogScale'
        But 'detections' from 'LogScale' does not exists on 'Policy'
        When Audit job is run 
        Then Log message with the 'action details' is produced
        And A 'Logscale' alert is removed 
        And The 'Policy' history is updated     

    Scenario Outline: Connection error on Job Execution
        Given There are 'detections' created on 'Policy'
        And 'detections' from 'Policy' are created on 'LogScale'
        But There is an error with '<system>' connection
        When Audit job is run 
        Then 'Error' log message is produced on server
        And The 'Policy' history is not updated
        And The 'Logscale' alert is not created 
        And Detections are not updated in any system
        Examples: 
            | system   |
            | database |
            | portal   |
            | logscale |