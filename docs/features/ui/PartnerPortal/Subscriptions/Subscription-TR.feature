Feature: Threat Respond - Product Setup

Background: Pre-requisites to subscribe to products
    Given User is logged in as 'Partner' account 
    And User has a valid 'payment' method 
    And User is on 'Sales' page
    
# Subscription
    Scenario: [Happy Flow] ThreatRespond subscription creation and SOW update
        Given User clicks on '+subscription' button
        And User selects the 'Threat Respond' option 
        And User selects '<plan-time>'
        And User goes through every step on subscription
        When User confirms the payment method
        Then The 'subscription' was successfully created
        And The updated 'SOW' is sent to user
        Examples:
            | plan-time |
            | monthly   |                            
            | annual    |

    Scenario: ThreatRespond - Setup screen
        Given User clicks on '+subscription' button
        And User input a 'Company' name
        And User selected 'ThreatRespond' product
        Then The available '<threat-respond-services>' are loaded 
        And Each service has quantity 'input' box 
        Examples: ThreatRespond services
            | threat-respond-services        |
            | Security Appliances (Firewall) |
            | Servers                        |
            | Office365 Users                |
            | Crowdstrike Falcon Agents      |
            | Cloud Services Users           |  

    Scenario: ThreatRespond - Minimun Pricing
        Given User clicks on '+subscription' button
        And User input a 'Company' name
        And User selected 'ThreatRespond' product
        And User input only 'one' asset
        When User selects 'Monthly' plan 
        Then A Warning with message 'The monthly amount has been adjusted to comply with the minimum spend rule.' is displayed 
        And The 'items' are updated to reach the value of '$99/month'                  

# Price Calculator
    Scenario: [Price Calculator] ThreatRespond - price calculator
        Given User is on 'price calculator' screen 
        And User selected 'ThreatRespond' option 
        Then The available '<threat-respond-services>' are loaded 
        And Each service has quantity 'input' box 
        Examples: ThreatRespond services
            | threat-respond-services        |
            | Security Appliances (Firewall) |
            | Servers                        |
            | Office365 Users                |
            | Crowdstrike Falcon Agents      |
            | Cloud Services Users           |

    Scenario: [Price Calculator] ThreatRespond - Minimun Pricing
        Given User is on 'price calculator' screen 
        And User selected 'ThreatRespond' option
        And User input only 'one' asset
        When User selects 'Monthly' plan 
        Then A Warning with message 'The monthly amount has been adjusted to comply with the minimum spend rule.' is displayed 
        And The 'items' are updated to reach the value of '$99/month'              

# Billing Page    
    Scenario: [Billing] ThreatRespond - Minimun Pricing
        Given User is logged as 'Billing' role 
        And Goes to Billing Subscription page 
        And User clicks on '+subscription' button
        And User input a 'Company' name
        And User selected 'ThreatRespond' product
        And User input only 'one' asset
        When User selects 'Monthly' plan 
        Then A Warning with message 'The monthly amount has been adjusted to comply with the minimum spend rule.' is displayed 
        And The 'items' are updated to reach the value of '$99/month'         

   