Feature: Report Builder 

    Scenario: Configure Code Deploy
        Given User has configured 'Code Deploy' on AWS for 'Report Builder'
        Given User has configured 'Code Pipeline' on AWS for 'Report Builder'
        And User has set the deploy on same EC2 as 'Revamp'
        When The 'Code Pipeline' is run 
        Then The 'report-builder' folder is deployed on '/opt' path

    Scenario: Report Builder Route
        Given User in report builder repository on EC2 'SSH'
        And User input a valid JSON body for 'report/create' endpoint
        When User execute a POST method for  'report/create' endpoint
        Then The '200(success)' response is returned
        And The 'report' was successfully created on database 

    Scenario: Report builder connection error with DB
        Given User in report builder repository on EC2 'SSH'
        And User input a valid JSON body for 'report/create' endpoint
        But there is a connection 'error' with database
        When User execute a POST method for  'report/create' endpoint
        Then The '500(Internal Server Error)' response is returned

    Scenario: Report builder command list on artisan
        Given User in report builder repository on EC2 'SSH'
        When User executes the 'sudo php artisan' command
        Then All available 'artisan' commands are listed
    

