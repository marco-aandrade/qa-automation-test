Feature: Aurora - Jobs execution

Background: Pre-requisites for Aurora testing
    Given User has access to 'Aurora' database 
    
    Scenario: Jobs execution with success
        Given Database has data to process
        When The following '<aurora_job>' is executed
        Then The 'success' data must be logged on 'server'

    Scenario: Jobs execution with error 
        Given Database has data to process
        But There is an error with Aurora connection
        When The following '<aurora_job>' is executed with error
        Then The 'error' data must be logged on 'server'    

    Scenario: Data volume logging performance
        Given User has 'high volume' detections on database 
        When Aurora job is executed  
        Then The data must be logged on 'server'
        And Queries must be returned in less than '10 seconds'

    Scenario: Data volume logging performance more than expected
        Given User has 'high volume' detections on database
        And Aurora job is executed
        When Executed Query is taking longer than '10 seconds'
        Then The system must warn the user that it's taking longer       

    Scenario: Partner with high volume data
        Given User has 'high volume' detections on database 
        And User is logged in as 'Partner' view
        When User goes to 'Analytics' page 
        Then All graphics must load accordingly

    Scenario: Jobs execution with success
        Given Database has data to process
        When The following '<aurora_job>' is executed
        Then The 'success' data must be logged on 'server'
    