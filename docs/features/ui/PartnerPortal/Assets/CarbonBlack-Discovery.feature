Feature: Carbon Black - Discovery

Background: PRe-requisites for Carbon Black
    Given User has valid 'credentials' for Carbon Black connector
    
    Scenario: Discovery to identify Carbon Black
        Given Integration with 'Carbon Black' API is working
        And 'Credentials' for 'Carbon Black' is valid
        When Discovery method is run 
        Then The new 'assets' is registered with 'discovered' status
        And The new 'assets' has the 'Carbon Black' agent on name

    Scenario: [Revamp] SQS Queue processing
        Given Integration with 'Carbon Black' API is working 
        And The Discovery 'job' has sent 'assets' to 'SQS queue'
        And 'Revamp' connection with 'Redis' is running
        When  'Revamp' tries to process the 'SQS queue'
        Then 'SQS queue' is successfully consumed
        And  'Success' log message is produced on server
        And the new 'Assets' are registered on 'mysql' with respective 'type'

    Scenario: Error on API integration
        Given Integration with 'Carbon Black' API is not working 
        When Discovery method is run 
        Then 'Error' log message is produced on server

    Scenario Outline: Expired or Removed Credentials on Discovery execution
        Given Integration with 'Carbon Black' API is working
        But 'Credentials' for 'Carbon Black' have the '<cred_status>' status
        When Discovery method is run 
        Then 'Error' log message is produced on server with the 'credentials'    
        Examples:
            | cred_status   |
            | expired       |
            | Removed       |

    Scenario: [Revamp] Error on SQS Queue processing
        Given Integration with 'Carbon Black' API is working 
        And The Discovery 'job' has sent 'assets' to 'SQS queue'
        But 'Revamp' connection with 'Redis' is down
        When  'Revamp' tries to process the 'SQS queue'
        Then 'SQS queue' is not consumed
        And  'Error' log message is produced on server    

    Scenario: [Revamp] Record on SQS Queue not valid
        Given Integration with 'Carbon Black' API is working 
        And The Discovery 'job' has sent 'assets' to 'SQS queue'
        But The record on 'SQS Queue' has not a valid format
        When  'Revamp' tries to process the 'SQS queue'
        Then 'SQS queue' is not consumed
        And  'Error' log message is produced on server                               

#### Discovery manual testing flow 
#
## Clear discovered assets from specific Subscriber 
# DELETE FROM pp_asset_asset_item where asset_id IN (SELECT asset_id from pp_asset where pp_asset.asset_id >30049);
# DELETE FROM pp_asset_detail where asset_id IN (SELECT asset_id from pp_asset where pp_asset.asset_id >30049);
# DELETE FROM pp_asset_history where asset_id IN (SELECT asset_id from pp_asset where pp_asset.asset_id >30049);
# DELETE FROM pp_asset where asset_id >= 30049;
## GET queries
# SELECT * FROM pp_asset where asset_origin='microsoft_defender'LIMIT 100
# SELECT * FROM pp_asset where asset_origin='microsoft_defender' and asset_status on ('activated','discovered') LIMIT 100
# SELECT asset_info_source,asset_status, asset_origin, tenant_id, created_at FROM pp_asset where asset_origin='microsoft_defender' order by asset_info_source asc LIMIT 100
#
## /opt/backend 
##Run on Artisan
# sudo php artisan discovery:azure-application
##Run Queue processing on SSH
# sudo php artisan queue:work fifo-sqs --queue=stage-discovery-ingest.fifo
#
## vijilan_jobs will process the queue 
#SQS_PREFIX=https://sqs.us-east-1.amazonaws.com/069102279345
#


