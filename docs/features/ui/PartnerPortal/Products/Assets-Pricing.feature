Feature: Assets Pricing

Background: Pre-requisites for pricing values
    Given User is logged in as 'Partner' view
    And User is on 'Sales/Subscription' page

# Sales on Subscription
    Scenario Outline: [Subscription] Threat Respond - Assets values
        Given User is on 'create subscription' forms
        And User selects 'Threat Respond' product 
        When User inputs one quantity on the '<asset>'
        And User confirm selection 
        Then The '<asset>' name is listed with the '<value>' on Terms tab 
        Examples: 
            | asset                             | value |
            | Security Appliances (Firewall)    | 99    |
            | Servers                           | 30    |
            | Office365 Users                   | 2     |
            | Crowdstrike Falcon Agents         | 2     |
            | Carbon Black Agents               | 2     |
            | Cortex XDR Agents                 | 2     |
            | Microsoft Defender Users          | 2     |
            | SentinelOne Agents                | 2     |
            | Sophos Intercept x EDR Agents     | 2     |

    Scenario Outline: [Subscription] Threat Respond - Cloud Services values
        Given User is on 'create subscription' forms
        And User selects 'Threat Respond' product 
        When User inputs one quantity on 'Cloud Services' asset
        And User selects '<cloud_services>' checkbox
        And User confirm selection 
        Then The 'Cloud Services Users - <cloud_services>' name is listed with the '<value>' on Terms tab
        Examples: 
            | cloud_services    | value |
            | Cisco Duo         | 2     |
            | Cisco Umbrella    | 2     |
            | Google Workspace  | 2     |
            | Mimecast ESG      | 2     |
            | Okta              | 2     |

    Scenario Outline: [Subscription] Threat Remediate Essentials - Assets values
        Given User is on 'create subscription' forms
        And User selects 'Threat Remediate' product 
        And User selects 'Essential' Plan
        When User inputs one quantity on the '<asset>'
        And User confirm selection 
        Then The '<asset>' name is listed with the '<value>' on Terms tab 
        Examples: 
            | asset                             | value |
            | Security Appliances (Firewall)    | 99    |
            | Servers                           | 30    |
            | Office365 Users                   | 2     |
            | Crowdstrike Falcon Agents         | 5     |
            | Carbon Black Agents               | 2     |
            | Cortex XDR Agents                 | 2     |
            | Microsoft Defender Users          | 2     |
            | SentinelOne Agents                | 2     |
            | Sophos Intercept x EDR Agents     | 2     |    

    Scenario Outline: [Subscription] Threat Remediate Premium - Add-ons values
        Given User is on 'create subscription' forms
        And User selects 'Threat Remediate' product 
        And User selects 'Premium' Plan
        When User inputs one quantity on the '<asset>'
        And User confirm selection 
        Then The '<asset>' name is listed with the '<value>' on Terms tab 
        Examples: 
            | asset                             | value |
            | Crowdstrike Falcon Agents         | 5     |            
            | Exposure Management Agents        | 4     |
            | Identity Threat Protection Users  | 3     |

# Subscription Error Cases  
    Scenario: [Subscription] ThreatRespond without assets selection
        Given User is on 'create subscription' forms
        And User selects 'Threat Respond' product  
        But User does not input any asset quantity   
        When User confirm selection
        Then An error message 'You must configure at least one Asset.' is displayed to user    

    Scenario Outline: [Subscription] Cloud Services without selecting checkboxes
        Given User is on 'create subscription' forms
        And User selects '<product>' product 
        And User input a 'Cloud Services' quantity
        But User does not select any cloud service vendor checkbox   
        When User confirm selection     
        Then An error message 'You must select one of the vendors related to Cloud Services Users.' is displayed to user          
        Examples:
            | product           |
            | Threat Respond    |
            | Threat Remediate  |
 
    Scenario Outline: [Subscription] Select Cloud Services checkboxes without input quantity
        Given User is on 'create subscription' forms
        And User selects '<product>' product 
        And User selects a cloud service vendor checkbox        
        But User does not input any 'Cloud Services' quantity   
        When User confirm selection     
        Then An error message 'You must configure the number of Cloud Services Users.' is displayed to user          
        Examples:
            | product           |
            | Threat Respond    |
            | Threat Remediate  |   

    Scenario Outline: [Subscription] Select Threat Remediate Premium without quantity on add-on assets
        Given User is on 'price calculator' page 
        And User selects 'Threat Remediate' product         
        And User selects 'Essential' plan
        And User select the '<asset>' add on
        But User does not input values on '<asset>'
        When User confirm selection 
        Then An error message '<error_message>' is displayed to user  
        Examples: 
            | asset                             | error_message                                                         |
            | Exposure Management Agents        | You must configure the number of Exposure Management agents.          |
            | Identity Threat Protection Users  | You must configure the number of Identity Threat Protection users.    |                      

###################
# Price Calculator
    Scenario Outline: [Price Calculator] Threat Respond - Assets values
        Given User is on 'price calculator' page
        And User selects 'Threat Respond' product 
        When User inputs one quantity on the '<asset>'
        And User confirm selection 
        Then The '<asset>' name is listed with the '<value>' on Terms tab 
        Examples: 
            | asset                             | value |
            | Security Appliances (Firewall)    | 99    |
            | Servers                           | 30    |
            | Office365 Users                   | 2     |
            | Crowdstrike Falcon Agents         | 2     |
            | Carbon Black Agents               | 2     |
            | Cortex XDR Agents                 | 2     |
            | Microsoft Defender Users          | 2     |
            | SentinelOne Agents                | 2     |
            | Sophos Intercept x EDR Agents     | 2     |

    Scenario Outline: [Price Calculator] Threat Respond - Cloud Services values
        Given User is on 'price calculator' page
        And User selects 'Threat Respond' product 
        When User inputs one quantity on 'Cloud Services' asset
        And User selects '<cloud_services>' checkbox
        And User confirm selection 
        Then The 'Cloud Services Users - <cloud_services>' name is listed with the '<value>' on Terms tab
        Examples: 
            | cloud_services    | value |
            | Cisco Duo         |   2   |
            | Cisco Umbrella    |   2   |
            | Google Workspace  |   2   |
            | Mimecast ESG      |   2   |
            | Okta              |   2   |
           
    Scenario Outline: [Price Calculator] Threat Remediate Essentials - Assets values
        Given User is on 'price calculator' page
        And User selects 'Threat Remediate' product 
        And User selects 'Essential' Plan
        When User inputs one quantity on the '<asset>'
        And User confirm selection 
        Then The '<asset>' name is listed with the '<value>' on Terms tab 
        Examples: 
            | asset                             | value |
            | Security Appliances (Firewall)    | 99    |
            | Servers                           | 30    |
            | Office365 Users                   | 2     |
            | Crowdstrike Falcon Agents         | 5     |
            | Carbon Black Agents               | 2     |
            | Cortex XDR Agents                 | 2     |
            | Microsoft Defender Users          | 2     |
            | SentinelOne Agents                | 2     |
            | Sophos Intercept x EDR Agents     | 2     |      

    Scenario Outline: [Price Calculator] Threat Remediate Premium - Add-ons values
        Given User is on 'price calculator' page 
        And User selects 'Threat Remediate' product         
        And User selects 'Premium' Plan
        When User inputs one quantity on the '<asset>'
        And User confirm selection 
        Then The '<asset>' name is listed with the '<value>' on Terms tab 
        Examples: 
            | asset                             | value |
            | Crowdstrike Falcon Agents         | 5     |            
            | Exposure Management Agents        | 4     |
            | Identity Threat Protection Users  | 3     |  

# Price Calculator - Error Cases              
    Scenario: [Price Calculator] ThreatRespond without assets selection
        Given User is on 'price calculator' page 
        And User selects 'Threat Respond' product  
        But User does not input any asset quantity   
        When User confirm selection
        Then An error message 'You must configure at least one Asset.' is displayed to user    

    Scenario Outline: [Price Calculator] Cloud Services without selecting checkboxes
        Given User is on 'price calculator' page 
        And User selects '<product>' product 
        And User input a 'Cloud Services' quantity
        But User does not select any cloud service vendor checkbox   
        When User confirm selection     
        Then An error message 'You must select one of the vendors related to Cloud Services Users.' is displayed to user          
        Examples:
            | product           |
            | Threat Respond    |
            | Threat Remediate  |          

    Scenario Outline: [Price Calculator] Select Cloud Services checkboxes without input quantity    
        Given User is on 'price calculator' page 
        And User selects '<product>' product 
        And User selects a cloud service vendor checkbox        
        But User does not input any 'Cloud Services' quantity   
        When User confirm selection     
        Then An error message 'You must configure the number of Cloud Services Users.' is displayed to user          
        Examples:
            | product           |
            | Threat Respond    |
            | Threat Remediate  |  

    Scenario Outline: [Price Calculator] Select Threat Remediate Premium without quantity on add-on assets
        Given User is on 'price calculator' page 
        And User selects 'Threat Remediate' product         
        And User selects 'Essential' plan
        And User select the '<asset>' add on
        But User does not input values on '<asset>'
        When User confirm selection 
        Then An error message '<error_message>' is displayed to user  
        Examples: 
            | asset                             | error_message                                                         |
            | Exposure Management Agents        | You must configure the number of Exposure Management agents.          |
            | Identity Threat Protection Users  | You must configure the number of Identity Threat Protection users.    |     

# Script CW-6646         
    Scenario Outline: [Billing] Script to update Threat Remediate Essentials values for crowdstrike falcon
        Given User has 'Threat Remediate' product with 'Crowdstrike' agents 
        But User has wrong price set on 'Crowdstrike' agent 
        When Update price script is run 
        Then Value for 'Crowdstrike' agents is updated to '$5.00'
        And Sum of all agents on subscription must be updated to 'Agents x $5.00'