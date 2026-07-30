Feature: Threat Remediate - Billing Summary Page

Background: Subscription Setup and Navigation
    Given My account has a 'Threat Remediate(TRX) - Premium' subscription active
    And My account has '10' addons 'Identity Threat Protection' users
    And My account has '10' service 'Crowdstrike Falcon Agents' users
    And My account has '10' addons 'Exposure Managements' users
    And I am logged into the Partner Portal
    And I navigate to the Billing Summary page
    
  Scenario Outline: Billing Summary
    Given I load a 'month' billing cycle list
    And I find the 'Threat Remediate(TRX) - Crowdstrike' subscription
    And The subscription has '<payment_type>' payment term
    When I expand the 'Threat Remediate(TRX) - Crowdstrike' subscription
    Then I should see the 'Scope' with a value of '10'
    And I should see the 'Crowdstrike Falcon Agents' users with a value of '10'
    And I should see the 'Identity Threat Protection' users with a value of '10'
    And I should see the 'Exposure Management' users with a value of '10'
    And I should see the 'Price' with a value of '<price_value>'
    Examples: 
        | payment_type | price_value | 
        | monthly      | 130.00      |
        | upfront      | 1170.00     |

  Scenario Outline: Verify Monitored Assets pricing for Each Product 
    Given I am on the Billing Summary page
    And I find the 'Threat Remediate(TRX) - Crowdstrike' subscription
    When I expand the 'Threat Remediate(TRX) - Crowdstrike' subscription
    Then I should see the 'Monitored Assets' list 
    And I should see the 'Asset info source' column with 'device' names
    And I should see the 'Type' column with the '<value>'
    And I should see the 'Monitored Days' column
    And I should see the 'Price' column with the respective '<unit_value>' multiplied by 'number' of users
    Examples: 
        | subscription_product       |
        | Crowdstrike Falcon Agents  |
        | Identity Threat Protection |
        | Exposure Management        |

## Standalone Products on Billing
  Scenario Outline: TRX Subscription with only one service
    Given I have a 'Threat Remediate' Subscription with only '<service_name>' service active
    And I am on the 'Billing Summary' page
    And I load a 'month' billing cycle list
    And I find the 'Threat Remediate' subscription
    When I expand the 'Threat Remediate' subscription
    Then I should see the '<service_name>' users with its respective 'price'
    And The 'initial_scope' should be the same as set in 'Subscription' users
    Examples: 
        | service_name                | 
        | Crowdstrike Falcon Agents   |
        | Identity Thrteat Protection |
        | Exposure Management         |

## Partners available:
##  Azul Linhas Aéreas S.A (MOL-AzulLinhasA)
##  Colon Rollins TRX (Crowdstrike and Cloud-Connectorts)
## 1) Run the routine to add assets for Crowdstrike: https://qsgahlxvak.pzero.perimeter81.com/routine/subscription/billing_summary
## 2) In SSH of Partner Portal, run the command below to consolidate the billing values for Crowdstrike
##      drush billing-daily-consolidate {partner_id}
## 3) Check the Billing Summary if the value matches
##        