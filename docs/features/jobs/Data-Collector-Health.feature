Feature: [JOB] Health Data Collector

Background: PRe-requisites for Cases
    Given There are created 'infrastructure devices' subscriptions on partner portal 
    And There are active 'cribl' workers
    And There are active 'threat sensor' workers

    Scenario: Data Collection Health checker
        Given There are active 'infrastructure devices' subscriptions assets 
        And Subscriber has both '<agent_name_value>' active
        When The 'data health collector' job is run
        And User run the 'LogScale' query for 'prod-us01-ops' repository
        Then The 'assets' which sent logs from last hour are listed 
        And The query result is saved on internal 'LogScale'
        And The 'vAgentName' value is '<agent_name_value>'
        And The 'vAgentStatus' must have the respective 'status' on portal
        And The 'event result' is sent to repository
        Examples: 
            | agent_name_value |
            | Threat Sensor    |
            | cribl            |

    Scenario: Data Collection Health checker - Agents and status
        Given There are active 'infrastructure devices' subscriptions assets 
        And Subscriber has only '<agent_name_value>' with '<status>'
        When The 'data health collector' job is run
        And User run the 'LogScale' query for 'prod-us01-ops' repository
        Then The 'assets' which sent logs from last hour are listed 
        And The query result is saved on internal 'LogScale'
        And The 'vAgentName' value is '<agent_name_value>'
        And The 'vAgentStatus' must have the respective 'status' on portal
        And The 'event result' is sent to repository
        Examples: 
            | agent_name_value | status     |
            | Threat Sensor    | online     |
            | Threat Sensor    | offline    |
            | Threat Sensor    | new        |
            | cribl            | online     |
            | cribl            | offline    |         
            | cribl            | new        |

    Scenario: Data Collection Health checker - availability
        Given There are active 'infrastructure devices' subscriptions assets 
        And There are assets which has not sent logs from last hour 
        When The 'data health collector' job is run
        And User run the 'LogScale' query for 'prod-us01-ops' repository
        Then The 'assets' which sent logs from last hour are set to 'available' 
        And The 'assets' which not sent logs from last hour are set to 'unavailable' 
        And The query result is saved on internal 'LogScale'
        And The 'vAgentName' value is '<agent_name_value>'
        And The 'event result' is sent to partner repository
        And The 'event result' is sent to local repository
        Examples: 
            | agent_name_value |
            | Threat Sensor    |
            | cribl            |            

    Scenario: DC Health logscale connection error
        Given There are active 'infrastructure devices' subscriptions assets 
        But There is a logscale connection error
        When The 'data health collector' job is run
        Then The 'error' log message is produced
        And The 'event result' is not sent to repository

    Scenario: DC Health repository connection error
        Given There are active 'infrastructure devices' subscriptions assets 
        But There is a repository connection error
        When The 'data health collector' job is run
        Then The 'error' log message is produced
        And The 'event result' is not sent to repository        