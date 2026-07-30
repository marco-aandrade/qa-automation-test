Feature: Connector Status change - State Diagram

# Deploying: The connector is being installed or updated to enable log collection.
# Online: The connector is active and continuously collecting logs.
# Offline: The connector is not functioning due to inactivity, which can result from scheduled downtime, server-related issues, or even expired credentials. For example, the connector may be offline if it's not sending any logs to LogScale due to a server problem (such as issues with the Supervisor), or if the credentials required to connect have expired. In the case of expired credentials, the system will mark the connector as offline, and it will not attempt to collect or send logs until the credentials are updated.
# Error: The connector is running, but it has encountered a problem during operation. This could be due to a logical issue in the code, an exception that was thrown during execution, or a failure to send logs to LogScale. It could also occur due to issues with third-party integrations or APIs. In this state, the connector is still technically active, but it's unable to function correctly due to internal or external errors.
# Enabled: The connector is available and ready but not running yet.
# Removed: The connector was uninstalled or disabled permanently.
# Expired Credentials: The connector’s authentication credentials have expired, halting log collection until re-authentication occurs.

Background: Pre-requisites to State Diagram
    Given 'Connectors' are deployed into system 
    And Valid 'Credentials' associated to the connectors

# DEPLOYING --> ENABLED
    Scenario: Deployed Connector
        Given A 'connector' has the 'deploying'  status
        When A 'Connector' is successfully deployed 
        Then The connector 'status' is changed to 'Enabled'
# DEPLOYING --> ERROR
    Scenario: Deployed Connector with error
        Given A 'connector' has the 'deploying'  status
        But There is a issue with the 'server'
        When A 'Connector' is deployed 
        Then The connector 'status' is changed to 'Error'

# ENABLED --> ONLINE
    Scenario: Enabled connector with success 
        Given A 'connector' is on 'Enabled' status 
        But 'Connector' has not yet run
        When 'credentials' are validated
        And 'Connector' runs for the first time
        Then The connector 'status' is changed to 'Online'
# ENABLED --> ERROR
    Scenario: Enabled connector running for first time with error 
        Given A 'connector' is on 'Enabled' status 
        But 'Connector' has not yet run
        When The '<error_scenario>' has ocurred
        And 'Connector' runs for the first time
        Then The connector 'status' is changed to 'Error'        
        Examples: error cases
            | error_scenario                |
            | exception error               |
            | credentials validation error  |
# ENABLED --> OFFLINE
    Scenario: Enabled connector going to offline
        Given A 'connector' is on 'Enabled' status 
        But 'Connector' has not yet run
        When 'Connector' runs for the first time
        And The '<offline_scenario>' has ocurred
        Then The connector 'status' is changed to 'OFFLINE'   
        Examples: offline cases
            | offline_scenario              |
            | inactivity                    |
            | Supervisor error              |
            | credentials validation error  |
            | expired credentials           |            
# ENABLED --> EXPIRED
    Scenario: Enabled connector with expired credentials 
        Given A 'connector' is on 'Enabled' status 
        But 'Connector' has not yet run
        When The 'credentials' are expired
        And 'Connector' runs for the first time
        Then The connector 'status' is changed to 'Expired'
# EXPIRED --> ENABLED
    Scenario: Connector with expired credentials to being enabled to run
        Given A 'connector' is on 'Expired' status 
        And The 'credentials' are updated to a valid
        But 'Connector' has not yet run
        When The 'credentials' are validated
        Then The connector 'status' is changed to 'Enabled'                 

# ONLINE --> ONLINE
    Scenario: Error with connector when Online
        Given A 'connector' is on 'Online' status 
        And 'Connector' runs 
        When 'Connector' finished the execution with success
        Then The connector 'status' is changed to 'Online' 
# ONLINE --> EXPIRE
    Scenario: Online connector with expired credentials 
        Given A 'connector' is on 'Online' status 
        But 'Credentials' are 'expired'
        When 'credentials' are validated
        Then The connector 'status' is changed to 'Expired'  
# EXPIRE --> ONLINE
    Scenario: Connector with expired credentials to being online
        Given A 'connector' is on 'Expired' status 
        And The 'credentials' are updated to a valid
        When 'Connector' runs 
        And 'Connector' finished the execution with success
        Then The connector 'status' is changed to 'Expired'        
# ONLINE --> ERROR
    Scenario: ONline connector has found error
        Given A 'connector' is on 'Online' status 
        When 'Connector' runs 
        But The '<error_scenario>' has ocurred
        Then The connector 'status' is changed to 'Error'        
        Examples: error cases
            | error_scenario                |
            | exception error               |
            | credentials validation error  |
# ONLINE --> OFFLINE            
    Scenario: Online connector going to offline
        Given A 'connector' is on 'Online' status 
        When 'Connector' runs 
        But The '<offline_scenario>' has ocurred
        Then The connector 'status' is changed to 'Offline'   
        Examples: offline cases
            | offline_scenario              |
            | inactivity                    |
            | Supervisor error              |
            | credentials validation error  |
            | expired credentials           |

# OFFLINE --> ONLINE            
    Scenario: Offline connector going online again
        Given A 'connector' is on 'Offline' status 
        And The '<offline_scenario>' is fixed
        When 'Connector' runs 
        Then The connector 'status' is changed to 'Online'   
        Examples: offline cases
            | offline_scenario              |
            | inactivity                    |
            | Supervisor error              |
            | credentials validation error  |
            | expired credentials           |

#  ERROR --> ONLINE
    Scenario: Fixed Connector with error status
        Given A 'connector' is on 'Error' status 
        And The '<error_scenario>' is fixed
        When 'Connector' runs 
        Then The connector 'status' is changed to 'Online'        
        Examples: error cases
            | error_scenario                |
            | exception error               |
            | credentials validation error  |

# ONLINE, OFFLINE, EXPIRED and ERROR --> REMOVED        
    Scenario Outline: Scenario Outline name: Connector uninstalled 
        Given A 'connector' is on '<connector_status>' status 
        When The 'connector' is unninstalled from device
        Then The connector 'status' is changed to 'Removed'
        Examples: Connector state
            | connector_status  |
            | Online            |
            | Offline           |
            | Expired           |
            | Error             |      