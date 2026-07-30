Feature: Threat Remediate - Essential and Plus -  - Product Setup

Background: Pre-requisites to subscribe to products
    Given User is logged in as 'Partner' account 
    And User has a valid 'payment' method 
    And User is on 'Sales' page
    
# Subscription
    Scenario: [Happy Flow] ThreatRemediate subscription creation and SOW update
        Given User clicks on '+subscription' button
        And User selects the '<trx-plan>'
        And User selects the '<plan-time>'
        And User goes through every step on subscription
        When User confirms the payment method
        Then The 'subscription' was successfully created
        And The updated 'SOW' is sent to user
        Examples:
            | trx-plan  | plan-time |
            | Essential | monthly   |
            | Premium   | annual    |

    Scenario: ThreatRemediate - Essentials - Setup screen
        Given User clicks on '+subscription' button
        And User input a 'Company' name
        And User selected 'ThreatRemediate' product
        When User select 'Essential' on plan option bullet
        Then The available '<trx-services>' are loaded 
        And Each service has quantity 'input' box 
        Examples: Essentials TRX services
            | trx-services                   |
            | Security Appliances (Firewall) |
            | Servers                        |
            | Office365 Users                |
            | Crowdstrike Falcon Agents      |
            | Carbon Black Agents            |
            | Cortex XDR Agents              |
            | Microsoft Defender Users       |
            | SentinelOne Agents             |
            | Sophos Intercept x EDR Agents  |
            | Cloud Services Users           |

    Scenario: ThreatRemediate - Essentials - Setup screen add-ons
        Given User clicks on '+subscription' button
        And User input a 'Company' name
        And User selected 'ThreatRemediate' product
        When User select 'Essential' on plan option bullet
        Then There should be '<trx-add-ons>' loaded 
        And Each service has quantity 'input' box
        Examples: TRX addons
            | trx-add-ons                   |
            | Exposure Management           |         
            | Identity Threat Protection)   |

    Scenario: ThreatRemediate - Essentials - Setup screen add-ons not change to Premium
        Given User is on 'Assets' section on '+subscription' setup
        And User input quantity on 'trx-services'
        When User selects an '<trx-add-ons>' add-on
        Then The plan option bullet is changed to 'Essential'
        And The '<trx-add-on-field>' input quantity is appears
        Examples: TRX addons
            | trx-add-ons                   | trx-add-on-field                  |
            | Exposure Management           | None                              |
            | Identity Threat Protection    | Identity Threat Protection Users  |                

    Scenario: ThreatRemediate Essential automatic bundle change to Premium on setup
        Given User is on 'Assets' section on '+subscription' setup
        And User input quantity on 'trx-services'
        When User selects the 'Exposure Management' addon checkbox
        And User selects the 'Identity Threat Protection' addon checkbox
        Then The 'Identity Threat Protection Users' input quantity is appears         
        And The plan option bullet is changed to 'Premium'

    Scenario: ThreatRemediate Premium automatic bundle change to Essential on setup
        Given User is on 'Assets' section on '+subscription' setup
        And User selected 'Premium' on plan option bullet
        When User deselect the '<trx-add-on>' checkbox
        Then The plan option bullet is changed to 'Essential'  
        And The '<trx-add-on-field>' input quantity is hidden
        Examples: TRX addons
            | trx-add-ons                   | trx-add-on-field                  |
            | Exposure Management           | None                              |
            | Identity Threat Protection    | Identity Threat Protection Users  |          
    
    Scenario: ThreatRemediate - Premium - Setup screen
        Given User clicks on '+subscription' button
        And User input a 'Company' name
        And User selected 'ThreatRemediate' product
        When User select 'Premium' on plan option
        Then The available '<trx-premium-services>' are loaded 
        And Each service has quantity 'input' box  
        Examples: PRemium TRX services
            | trx-premium-services              |
            | Security Appliances (Firewall)    |
            | Servers                           |
            | Office365 Users                   |
            | Crowdstrike Falcon Agents         |
            | Carbon Black Agents               |
            | Cortex XDR Agents                 |
            | Microsoft Defender Users          |
            | SentinelOne Agents                |
            | Sophos Intercept x EDR Agents     |
            | Cloud Services Users              |
            | Exposure Management Agents        |
            | Identity Threat Protection Users  |            

    Scenario: ThreatRemediate - Minimun Pricing
        Given User clicks on '+subscription' button
        And User input a 'Company' name
        And User selected 'ThreatRespond' product
        And User selected '<trx-plan>' on plan option bullet        
        And User input only 'one' asset
        When User selects 'Monthly' plan 
        Then A Warning with message 'The monthly amount has been adjusted to comply with the minimum spend rule.' is displayed 
        And The 'items' are updated to reach the value of '$299/month'  
        Examples:
            | trx-plan  |
            | Essential |                            
            | Premium   | 

# Price Calculator
    Scenario: [Price Calculator] ThreatRemediate - Essentials - price calculator
        Given User is on 'price calculator' screen 
        And User selected 'ThreatRemediate' option 
        When User select 'Essential' on plan option bullet
        Then The available '<trx-services>' are loaded 
        And Each service has quantity 'input' box 
        Examples: Essentials TRX services
            | trx-services                   |
            | Security Appliances (Firewall) |
            | Servers                        |
            | Office365 Users                |
            | Crowdstrike Falcon Agents      |
            | Cloud Services Users           |

    Scenario: [Price Calculator] ThreatRemediate - Premium - price calculator
        Given User is on 'price calculator' screen 
        And User selected 'ThreatRemediate' option 
        When User select 'Premium' on plan option bullet
        Then The available '<trx-premium-services>' are loaded 
        And Each service has quantity 'input' box  
        Examples: PRemium TRX services
            | trx-premium-services                  |
            | Security Appliances (Firewall)        |
            | Servers                               |
            | Office365 Users                       |
            | Crowdstrike Falcon Agents             |
            | Cloud Services Users                  |   
            | Falcon Identity Users                 |        
            | ITP (Identity Threat Protection)      |   

    Scenario: [Price Calculator] ThreatRemediate Essential automatic bundle change to Premium on price calculator
        Given User is on 'price calculator' screen  
        And User selected 'ThreatRemediate' option 
        And User selected 'Essential' on plan option bullet
        And User input quantity on 'trx-services'
        When User input a quantity on 'ITP (Identity Threat Protection)'
        And User input a quantity on 'EDR (Endpoint Detection and Response)'
        Then The plan option bullet is changed to 'Premium'            

    Scenario: [Price Calculator] ThreatRemediate Premium automatic bundle change to Essential on setup
        Given User is on 'price calculator' screen  
        And User selected 'ThreatRemediate' option 
        And User selected 'Premium' on plan option bullet
        When User remove a quantity on '<trx-add-on>' field 
        Then The plan option bullet is changed to 'Essential'  
        Examples: TRX addons
            | trx-add-ons                           |
            | EDR (Endpoint Detection and Response) |         
            | ITP (Identity Threat Protection)      |  

    Scenario: [Price Calculator] ThreatRemediate - Minimun Pricing
        Given User is on 'price calculator' screen  
        And User selected 'ThreatRemediate' option 
        And User selected '<trx-plan>' on plan option bullet        
        And User input only 'one' asset
        When User selects 'Monthly' plan 
        Then A Warning with message 'The monthly amount has been adjusted to comply with the minimum spend rule.' is displayed 
        And The 'items' are updated to reach the value of '$299/month'  
        Examples:
            | trx-plan  |
            | Essential |                            
            | Premium   |                      

# Billing
    Scenario: [Billing] ThreatRemediate - Essentials - Setup screen
        Given User is logged as 'Billing' role 
        And Goes to Billing Subscription page 
        And User clicks on '+subscription' button
        And User input a 'Company' name
        And User selected 'ThreatRemediate' product
        When User select 'Essential' on plan option bullet
        Then The available '<trx-services>' are loaded 
        And Each service has quantity 'input' box 
        Examples: Essentials TRX services
            | trx-services                   |
            | Security Appliances (Firewall) |
            | Servers                        |
            | Office365 Users                |
            | Crowdstrike Falcon Agents      |
            | Carbon Black Agents            |
            | Cortex XDR Agents              |
            | Microsoft Defender Users       |
            | SentinelOne Agents             |
            | Sophos Intercept x EDR Agents  |
            | Cloud Services Users           |

    Scenario: [Billing] ThreatRemediate - Essentials - Setup screen add-ons
        Given User is logged as 'Billing' role 
        And Goes to Billing Subscription page 
        And User clicks on '+subscription' button
        And User is on 'Assets' section on '+subscription' setup
        When User select 'Essential' on plan option bullet
        Then There should be '<trx-add-ons>' loaded 
        And Each service has quantity 'input' box
        Examples: TRX addons
            | trx-add-ons                   |
            | Identity Threat Protection)   |

    Scenario: [Billing] ThreatRemediate - Essentials - Setup screen add-ons not change to Premium
        Given User is logged as 'Billing' role 
        And Goes to Billing Subscription page 
        And User clicks on '+subscription' button
        And User is on 'Assets' section on '+subscription' setup
        And User selected 'Essential' on plan option bullet
        And User input quantity on 'trx-services'
        When User selects an '<trx-add-ons>' add-on
        Then The plan option bullet is changed to 'Essential'
        And The '<trx-add-on-field>' input quantity is appears
        Examples: TRX addons
            | trx-add-ons                   | trx-add-on-field                  |
            | Exposure Management           | None                              |
            | Identity Threat Protection    | Identity Threat Protection Users  |                

    Scenario: [Billing] ThreatRemediate Essential automatic bundle change to Premium on setup
        Given User is logged as 'Billing' role 
        And Goes to Billing Subscription page 
        And User clicks on '+subscription' button
        And User is on 'Assets' section on '+subscription' setup
        And User selected 'Essential' on plan option bullet
        When User selects the 'Exposure Management' addon checkbox
        And User selects the 'Identity Threat Protection' addon checkbox
        Then The 'Exposure Management Agents' input quantity is appears
        And The 'Identity Threat Protection Users' input quantity is appears         
        Then The plan option bullet is changed to 'Premium'

    Scenario: [Billing] ThreatRemediate Premium automatic bundle change to Essential on setup
        Given User is logged as 'Billing' role 
        And Goes to Billing Subscription page 
        And User clicks on '+subscription' button
        And User is on 'Assets' section on '+subscription' setup
        And User selected 'Premium' on plan option bullet
        When User deselect the '<trx-add-on>' checkbox
        Then The plan option bullet is changed to 'Essential'  
        And The '<trx-add-on-field>' input quantity is hidden
        Examples: TRX addons
            | trx-add-ons                   | trx-add-on-field                  |
            | Exposure Management           | Exposure Management Agents        |
            | Identity Threat Protection    | Identity Threat Protection Users  |          
    
    Scenario: [Billing] ThreatRemediate - Premium - Setup screen
        Given User is logged as 'Billing' role 
        And Goes to Billing Subscription page 
        And User clicks on '+subscription' button
        And User is on 'Assets' section on '+subscription' setup
        When User select 'Premium' on plan option
        Then The available '<trx-premium-services>' are loaded 
        And Each service has quantity 'input' box  
        Examples: PRemium TRX services
            | trx-premium-services              |
            | Security Appliances (Firewall)    |
            | Servers                           |
            | Office365 Users                   |
            | Crowdstrike Falcon Agents         |
            | Carbon Black Agents               |
            | Cortex XDR Agents                 |
            | Microsoft Defender Users          |
            | SentinelOne Agents                |
            | Sophos Intercept x EDR Agents     |
            | Cloud Services Users              |
            | Exposure Management Agents        |
            | Identity Threat Protection Users  |            

    Scenario: [Billing] ThreatRemediate - Minimun Pricing
        Given User is logged as 'Billing' role 
        And Goes to Billing Subscription page 
        And User clicks on '+subscription' button
        And User is on 'Assets' section on '+subscription' setup
        And User selected '<trx-plan>' on plan option bullet        
        And User input only 'one' asset
        When User selects 'Monthly' plan 
        Then A Warning with message 'The monthly amount has been adjusted to comply with the minimum spend rule.' is displayed 
        And The 'items' are updated to reach the value of '$299/month'  
        Examples:
            | trx-plan  |
            | Essential |                            
            | Premium   | 