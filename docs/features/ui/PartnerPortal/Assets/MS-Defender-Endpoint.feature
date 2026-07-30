Feature: Microsoft Defender for Endpoint - Discovery

Background: PRe-requisites for Microsoft Defender
    Given User has valid 'credentials' for Microsoft Defender connector
    
    Scenario: Discovery to identify MS Defender for Endpoint
        Given Integration with 'Microsoft Defender for Endpoint' API is working
        And 'Credentials' for 'Microsoft Defender' is valid
        When Discovery method is run 
        Then The new 'assets' is registered with 'discovered' status
        And The new 'assets' has the 'Microsoft Defender for Endpoint' agent on name

    Scenario: [Revamp] SQS Queue processing
        Given Integration with 'Microsoft Defender for Endpoint' API is working 
        And The Discovery 'job' has sent 'assets' to 'SQS queue'
        And 'Revamp' connection with 'Redis' is running
        When  'Revamp' tries to process the 'SQS queue'
        Then 'SQS queue' is successfully consumed
        And  'Success' log message is produced on server
        And the new 'Assets' are registered on 'mysql' with respective 'type'

    Scenario: Error on API integration
        Given Integration with 'Microsoft Defender for Endpoint' API is not working 
        When Discovery method is run 
        Then 'Error' log message is produced on server

    Scenario Outline: Expired or Removed Credentials on Discovery execution
        Given Integration with 'Microsoft Defender for Endpoint' API is working
        But 'Credentials' for 'Microsoft Defender' have the '<cred_status>' status
        When Discovery method is run 
        Then 'Error' log message is produced on server with the 'credentials'    
        Examples:
            | cred_status   |
            | expired       |
            | Removed       |

    Scenario: [Revamp] Error on SQS Queue processing
        Given Integration with 'Microsoft Defender for Endpoint' API is working 
        And The Discovery 'job' has sent 'assets' to 'SQS queue'
        But 'Revamp' connection with 'Redis' is down
        When  'Revamp' tries to process the 'SQS queue'
        Then 'SQS queue' is not consumed
        And  'Error' log message is produced on server    

    Scenario: [Revamp] Record on SQS Queue not valid
        Given Integration with 'Microsoft Defender for Endpoint' API is working 
        And The Discovery 'job' has sent 'assets' to 'SQS queue'
        But The record on 'SQS Queue' has not a valid format
        When  'Revamp' tries to process the 'SQS queue'
        Then 'SQS queue' is not consumed
        And  'Error' log message is produced on server                      

@credentials @Azureconnector
    Scenario: [Azure] Expired Credentials status change
        Given User has valid 'Credentials' to the 'Azure (Unified)'
        And The 'Credential' is linked to 'Microsoft Defender'
        And The 'Credential' is linked to 'Microsoft Office365'
        But The 'Credentials' is expired
        When One of 'Connectors' is executed
        Then An 'error' log message is generated
        And All connnectors that shares the 'Credentials' has status changed to 'offline'                 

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


