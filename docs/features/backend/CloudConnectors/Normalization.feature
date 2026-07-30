Feature: Cloud Connectors - Fields Normalization

Background: PRe-requisites for normalization testing
    Given User has valid 'credentials' for the 'connector'
    And 'Connector' integration with client is valid

    Scenario Outline: Connector Common Schema
        Given The 'connector' has processed the logs from assets 
        When The 'connector' produces the event on 'LogScale'
        Then The '<raw_field>' received must be normalized to '<normalized_field>'
        Examples:
            | raw_field                 | normalized_field          |
            | raw_field                 | vParserName               |
            | raw_field                 | vParserVersion            |
            | raw_field                 | vAgentName                |

    Scenario Outline: Hearbeat Common Schema
        Given The 'connector' has processed the logs from assets 
        When The 'connector' produces the event on 'LogScale'
        And The heartbeat '<heartbeat_field>' must have the '<field_format>' format
        Examples:
            | heartbeat_field                   | field_format              |
            | vEventTimeEpoch                   | integer(epoch)            |
            | vEventTime                        | timestamp(Y-m-dTH:i:s)    |
            | vEventType                        | string                    |
            | vLogType                          | string                    |
            | vOrganization                     | string                    |
            | vCount                            | integer                   |
            | vDataPullingStartTimeEpoch        | integer(epoch)            |
            | vDataPullingEndTimeEpoch          | integer(epoch)            |
            | vProcessingForwardingTimeEpoch    | integer(epoch)            |

    Scenario Outline: Cisco Umbrella
        Given The 'Cisco Umbrella' command run 
        And The 'connector' has processed the logs from assets 
        When The 'connector' produces the event on 'LogScale'
        Then The '<raw_field>' received must be normalized to '<normalized_field>'
        Examples:
            | raw_field                 | normalized_field          |

    Scenario Outline: Crowdstrike
        Given The 'Crowdstrike' command run 
        And The 'connector' has processed the logs from assets 
        When The 'connector' produces the event on 'LogScale'
        Then The '<raw_field>' received must be normalized to '<normalized_field>'
        Examples:
            | raw_field                 | normalized_field          |        
            | raw_field                 | vIPAddress                |
            | raw_field                 | vFileName                 |
            | raw_field                 | vFilePath                 |
            | raw_field                 | vComputerName             |
            | raw_field                 | vThreatName               |
            | raw_field                 | vTechnique                |
            | raw_field                 | vHostName                 |
            | raw_field                 | vReferenceURL             |
            | raw_field                 | vCommand                  |
            | raw_field                 | vManagementAction         |
            | raw_field                 | vID                       |
            | raw_field                 | vActionDescription        |
            | raw_field                 | vSourceIP                 |

    Scenario Outline: SentinelOne
        Given The 'SentinelOne' command run 
        And The 'connector' has processed the logs from assets 
        When The 'connector' produces the event on 'LogScale'
        Then The '<raw_field>' received must be normalized to '<normalized_field>'
        Examples:
            | raw_field                 | normalized_field  |        
            | raw_field                 | vHash             |
            | raw_field                 | vFileName         |
            | raw_field                 | vFileExtension    |
            | raw_field                 | vVersion          |
            | raw_field                 | vAVScanResult     |
            | raw_field                 | vClassification   |
            | raw_field                 | vStatus           |
            | raw_field                 | vEventDescription |
            | raw_field                 | vIPAddress        |
            | raw_field                 | vThreatType       |
            | raw_field                 | vLogID            |
            | raw_field                 | vFileExtension    |

    Scenario Outline: SentinelOne - Dynamic Fields
        Given The 'SentinelOne' command run 
        And The 'connector' has processed the logs from assets 
        When The 'connector' produces the event on 'LogScale'
        Then The dynamic '<raw_field>' received must be normalized to '<dynamic_field>'
        Examples:
            | raw_field                 | dynamic_field     |        
            | raw_field                 | vEventTime        |
            | raw_field                 | vEventTimeEpoch   |
            | raw_field                 | vEventTimeTZ      |
            | raw_field                 | vFilePath         |
            | raw_field                 | vComputerName     |
            | raw_field                 | vOperatingSystem  |
            | raw_field                 | vEventType        |

    Scenario Outline: Carbon Black
        Given The 'Carbon Black' command run 
        And The 'connector' has processed the logs from assets 
        When The 'connector' produces the event on 'LogScale'
        Then The '<raw_field>' received must be normalized to '<normalized_field>'
        Examples:
            | raw_field                 | normalized_field      |         
            | raw_field                 | vInfoSource           |
            | raw_field                 | vEventSeverityValue   |
            | raw_field                 | vActionDescription    |

    Scenario Outline: Carbon Black - Dynamic Fields
        Given The 'Carbon Black' command run 
        And The 'connector' has processed the logs from assets 
        When The 'connector' produces the event on 'LogScale'
        Then The dynamic '<raw_field>' received must be normalized to '<dynamic_field>'
        Examples:
            | raw_field                 | dynamic_field         |        
            | raw_field                 | vEventTime            |
            | raw_field                 | vEventSeverityValue   |
            | raw_field                 | vEventResultStatus    |
            | raw_field                 | vEventType            |
            | raw_field                 | vHash                 |
            | raw_field                 | vHostName             |
            | raw_field                 | vIPSAction            |
            | raw_field                 | vMessage              |
            | raw_field                 | vTechnology           |
            | raw_field                 | vThreatName           |
            | raw_field                 | vProcessName          |
            | raw_field                 | vThreatType           |
            | raw_field                 | vUser                 |

    Scenario Outline: Microsoft Office 365
        Given The 'Office 365' command run 
        And The 'connector' has processed the logs from assets 
        When The 'connector' produces the event on 'LogScale'
        Then The '<raw_field>' received must be normalized to '<normalized_field>'
        Examples:
            | raw_field                 | normalized_field          |
            | Application Name          | vApplicationName          |
            | ClientIP                  | vSourceIP                 |
            | ClientIPAddress           | vSourceIP                 |
            | DestFolder.Path           | vDestinationFolderPath    |
            | DestinationFileExtension  | vDestinationFileExtension |
            | DestinationFileName       | vDestinationFileName      |
            | EventData                 | vMessage                  |
            | Folder.Path               | vFolderPath               |
            | LogonError                | vLogonError               |
            | LogonType                 | vLogonType                |
            | LogonUserSid              | vSecurityID               | 
            | MailboxOwnerUPN           | vMailboxOwner             |
            | ObjectId                  | vObjectID                 |
            | Operation                 | vEventType                |
            | OrganizationName          | vOrganizationName         |
            | ResultStatus              | vEventResultStatus        |
            | SenderIp                  | vEmailSenderIP            |
            | Severity                  | vEventSeverityName        |
            | SiteUrl                   | vURL                      |
            | SourceFileExtension       | vSourceFileExtension      |
            | SourceFileName            | vSourceFileName           |
            | SourceRelativeURL         | vSourceFolderPath         |
            | Subject                   | vEmailSubject             |
            | TargetUserOrGroupName     | vTargetObject             |
            | TargetUserOrGroupType     | vTargetObjectType         |
            | UserAgent                 | vUserAgent                |
            | UserId                    | vUser                     |
            | Verdict                   | vThreatType               |
            | VirusInfo                 | vThreatName               |
            | Workload                  | vLogType                  |
            | UserType                  | vUserType                 |
            | SendAsUserSmtp            | vSendAsUserSmtp           |
            | UserID                    | vUserID                   |
            | Description               | vActionDescription        |

    Scenario Outline: SophosEDR
        Given The 'SophosEDR' command run 
        And The 'connector' has processed the logs from assets 
        When The 'connector' produces the event on 'LogScale'
        Then The '<raw_field>' received must be normalized to '<normalized_field>'
        Examples:
            | raw_field         | normalized_field      |        
            | name              | vMessage              |
            | dhost             | vHostname             |
            | id                | vLogID                |
            | severity          | vEventSeverityName    |
            | source_info.ip    | vIPAddress            |
            | endpoint_id       | vInfoSource           |
            | data.endpoint_id  | vInfoSource           |

    Scenario Outline: SophosEDR - Dynamic Fields
        Given The 'SophosEDR' command run 
        And The 'connector' has processed the logs from assets 
        When The 'connector' produces the event on 'LogScale'
        Then The dynamic '<raw_field>' received must be normalized to '<dynamic_field>'
        Examples:
            | raw_field | dynamic_field         |        
            | raw_field | vEventTime            |
            | raw_field | vEventTimeEpoch       |
            | raw_field | vEventTimeTZ          |
            | raw_field | vEventType            |
            | raw_field | vTechnology           |
            | raw_field | vUser                 |
            | raw_field | vEventSeverityValue   |
            | raw_field | vEventSeverityName    |
            | raw_field | vThreatName           |
            | raw_field | vFileName             |
            | raw_field | vURL                  |
            | raw_field | vFilterCategory       |
            | raw_field | vMessage              |
            | raw_field | vAVScanResult         |

    Scenario Outline: Azure Event Hub - Microsoft Entra Id
        Given The 'Azure Event Hub' command run 
        And The 'connector' has processed the logs from assets 
        When The 'connector' produces the event on 'LogScale'
        Then The '<raw_field>' received must be normalized to '<normalized_field>'
        Examples: TBD
            | raw_field         | normalized_field      |        
            | name              | vMessage              |
            | dhost             | vHostname             |
            | id                | vLogID                |
            | severity          | vEventSeverityName    |
            | source_info.ip    | vIPAddress            |
            | endpoint_id       | vInfoSource           |
            | data.endpoint_id  | vInfoSource           |



