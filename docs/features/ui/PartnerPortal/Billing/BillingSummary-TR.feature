Feature: Threat Respond - Billing Summary Page

Background: Subscription Setup and Navigation
    Given My account has a 'Threat Respond' subscription active
    And My account has '10' cloud service 'Cisco Duo' users
    And My account has '10' cloud service 'Cisco Umbrella' users
    And My account has '10' cloud service 'Google Workspace' users
    And My account has '10' cloud service 'Mimecast ESG' users
    And My account has '10' cloud service 'Okta' users
    And I am logged into the Partner Portal
    And I navigate to the Billing Summary page
    
  Scenario Outline: Billing Summary
    Given I load a 'month' billing cycle list
    And I find the 'Cloud Services' subscription
    And The subscription has '<payment_type>' payment term
    When I expand the 'Cloud Services' subscription
    Then I should see the 'Scope' with a value of '10'
    And I should see the 'Price' with a value of '<price_value>'
    Examples: 
        | payment_type | price_value | 
        | monthly      | 100.00      |
        | upfront      | 1000.00     |

  Scenario: Verify Monitored Assets
    Given I am on the Billing Summary page
    And I find the 'Cloud Services' subscription
    When I expand the 'Cloud Services' subscription
    Then I should see the 'Monitored Assets' list 
    And I should see the 'Asset info source' column
    And I should see the 'Type' column
    And I should see the 'Monitored Days' column
    And I should see the 'Price' column

  Scenario Outline: Verify Monitored Assets pricing for Each Product 
    Given I am on the Billing Summary page
    And I find the '<subscription_product>' subscription
    When I expand the '<subscription_product>' subscription
    Then I should see the 'Monitored Assets' list 
    And I should see the 'Asset info source' column with 'device' names
    And I should see the 'Type' column with the '<value>'
    And I should see the 'Monitored Days' column
    And I should see the 'Price' column with the respective '<unit_value>' multiplied by 'number' of users
    Examples: 
        | subscription_product |
        | Cisco Duo            |
        | Cisco Umbrella       |
        | Google Workspace     |
        | Google Audit         |
        | Mimecast             |
        | Okta                 |
        | Crowdstrike          |    
        | Sentinel One         |
        | Carbon Black         |
        | Cylance              |
        | Symantec EP          |
        | Cloud Connectors     |
        | Microsoft Defender   |
        | Microsoft Office365  |
        | Microsoft Entra Id   |            

  Scenario: Verify Billing Summary Page Loads Correctly
    Given I am logged into the Partner Portal
    When I navigate to the Billing Summary page
    Then I should see the 'Billing' header
    And I should see the 'Subscriber' filter list 
    And I should see the 'Billing Cycle' filter list 
    And I should see the 'Search' button 
    And I should see the 'Set Up Payment Method' button
    And I should see the 'View Billing History' button
    And I should see the 'Need Help?' button 
    And I should see a list of recent 'Subscriptions' payment status

  Scenario: Verify Billing Summary Scope Loads Correctly
    Given I am logged into the Partner Portal
    When I navigate to the Billing Summary page
    Then I should see the 'Billing' header
    And I should see the 'Scope' box 
    And I should see the 'Security Appliances' count
    And I should see the 'Network Appliances' count
    And I should see the 'Servers' count
    And I should see the 'Agents' count
    And I should see the 'Users' count
    And I should see the 'Workstations' count
    And I should see the 'Total amount' value

  Scenario: Verify Billing Summary listing Loads Correctly
    Given I am logged into the Partner Portal
    When I navigate to the Billing Summary page
    Then I should see the 'Billing' header
    And I should see the 'Company Name' column
    And I should see the 'Product' column
    And I should see the 'Started' column
    And I should see the 'Scope' column
    And I should see the 'Price' column

  Scenario: Verify Subscription Details
    Given I am on the Billing Summary page
    And I find the 'Cloud Services' subscription
    When I expand the 'Cloud Services' subscription
    Then I should see the subscription details including name, anniversary, contract, opt-out date, status and price details
    And I should see all 'Monitored Assets' and each asset with a price of '2.00'

## Partners available:
##  Azul Linhas Aéreas S.A (MOL-AzulLinhasA)
##  Colon Rollins TRX (Crowdstrike and Cloud-Connectorts)
## 1) Run the routine to add assets for Crowdstrike: https://qsgahlxvak.pzero.perimeter81.com/routine/subscription/billing_summary
## 2) In SSH of Partner Portal, run the command below to consolidate the billing values for Crowdstrike
##      drush billing-daily-consolidate {partner_id}
## 3) Check the Billing Summary if the value matches
##