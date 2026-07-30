Feature: Become a Partner - Subscription Trial limitation page
  As a Partner on Trial
  I want to set up payment method
  So that I can use all vijilan services

Background: 
  Given User is a 'Partner' on 'Trial' status
  And User is logged in 'Partner Portal'

    Scenario: Trial Limitation page Payment placeholders
      Given User is on Portal 'Sales' Page
      And User already have a 'Subscription'
      When User clicks on '+subscription' button
      Then User is redirected to 'Trial Account Limitation' Page
      And Configure payment method button should be displayed
      And Back button should not be displayed

    Scenario: Configure payment method page
      Given User is on Portal 'Sales' Page
      And User already have a 'Subscription'
      And User is on 'Trial Account Limitation' Page
      When User clicks on 'Configure payment method' button
      Then User is redirected to 'Configure payment' Page

    Scenario: Trial Limitation page text 
      Given User is on Portal 'Sales' Page
      And User already have a 'Subscription'
      When User clicks on '+subscription' button
      Then User is redirected to 'Trial Account Limitation' Page
      And Header text message is 'Start a subscription'
      And The content 1st line message is 'Trial Account Limitation' with warning sign
      And The content 2nd line message is 'Trial account limited to one subscription. Contact support to upgrade.'
      And The content 3rd line message is 'To create unlimited production subscriptions, please contact our sales team at sales@vijilan.com'
      And The header text on payment box is 'PLease, configure a payment method!'
      And The text on payment box is 'Your credit card will not be charged. You have 30 days to cancel the service without any fees'
      And The text on button is 'Configure payment method now ->'

    Scenario: Subscription Page placeholders for Trial Partner on Service step
      Given User doesn't have any 'Subscriptions' 
      And User is on 'Start New Subscription' page
      And User has fulfilled the 'Company' step
      When User clicks on 'Next'
      Then User goes to the 'Service' step
      And The 'recommended' text above 'ThreatRespond' was removed 
      And The 'ThreatRemediate' selection 'button' is locked
      And The 'ThreatRemediate' selection 'button' is not clickable
      And The 'ThreatRemediate' selection 'button' has a tooltip 'Available only for Paid Subscription'

    Scenario: Subscription Page placeholders for Trial Partner that has payment method configured on Service Step
      Given User is on 'Start New Subscription' page
      And User has setup the 'Payment' method
      And User has fulfilled the 'Company' step
      When User clicks on 'Next'
      Then User goes to the 'Service' step
      And The 'ThreatRespond' has a 'recommended' text above
      And The 'ThreatRespond' selection 'button' is clickable
      And The 'ThreatRemediate' selection 'button' is clickable 

    Scenario: Avalilable Assets selection for Trial Partner on Start New Subscription
      Given User doesn't have any 'Subscriptions'
      And User is on 'Start New Subscription' page
      And User has fulfilled the 'Service' step
      When User clicks on 'Next'
      Then User goes to the 'Asset' step
      And The 'Office365 Users' option is available to input
      And The 'Cloud Services Users' option is available to input
      And The 'Microsoft Defender Users' option is available to input

    Scenario: Unavailable Assets selection for Trial Partner on Start New Subscription
      Given User doesn't have any 'Subscriptions'
      And User is on 'Start New Subscription' page
      And User has fulfilled the 'Service' step
      When User clicks on 'Next'
      Then User goes to the 'Asset' step
      And The 'Security Appliances (Firewall)' option is disabled to input
      And The 'Servers' option is disabled to input
      And The 'Crowdstrike Falcon Agents' option is disabled to input
      And The 'Carbon Black Agents' option is disabled to input            
      And The 'Cortex XDR Agents' option is disabled to input
      And The 'Sentinel One Agents' option is disabled to input                        
      And The 'Sophos INtercept x EDR Agents' option is disabled to input

