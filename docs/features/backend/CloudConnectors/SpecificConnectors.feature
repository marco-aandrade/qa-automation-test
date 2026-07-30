Feature: Cloud Connectors Specific Scenarios
# Integration through Flow
# Log Ingestion
# Credentials validation on Connector execution
# Timely execution for log ingestion (see logs on each execution)

Background:
    Given Access to EC2 machine SSH 
    And Cloud connectors are deployed
    And 'ingest_token' field is equal to '59474a68-847e-4850-affc-04c0d8bd34ed'
    And 'logscale_url' field is equal to 'https://cloud.community.humio.com'
    And 'orgname' field is equal to 'connector organization name'
    And 'connector_id' field is equal to  'uuid'
    And 'agentName' field is equal to 'connector agent name'
    And 'filters' field is equal to '[]'

############ Azure Audit ######################################

    Scenario Outline: [Azure Audit] connectors fields validation
        Given User has input valid 'credentials' for the 'Azure Audit Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'Azure Audit Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Azure Audit Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | client_id         |
            | client_secret     |
            | tenant_id         |
   
    Scenario Outline: [Azure Audit] connectors fields null
        Given User has input valid 'credentials' for the 'Azure Audit Connector'
        And  '<specific-fields>' is NULL
        When The system scheduler executes the 'Azure Audit Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'cloud-connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |      
            | client_id         |
            | client_secret     |
            | tenant_id         | 
            | cloud-type        |
            | expiration-date   |                 
  
    Scenario Outline: [Azure Audit]  connectors fields not valid
        Given User has input valid 'credentials' for the 'Azure Audit Connector'
        And  '<specific-fields>' is NULL
        When The system scheduler executes the 'Azure Audit Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Azure Audit Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | client_id         |
            | client_secret     |
            | tenant_id         |     

    Scenario Outline: [Azure Audit] Credentials Cloud Type selection
        Given User has input valid 'credentials' for the 'Azure Audit Connector'
        And User selected the '<cloud-type>'
        When User clicks on save button
        Then 'credentials' are successfully created 
        And The '<cloud-type>' value is saved on encripted 'cretendial' field
        Examples:
            | cloud-type |
            | enteprise  |
            | gcc        |
            | gcc high   |
            | dod        |    

############ Akamai ######################################
    Scenario Outline: [Akamai] Connector fields validation
        Given User has input valid 'credentials' for the 'Akamai Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'Akamai Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Akamai Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | client_token      |
            | client_secret     |
            | config_id         |
            | access_token      |
            | host              |

    Scenario Outline: [Akamai] connectors fields null
        Given User has input valid 'credentials' for 'Akamai Cloud Connector'
        And  '<specific-fields>' is NULL
        When The system scheduler executes the 'Akamai Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Akamai Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | client_token      |
            | client_secret     |
            | config_id         |
            | access_token      |
            | host              |           
   
    Scenario Outline: [Akamai] connectors fields not valid
        Given User has input valid 'credentials' for the 'Akamai Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'Akamai Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Akamai Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | client_token      |
            | client_secret     |
            | config_id         |
            | access_token      |
            | host              |


###################### CISCO UMBRELLA ###########################            
    Scenario Outline: [CiscoUmbrella] Connector fields validation
        Given User has input valid 'credentials' for the 'CiscoUmbrella Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'CiscoUmbrella Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'CiscoUmbrella Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields |
            | client_id       |
            | secret_id       |
            | org_id          |
   
    Scenario Outline: [CiscoUmbrella] connectors fields null
        Given User has input valid 'credentials' for 'CiscoUmbrella Cloud Connector'
        And  '<specific-fields>' is NULL
        When The system scheduler executes the 'CiscoUmbrella Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'CiscoUmbrella Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields |
            | client_id       |
            | secret_id       |
            | org_id          |      
   
    Scenario Outline: [CiscoUmbrella] connectors fields not valid
        Given User has input valid 'credentials' for the 'CiscoUmbrella Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'CiscoUmbrella Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'CiscoUmbrella Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields |
            | client_id       |
            | secret_id       |
            | org_id          |


#############################  MICROSOFT Azure Office365 and Defender ####################  
    Scenario Outline: [MicrosoftAzure] Connector fields validation
        Given User has input valid 'credentials' for '<microsoft_connector>'
            | Office365 |
            | Defender  |
            | EntraId   |
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | tenant_id         |
            | secret_key        |
            | auth_url          |
            | graphql_url       |
            | expiration_date   |

    Scenario Outline: [MicrosoftAzure] connectors fields null
        Given User has input valid 'credentials' for '<microsoft_connector>'
            | Office365 |
            | Defender  |
            | EntraId   |            
        And  '<specific-fields>' is NULL
        When The system scheduler executes the 'Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |            
            | tenant_id         |
            | secret_key        |
            | auth_url          |
            | graphql_url       |
            | expiration_date   |
   
    Scenario Outline: [MicrosoftAzure] connectors fields not valid
        Given User has input valid 'credentials' for '<microsoft_connector>'
            | Office365 |
            | Defender  |
            | EntraId   |
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |     
            | tenant_id         |
            | secret_key        |
            | auth_url          |
            | graphql_url       |
            | expiration_date   |

    Scenario Outline: [MicrosoftAzure] Job to validate Azure Application Credentials
        Given User has valid 'credentials' for '<microsoft_connector>'
            | Office365 |
            | Defender  |
            | EntraId   |
        When The system scheduler executes the 'Azure Validate Credentials' job
        Then 'credentials' are successfully validated 
        And A 'success' log message on 'Credentials' validation is produced
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 

    Scenario Outline: [MicrosoftAzure] Job to validate Azure Application Credentials referencing wrong product
        Given User has valid 'credentials' for '<microsoft_connector>'
        But The '<product>' selected is differente than the input 'credentials'
        When The system scheduler executes the 'Azure Validate Credentials' job
        Then 'credentials' are successfully validated 
        And An 'error' log message on 'Credentials' validation is produced
        And The 'Heartbeat' log is produced
        Examples:
            | microsoft_connector | product     |
            | Office365           | Defender    |
            | Office365           | EntraId     |
            | Defender            | Office365   |
            | Defender            | EntraId     |
            | EntraId             | Office365   |  
            | EntraId             | Defender    |

###################### CISCO DUO ###########################            
    Scenario Outline: [CiscoDuo] Connector fields validation
        Given User has input valid 'credentials' for the 'CiscoUmbrella Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'CiscoUmbrella Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'CiscoUmbrella Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields |
            | client_id       |
            | secret_key      |
            | base_url        |
   
    Scenario Outline: [CiscoUmbrella] connectors fields null
        Given User has input valid 'credentials' for 'CiscoUmbrella Cloud Connector'
        And  '<specific-fields>' is NULL
        When The system scheduler executes the 'CiscoUmbrella Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'CiscoUmbrella Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields |       
            | client_id       |
            | secret_key      |
            | base_url        |                 
  
   
    Scenario Outline: [CiscoUmbrella] connectors fields not valid
        Given User has input valid 'credentials' for the 'CiscoUmbrella Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'CiscoUmbrella Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'CiscoUmbrella Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields |
            | client_id       |
            | secret_key      |
            | base_url        |            

###################### AWS Cloud Trail ###########################            
    Scenario Outline: [AWS Cloud Trail] Connector fields validation
        Given User has input valid 'credentials' for the 'AWS Cloud Trail Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'AWS Cloud Trail Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'AWS Cloud Trail Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | account_id        |
            | access_key_id     |
            | secret_access_key |
            | region            |
            | bucket            |
            | organization_id   |
   
    Scenario Outline: [AWS Cloud Trail] connectors fields null
        Given User has input valid 'credentials' for 'AWS Cloud Trail Cloud Connector'
        And  '<specific-fields>' is NULL
        When The system scheduler executes the 'AWS Cloud Trail Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'AWS Cloud Trail Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |       
            | account_id        |
            | access_key_id     |
            | secret_access_key |
            | region            |
            | bucket            |
            | organization_id   |                 
  
    Scenario Outline: [AWS Cloud Trail] connectors fields not valid
        Given User has input valid 'credentials' for the 'AWS Cloud Trail Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'AWS Cloud Trail Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'AWS Cloud Trail Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | account_id        |
            | access_key_id     |
            | secret_access_key |
            | region            |
            | bucket            |
            | organization_id   |    


###################### Proofpoint ###########################            
    Scenario Outline: [Proofpoint] Connector fields validation
        Given User has input valid 'credentials' for the 'Proofpoint Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'Proofpoint Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Proofpoint Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | principal         |
            | secret            |
   
    Scenario Outline: [Proofpoint] connectors fields null
        Given User has input valid 'credentials' for ' Proofpoint Cloud Connector'
        And  '<specific-fields>' is NULL
        When The system scheduler executes the ' Proofpoint Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Proofpoint Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields |       
            | principal       |
            | secret          |               
  
    Scenario Outline: [Proofpoint] connectors fields not valid
        Given User has input valid 'credentials' for the ' Proofpoint Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the ' Proofpoint Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Proofpoint Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields |       
            | principal       |
            | secret          |        


###################### Mimecast ###########################            
    Scenario Outline: [Mimecast] Connector fields validation
        Given User has input valid 'credentials' for the 'Mimecast Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'Mimecast Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Mimecast Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | client_id         |
            | secret_key        |
            | app_key           |
            | access_key        |
            | base_url          |
            | version           |
   
    Scenario Outline: [Mimecast] connectors fields null
        Given User has input valid 'credentials' for ' Mimecast Cloud Connector'
        And  '<specific-fields>' is NULL
        When The system scheduler executes the ' Mimecast Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Mimecast Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |       
            | client_id         |
            | secret_key        |
            | app_key           |
            | access_key        |
            | base_url          |
            | version           |          
  
    Scenario Outline: [Mimecast] connectors fields not valid
        Given User has input valid 'credentials' for the ' Mimecast Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the ' Mimecast Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Mimecast Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |       
            | client_id         |
            | secret_key        |
            | app_key           |
            | access_key        |
            | base_url          |
            | version           | 


###################### Sophos ###########################            
    Scenario Outline: [Sophos] Connector fields validation
        Given User has input valid 'credentials' for the 'Sophos Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'Sophos Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Sophos Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | client_id         |
            | client_secret     |
            | tenant_id         |
            | base_url          |
            | auth_url          |
   
    Scenario Outline: [Sophos] connectors fields null
        Given User has input valid 'credentials' for ' Sophos Cloud Connector'
        And  '<specific-fields>' is NULL
        When The system scheduler executes the ' Sophos Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Sophos Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |       
            | client_id         |
            | client_secret     |
            | tenant_id         |
            | base_url          |
            | auth_url          |          
  
    Scenario Outline: [Sophos] connectors fields not valid
        Given User has input valid 'credentials' for the ' Sophos Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the ' Sophos Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Sophos Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |       
            | client_id         |
            | client_secret     |
            | tenant_id         |
            | base_url          |
            | auth_url          |


###################### Carbon Black ###########################            
    Scenario Outline: [Carbon Black] Connector fields validation
        Given User has input valid 'credentials' for the 'Carbon Black Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'Carbon Black Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Carbon Black Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | api_id            |
            | api_key           |
            | org_key           |
            | org_id            |
            | base_url          |
   
    Scenario Outline: [Carbon Black] connectors fields null
        Given User has input valid 'credentials' for ' Carbon Black Cloud Connector'
        And  '<specific-fields>' is NULL
        When The system scheduler executes the ' Carbon Black Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Carbon Black Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | api_id            |
            | api_key           |
            | org_key           |
            | org_id            |
            | base_url          |     
  
    Scenario Outline: [Carbon Black] connectors fields not valid
        Given User has input valid 'credentials' for the ' Carbon Black Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the ' Carbon Black Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Carbon Black Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | api_id            |
            | api_key           |
            | org_key           |
            | org_id            |
            | base_url          |


###################### Google Workspace ###########################            
    Scenario Outline: [Google Workspace] Connector fields validation
        Given User has input valid 'credentials' for the 'Google Workspace Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'Google Workspace Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Google Workspace Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | access_token      |
            | refresh_token     |
   
    Scenario Outline: [Google Workspace] connectors fields null
        Given User has input valid 'credentials' for ' Google Workspace Cloud Connector'
        And  '<specific-fields>' is NULL
        When The system scheduler executes the ' Google Workspace Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Google Workspace Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | access_token      |
            | refresh_token     |    
  
    Scenario Outline: [Google Workspace] connectors fields not valid
        Given User has input valid 'credentials' for the ' Google Workspace Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the ' Google Workspace Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Google Workspace Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | access_token      |
            | refresh_token     |   


###################### Okta ###########################            
    Scenario Outline: [Okta] Connector fields validation
        Given User has input valid 'credentials' for the 'Okta Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'Okta Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Okta Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | secret_key        |
            | base_url          |
   
    Scenario Outline: [Okta] connectors fields null
        Given User has input valid 'credentials' for ' Okta Cloud Connector'
        And  '<specific-fields>' is NULL
        When The system scheduler executes the ' Okta Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Okta Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | secret_key        |    
            | base_url          |
  
    Scenario Outline: [Okta] connectors fields not valid
        Given User has input valid 'credentials' for the ' Okta Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the ' Okta Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Okta Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | secret_key        |     
            | base_url          |


###################### Sharefile ###########################            
    Scenario Outline: [Sharefile] Connector fields validation
        Given User has input valid 'credentials' for the 'Sharefile Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'Sharefile Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Sharefile Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | access_token      |
            | subdomain         |
            | apicp             |
   
    Scenario Outline: [Sharefile] connectors fields null
        Given User has input valid 'credentials' for ' Sharefile Cloud Connector'
        And  '<specific-fields>' is NULL
        When The system scheduler executes the ' Sharefile Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Sharefile Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | access_token      |
            | subdomain         |
            | apicp             |  
  
    Scenario Outline: [Sharefile] connectors fields not valid
        Given User has input valid 'credentials' for the ' Sharefile Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the ' Sharefile Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Sharefile Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | access_token      |
            | subdomain         |
            | apicp             | 


###################### Crowdstrike ###########################            
    Scenario Outline: [Crowdstrike] Connector fields validation
        Given User has input valid 'credentials' for the 'Crowdstrike Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'Crowdstrike Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Crowdstrike Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | client_id         |
            | client_secret     |
            | base_url          |
            | isFirstRun        |
   
    Scenario Outline: [Crowdstrike] connectors fields null
        Given User has input valid 'credentials' for ' Crowdstrike Cloud Connector'
        And  '<specific-fields>' is NULL
        When The system scheduler executes the ' Crowdstrike Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Crowdstrike Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | client_id         |
            | client_secret     |
            | base_url          |
            | isFirstRun        |  
  
    Scenario Outline: [Crowdstrike] connectors fields not valid
        Given User has input valid 'credentials' for the ' Crowdstrike Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the ' Crowdstrike Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Crowdstrike Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | client_id         |
            | client_secret     |
            | base_url          |
            | isFirstRun        |  

###################### Sentinel One ###########################            
    Scenario Outline: [Sentinel One] Connector fields validation
        Given User has input valid 'credentials' for the 'Sentinel One Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'Sentinel One Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'Sentinel One Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | api_token         |
            | base_url          |
   
    Scenario Outline: [Sentinel One] connectors fields null
        Given User has input valid 'credentials' for ' Sentinel One Cloud Connector'
        And  '<specific-fields>' is NULL
        When The system scheduler executes the ' Sentinel One Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Sentinel One Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | api_token         |
            | base_url          |    
  
    Scenario Outline: [Sentinel One] connectors fields not valid
        Given User has input valid 'credentials' for the ' Sentinel One Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the ' Sentinel One Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the ' Sentinel One Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | api_token         |
            | base_url          |                                 

###################### NetDocuments ###########################            
    Scenario Outline: [NetDocuments] Connector fields validation
        Given User has input valid 'credentials' for the 'NetDocuments Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'NetDocuments Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'NetDocuments Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | client_secret     |
            | client_id         |
   
    Scenario Outline: [NetDocuments] connectors fields null
        Given User has input valid 'credentials' for 'NetDocuments Cloud Connector'
        And  '<specific-fields>' is NULL
        When The system scheduler executes the 'NetDocuments Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'NetDocuments Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | client_secret     |    
            | client_id         |
  
    Scenario Outline: [NetDocuments] connectors fields not valid
        Given User has input valid 'credentials' for the ' Okta Cloud Connector'
        And User has input valid values for '<specific-fields>'
        When The system scheduler executes the 'NetDocuments Cloud Connector' command
        Then 'credentials' are successfully validated 
        And A log 'message' initiating the 'NetDocuments Cloud Connector' is displayed
        And The 'job' was sent to process queue
        And The 'Heartbeat' log is produced 
        Examples:
            | specific-fields   |
            | client_secret     |     
            | client_id         |            