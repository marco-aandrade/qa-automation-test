Feature: Cloud Connectors Generic Scenarios
# Integration through Flow
# Log Ingestion
# Credentials validation on API
# Credentials validation on Connector execution (enterpriser)
# Timely execution for log ingestion (see logs on each execution)

Background: Common scenario setup to execute the test case flows
    Given A valid account to log in on Partner Portal
    And User has a 'MSP' partner account
    And User has a 'Enterprise' partner account
    And User has all 'Cloud Connector' products associated into the accounts
    And User has 'Companies/Subscriptions' on account
    And The 'cloud connector' project must be deployed
    And The 'revamp api' project must be deployed
        
@HappyFlow @cloudconnector
    Scenario Outline: [HappyFlow] Connector Integration - Scheduler to Dispatch
        Given User has input valid 'credentials' for the '<cloud-connector>'
        When The system scheduler executes the '<cloud-connector>' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'cloud-connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced on 'Observability' repository
        And The 'Heartbeat' log is produced on 'General' repository
        Examples:
            | cloud-connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |   
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 | 
            | Microsoft EntraID   |
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |

@HappyFlow @cloudconnector
    Scenario Outline: [HappyFlow] Connector Integration - Job Processing
        Given The '<cloud-connector>' job was dispatched to 'queue'
        When The system worker executes the '<cloud-connector>' job
        Then A log 'message' about the job 'queue' initiation process is displayed
        And A log 'message' for what was processed in the 'cloud-connector' is displayed
        And The 'Heartbeat' log is produced on 'Observability' repository
        And The 'Heartbeat' log is produced on 'General' repository     
        Examples:
            | cloud-connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |   
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 | 
            | Microsoft EntraID   |
            | Sophos EDR          |
            | Sharefile           |     
            | Carbon Black        |                    
            | NetDocuments        |

@HappyFlow @cloudconnector
    Scenario Outline: [HappyFlow] Connector Integration - Job Processing to Log Ingestion
        Given The '<cloud-connector>' job was dispatched to 'queue'
        When The system worker executes the '<cloud-connector>' job
        Then A log 'message' about the job 'queue' initiation process is displayed
        And A log 'message' for what was processed in the 'cloud-connector' is displayed
        And Device logs are ingested to 'LogScale'
        And The 'Heartbeat' log is produced on 'Observability' repository
        And The 'Heartbeat' log is produced on 'General' repository
        Examples:
            | cloud-connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |   
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 |
            | Microsoft EntraID   |      
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |                            

@HappyFlow @cloudconnector
    Scenario Outline: [HappyFlow] Connector execution - Worker process
        Given There are valid 'credentials' for '<cloud-connector>'
        And 'job' was sent to process 'queue'
        When The '<cloud-connector>' worker process the 'job'
        Then 'credentials' are successfully validated 
        And log message that 'job' was processed is displayed 
        And Device logs are ingested to 'LogScale'
        And Execution 'end timestamp' must be stored on 'last_job_date'
        And The 'Heartbeat' log is produced on 'Observability' repository
        And The 'Heartbeat' log is produced on 'General' repository
        Examples:
            | cloud-connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |   
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 |  
            | Microsoft EntraID   |
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |

@UnHappyFlow @cloudconnector
    Scenario Outline: Connector failed to retrieve credentials 
        Given User does not input valid 'credentials' for the '<cloud-connector>'
        When The system scheduler executes the '<cloud-connector>' command
        Then 'credentials' are failed to validate 
        And log message with from 'cloud-connector' on validation error is displayed
        And The 'job' was not sent to process queue
        And The 'Heartbeat' log is produced on 'Observability' repository
        And The 'Heartbeat' log is produced on 'General' repository
        Examples:
            | cloud-connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |   
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 |
            | Microsoft EntraID   |
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |         

@HappyFlow @cloudconnector
    Scenario Outline: Connector failed to validate credentials due to nullable fields
        Given The 'credentials' has the following '<field>' as 'null'
            | ingest_token | 
            | logscale_url |
            | orgname      |
            | connector_id |
            | filters      |
            | agentName    |
        When The system scheduler executes the '<cloud-connector>' command
        Then The 'credentials' are failed to validate 
        And log message with from 'cloud-connector' on validation error is displayed
        And The 'job' was not sent to process queue
        And The 'Heartbeat' log is produced on 'Observability' repository
        And The 'Heartbeat' log is produced on 'General' repository
        Examples:
            | cloud-connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |   
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 | 
            | Microsoft EntraID   |
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |

@HappyFlow @cloudconnector
    Scenario Outline: Connector failed to validate credentials due to not valid credential_id fields
        Given The 'credentials' has the following '<field>' as 'null'
            | credential_id    | 
            | credential_token |
        When The system scheduler executes the '<cloud-connector>' command
        Then The 'credentials' are failed to validate 
        And log message with from 'cloud-connector' on validation error is displayed
        And The 'job' was not sent to process queue
        And The 'Heartbeat' log is produced on 'Observability' repository
        And The 'Heartbeat' log is produced on 'General' repository
        Examples:
            | cloud-connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |   
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 |  
            | Microsoft EntraID   |    
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |        

@HappyFlow @cloudconnector
    Scenario Outline: Connector failed to validate credentials due to expired credentials
        Given The 'credentials' has the 'expiration_date' as 'past date'
        When The system scheduler executes the '<cloud-connector>' command
        Then The 'credentials' are failed to validate 
        And log message with from 'cloud-connector' on validation error is displayed
        And The 'job' was not sent to process queue
        And The 'token error heartbeat' log is produced on 'Observability' repository
        And The 'token error heartbeat' log is produced on 'General' repository
        Examples:
            | cloud-connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |   
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 |
            | Microsoft EntraID   |
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |

@cloudconnector
    Scenario Outline: Failed to process the queue
        Given The '<cloud-connector>' has sent the 'job' to process queue
        But The 'CloudConnectorJob' has integration issues
        When The 'CloudConnectorJob' process the queue 
        Then The 'Failed' execution must be produced by 'CloudConnectorJob' 
        Examples:
            | cloud-connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |   
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 |
            | Microsoft EntraID   |
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |

@cloudconnector
    Scenario Outline: Success on log ingestion 
        Given The '<cloud-connector>' has sent the 'job' to process queue
        And The 'credentials' are valid
        And The 'logscale_url' is valid
        When The 'CloudConnectorAdapter' storage the logs on 'Logscale' 
        Then The 'logs' are successfully stored on 'LogScale'
        And The 'success' log message is produced by the 'CloudConnectorAdapter'
        And The 'Heartbeat' log is produced on 'Observability' repository
        And The 'Heartbeat' log is produced on 'General' repository
        Examples:
            | cloud-connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |   
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 |  
            | Microsoft EntraID   |
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |    

@cloudconnector
    Scenario Outline: Failed on log ingestion 
        Given The '<cloud-connector>' has sent the 'job' to process queue
        And The 'credentials' are valid
        And The 'logscale_url' not valid
        When The 'CloudConnectorAdapter' storage the logs on 'Logscale' 
        Then The 'logs' are not stored on 'LogScale'
        And The 'error' log message is produced by the 'CloudConnectorAdapter'       
        Examples:
            | cloud-connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |  
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 |
            | Microsoft EntraID   |
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |

# Optimization
@cloudconnector @optimization
    Scenario Outline: Paralel API Consult by connector
        Given The '<cloud-connector>' has sent the 'job' to process queue
        And The 'credentials' are validated
        And The 'logscale_url' is valid
        When The 'CloudConnectorAdapter' connects with the '<cloud-connector>' APIs
        Then The response 'body' for each API is 'logged' on server
        And The response 'status' for each API is 'logged' on server
        And 'logs' are successfully stored on 'LogScale'
        And Connector 'status' changed to 'online'
        Examples:
            | cloud-connector     |
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |   
            | Mimecast            |  
            | Sentinel One        |      
            | Sophos EDR          |
            | Microsoft Defender  |            
            | Microsoft Office365 | 
            | Microsoft EntraID   |
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |            

    Scenario Outline: Paralel API Consult by connector with Error 
        Given The '<cloud-connector>' has sent the 'job' to process queue
        And The 'credentials' are validated
        And The 'logscale_url' is valid
        When The 'CloudConnectorAdapter' connects with the '<cloud-connector>' APIs
        But One of the APIs returns error
        Then The response 'body' for each API is 'logged' on server
        And The response 'status' for each API is 'logged' on server
        And 'logs' are successfully stored on 'LogScale'
        And Connector 'status' changed to 'error'
        Examples:
            | cloud-connector     |
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |   
            | Mimecast            |  
            | Sentinel One        |      
            | Sophos EDR          |
            | Microsoft Defender  |            
            | Microsoft Office365 |
            | Microsoft EntraID   |             
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |                   

# Slide Window
@connector @slide-window
    Scenario Outline: Last job Execution window for cloud connectors
        Given 'Credentials' for '<cloud-connector>' are valid
        And 'last_job_date' execution is valid
        And The 'job' is dispatched to 'queue'
        When The 'worker' process the 'job'
        Then A 'success' log message is produced
        And 'Device Logs' was ingested on 'LogScale' 
        And 'job' process must begun on 'last_job_date' 
        And Processing must end 5 minutes after 'last_job_date'
        And the 'last_job_date' field must be updated with 'end execution timestamp' when job is finished
        Examples:
            | cloud-connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |  
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 |
            | Microsoft EntraID   |
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |

@connector @slide-window
    Scenario Outline: cloud connectors execution for first time slide window
        Given 'Credentials' for '<cloud-connector>' are valid
        But 'last_job_date' is null
        And The 'job' is dispatched to 'queue'
        When The 'worker' process the 'job'
        Then A 'success' log message is produced
        And The 'start_Date' is displayed on log 
        And The 'end_date' is displayed on log 
        And 'Device Logs' was ingested on 'LogScale' 
        And 'job' process must begun on 'current_timestamp' 
        And Processing must end 5 minutes after 'current_timestamp'
        And the 'last_job_date' field must be updated with 'end execution timestamp' when job is finished
        Examples:
            | cloud-connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |  
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 | 
            | Microsoft EntraID   |
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |      

@connector @slide-window
    Scenario Outline: cloud connectors execution with error
        Given The 'job' is dispatched to 'queue'
        But 'Credentials' for '<cloud-connector>' are not valid
        When The 'worker' process the 'job'
        Then A 'error' log message is produced
        And The 'start_Date' is displayed on log 
        And The 'end_date' is displayed on log 
        And the 'last_job_date' field must not be updated
        Examples:
            | cloud-connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |  
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 |  
            | Microsoft EntraID   |
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |   

@connector @slide-window
    Scenario Outline: cloud connectors execution after error
        Given Has been an error with execution
        And 'Credentials' for '<cloud-connector>' are valid
        And 'last_job_date' is at least 1 hour ago
        And The 'job' is dispatched to 'queue'
        When The 'worker' process the 'job'
        Then A 'success' log message is produced
        And The 'start_Date' is displayed on log 
        And The 'end_date' is displayed on log 
        And 'Device Logs' was ingested on 'LogScale' 
        And 'job' process must begun processing the '1 hour' gap
        And Processing must end 5 minutes after 'current_timestamp'
        And the 'last_job_date' field must be updated with 'end execution timestamp' when job is finished
        Examples:
            | cloud-connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |  
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 | 
            | Microsoft EntraID   | 
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |      

@credentials @connector
    Scenario: Connector with Expired Credentials status change
        Given User has valid 'Credentials' to the 'Connector'
        But The 'Credentials' is expired
        When 'Connector' is executed
        Then An 'error' log message is produced
        And Connector 'status' is changed to 'offline'
        And a 'heart beat' error message is produced on 'LogScale'

@credentials @connector
    Scenario: More than one Connector with Expired Credentials status change
        Given User has valid 'Credentials' to the 'Connector'
        And The 'Credential' is linked to more 'Connectors'
        But The 'Credentials' is expired
        When One of 'Connectors' is executed
        Then An 'error' log message is produced
        And All connnectors that shares the 'Credentials' has status changed to 'offline'

@credentials @connector
    Scenario: Same account connector, but share different credentials
        Given User has valid 'Credentials' to the '<valid_connector>'
        But The 'account' has another '<expired_connector>' with expired 'Credentials'
        When The 'Connectors' with expired 'credentials' is executed
        Then An 'error' log message is produced
        And '<expired_connector>' has status changed to 'offline' 
        And  '<valid_connector>' does not change status

@credentials @command 
    Scenario: [Command] Check Expired credentials
        Given User has valid 'Credentials' to the '<cloud_connector>'
        But The 'Credentials' is expired
        When 'CheckCredentialsExpirationCommand' is run 
        Then The connector 'status' is changed to 'offline'
        And a 'Ticket' is created to the 'partner'
        And A 'success' log message is produced
        Examples:
            | cloud_connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |  
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 |  
            | Microsoft EntraID   | 
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |

@credentials @command 
    Scenario: [Command] Check soon to be expired credentials
        Given User has valid 'Credentials' to the '<cloud_connector>'
        But The 'Credentials' is going to expire in next 21 days
        When 'CheckCredentialsExpirationCommand' is run 
        Then The connector 'status' is not changed
        And a 'Ticket' is created to the 'partner'    
        And A 'success' log message is produced
        Examples:
            | cloud_connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |  
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 | 
            | Microsoft EntraID   |
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |

@credentials @command @job
    Scenario: [Job] Check soon to be expired credentials
        Given User has valid 'Credentials' to the '<cloud_connector>'
        But The 'Credentials' is going to expire in next 21 days
        When The 'CheckCredentialsExpiration' JOB is run 
        Then The connector 'status' is not changed
        And a 'Ticket' is created to the 'partner'    
        And A 'success' log message is produced   
        Examples:
            | cloud_connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |  
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 | 
            | Microsoft EntraID   |   
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |                

@credentials @command @job
    Scenario Outline: [Job] Failed to execute job to Check expired credentials
        Given User has valid 'Credentials' to the '<cloud_connector>'
        But The 'Credentials' is going to expire in next 21 days
        When The 'CheckCredentialsExpiration' JOB has failed
        Then The connector 'status' is not changed
        And An 'error' log message is produced  
        Examples:
            | cloud_connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |  
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 |
            | Microsoft EntraID   |
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |

@credentials_page
    Scenario: Unknown Expiration date box alignment
        Given Logged in as 'Partner'
        And User is on create 'Credentials' forms page
        And User selects a 'Company'
        When User selects a '<cloud_connector>' product
        Then The respective 'connector' credentials forms are opened
        And The 'unknown' checkbox is on side of expiration date input box
        Examples: Connectors
            | cloud_connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |  
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 | 
            | Microsoft EntraID   |  
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |                  

# Parser and Ingest Token
    Scenario: Create connector new ingest token and parser   
        Given User is logged in as 'Vijilan' view 
        And There are no 'parser' created for connector 
        And User has a subscription for '<cloud-connector>'
        When User creates a new '<cloud-connector>' for the subscription 
        Then The '<cloud-connector>'  was successfully created
        And The respective 'ingest token' was created on 'LogScale'
        And The respective 'parser' was created on 'LogScale'

    Scenario: Update connector ingest token and parser
        Given User is logged in as 'Vijilan' view 
        And User has already created the 'parser' for '<cloud-connector>'
        And User has a subscription for '<cloud-connector>'
        When User creates a new '<cloud-connector>' for the subscription 
        Then The respective 'ingest token' was updated on 'LogScale'
        And The respective 'parser' was updated on 'LogScale'
        And The 'parser' was associated to the 'company' on 'parser' table

    Scenario: Create same connector ingest token and parser after removing it
        Given User is logged in as 'Vijilan' view 
        And User has removed the 'parser' for '<cloud-connector>'
        And User has a subscription for '<cloud-connector>'
        When User creates a new '<cloud-connector>' for the subscription 
        Then The '<cloud-connector>' was successfully created
        And The respective 'ingest token' was created on 'LogScale'
        And The respective 'parser' was created on 'LogScale'

    Scenario: Try to create a connector that already exists
        Given User is logged in as 'Vijilan' view 
        And User has already created '<cloud-connector>' for the subscription
        And User has a subscription for '<cloud-connector>'
        When User creates another '<cloud-connector>' for the subscription 
        Then The system must return error message 'Cloud Connector' already created

    Scenario: Update parser and ingest token after sync
        Given User is logged in as 'Vijilan' view 
        And There are no 'parser' created for connector 
        And User has already created a '<cloud-connector>' for the subscription
        When User clicks on 'sync' button on 'parser' page
        Then The '<cloud-connector>'  was successfully updated
        And The respective 'ingest token' was updated on 'LogScale'
        And The respective 'parser' was updated on 'LogScale'      

# Heartbeat main errors scenarios
@erros @command @job
    Scenario Outline: [Connector] Heartbeat to produce error messages on LogScale
        Given User has valid 'Credentials' to the '<cloud_connector>'
        When The following '<error_cases>' is processed on '<cloud_connector>'
        Then The 'heartbeat' error message is procuded
        And A 'error log' message is produced on 'Logscale'
        Examples:
            | cloud_connector     |
            | Akamai              |
            | AWS Cloud Trail     |
            | Azure Audit Logs    |  
            | Cisco Duo           |
            | Cisco Umbrella      | 
            | Google Workspace    |  
            | Google Audit        |  
            | Mimecast            |  
            | Okta                |   
            | Proofpoint          | 
            | Crowdstrike         |    
            | Sentinel One        |                  
            | Microsoft Defender  |
            | Microsoft Office365 |
            | Microsoft EntraID   |
            | Sophos EDR          |
            | Sharefile           |   
            | Carbon Black        |                      
            | NetDocuments        |
