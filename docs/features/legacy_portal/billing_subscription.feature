@legacy_portal
Feature: Billing & Subscription
  Covers subscription creation and gating by partner stage, tiered pricing (entry level through
  platinum), contract lifecycle stages, trial account limits, term discounts (monthly vs annual),
  and QuickBooks Online billing synchronization for the Vijilan Partner Portal.

  # ---------------------------------------------------------------------------
  # Background used by most scenarios that require an authenticated session
  # ---------------------------------------------------------------------------
  Background: Partner Portal authentication
    Given I am logged into the Partner Portal

  # ===========================================================================
  # SUBSCRIPTION CREATION — partner stage gating (partner_rule_5)
  # ===========================================================================

  @regression @happy_flow
  Scenario: Approved partner creates a subscription without limit
    Given I am logged in as a partner with stage "approved"
    And I have a valid payment method on file
    When I navigate to the Sales page
    And I click the "+ Subscription" button
    And I complete all subscription steps for a "ThreatRespond" product
    And I confirm the payment method
    Then the subscription is created successfully
    And an updated SOW document is sent to the partner email

  @regression @happy_flow
  Scenario: Active partner creates a subscription without limit
    Given I am logged in as a partner with stage "active"
    And I have a valid payment method on file
    When I navigate to the Sales page
    And I click the "+ Subscription" button
    And I complete all subscription steps for a "ThreatRespond" product
    And I confirm the payment method
    Then the subscription is created successfully

  @regression @happy_flow
  Scenario: Trial partner creates exactly one QA subscription
    Given I am logged in as a partner with stage "trial"
    And I have no existing subscriptions
    When I navigate to the Sales page
    And I click the "+ Subscription" button
    And I complete all subscription steps for a "QA" product
    And I confirm the payment method
    Then the subscription is created successfully
    And the subscription type is "QA"

  @regression @unhappy_flow
  Scenario: Trial partner is blocked from creating a second subscription
    Given I am logged in as a partner with stage "trial"
    And I already have 1 active subscription
    When I navigate to the Sales page
    And I click the "+ Subscription" button
    Then I see the error message "Trial limited to QA subscriptions only"
    And no new subscription is created

  @regression @unhappy_flow @edge_case
  Scenario Outline: Partners in non-active stages cannot create subscriptions
    Given I am logged in as a partner with stage "<stage>"
    When I navigate to the Sales page
    And I attempt to create a new subscription
    Then I see the error message "Account must be active to create subscriptions"
    And no new subscription is created
    Examples:
      | stage               |
      | waiting_validation  |
      | msa_signature       |
      | waiting_verification|
      | denied              |
      | canceled            |

  # ===========================================================================
  # SUBSCRIPTION CREATION — minimum spend enforcement
  # ===========================================================================

  @regression @happy_flow
  Scenario: Subscription creation respects minimum monthly spend rule
    Given I am logged in as a partner with stage "approved"
    And I have a valid payment method on file
    When I navigate to the Sales page
    And I click the "+ Subscription" button
    And I select the "ThreatRespond" product
    And I enter only "1" asset across all service types
    And I select the "Monthly" payment plan
    Then a warning message "The monthly amount has been adjusted to comply with the minimum spend rule." is displayed
    And the total is adjusted to the minimum of "$99/month"

  @regression @happy_flow
  Scenario: Annual payment plan displays correct discounted price
    Given I am logged in as a partner with stage "approved"
    And I have a valid payment method on file
    When I navigate to the Sales page
    And I click the "+ Subscription" button
    And I select the "ThreatRespond" product
    And I enter a quantity of assets across all service types
    And I select the "Annual" payment plan
    Then the price shown reflects the annual prepayment discount
    And the price is lower than the equivalent monthly total

  # ===========================================================================
  # TIERED PRICING — partnership level calculation (partner_rule_3, partner_rule_20)
  # ===========================================================================

  @regression @happy_flow
  Scenario Outline: Partnership tier is calculated from qualifying device count
    Given I am logged in as a partner with stage "approved"
    And the partner has "<device_count>" qualifying devices of types "Network Appliance", "Security Appliance", or "Server"
    When I view the partner account details
    Then the partnership level is displayed as "<tier>"
    Examples:
      | device_count | tier        |
      | 1            | Entry Level |
      | 2            | Entry Level |
      | 3            | Bronze      |
      | 4            | Bronze      |
      | 5            | Silver      |
      | 9            | Silver      |
      | 10           | Gold        |
      | 19           | Gold        |
      | 20           | Platinum    |
      | 50           | Platinum    |

  @regression @edge_case
  Scenario: Partner with exactly 10 qualifying devices is assigned Gold tier not Silver
    Given I am logged in as a partner with stage "approved"
    And the partner has exactly "10" qualifying devices of types "Network Appliance", "Security Appliance", or "Server"
    When I view the partner account details
    Then the partnership level is displayed as "Gold"
    And the partnership level is not displayed as "Silver"

  @regression @unhappy_flow
  Scenario: Agents and Workstations do not count toward partnership tier
    Given I am logged in as a partner with stage "approved"
    And the partner has "50" devices of type "Agent" and "50" devices of type "Workstation"
    And the partner has "0" qualifying devices of types "Network Appliance", "Security Appliance", or "Server"
    When I view the partner account details
    Then no partnership tier is assigned

  # ===========================================================================
  # CONTRACT LIFECYCLE — stages (partner_rule_4, Subscription-Status)
  # ===========================================================================

  @regression @happy_flow
  Scenario Outline: Subscription status transitions through the standard lifecycle
    Given I am logged in as a Vijilan user
    And there is a subscription with status "<initial_status>"
    When I click the action button on the subscription
    And I approve the transition
    Then the subscription status changes to "<final_status>"
    Examples:
      | initial_status | final_status |
      | new            | onboarding   |
      | onboarding     | qa           |
      | qa             | review       |
      | review         | ongoing      |

  @regression @happy_flow
  Scenario Outline: QA status can be approved or rejected
    Given I am logged in as a Vijilan user
    And there is a subscription with status "qa"
    When I click the action button on the subscription
    And I select "<option>" for the transition
    Then the subscription status changes to "<final_status>"
    Examples:
      | option  | final_status |
      | approve | review       |
      | reject  | onboarding   |

  @regression @happy_flow
  Scenario Outline: Change request status can be approved or rejected
    Given I am logged in as a Vijilan user
    And there is a subscription with status "change_request"
    When I click the action button on the subscription
    And I select "<option>" for the transition
    Then the subscription status changes to "<final_status>"
    Examples:
      | option  | final_status |
      | approve | review       |
      | reject  | qa           |

  @regression @happy_flow
  Scenario Outline: Cancel request status can be approved or cancelled
    Given I am logged in as a Vijilan user
    And there is a subscription with status "cancel_request"
    When I click the cancel button on the subscription
    And I select "<option>" for the transition
    Then the subscription status changes to "<final_status>"
    Examples:
      | option  | final_status   |
      | approve | cancelled      |
      | cancel  | cancel_request |

  @regression @unhappy_flow
  Scenario: Subscription in a terminal stage is excluded from active subscription count
    Given I am logged in as a Vijilan user
    And a partner has subscriptions with the following statuses: "expired", "canceling", "canceled", "cancel_error", "deleted", "cancel_request"
    When the system evaluates the active subscription count for the partner
    Then none of those subscriptions are counted as active

  @regression @edge_case
  Scenario: A subscription stuck in cancel_error does not block partner cancellation
    Given I am logged in as a Vijilan user
    And a partner has one subscription with status "cancel_error" and no other active subscriptions
    When I attempt to cancel the partner account
    Then the cancellation form is presented without a blocking warning

  # ===========================================================================
  # TRIAL LIMITS (partner_rule_5, keycloak_auth_rule_2)
  # ===========================================================================

  @regression @happy_flow
  Scenario: Trial partner user is redirected to MSA signature page after login when MSA is unsigned
    Given a user with role "partner_trial" has no active MSA signature on record
    When the user completes SSO login
    Then the user is redirected to the MSA signature page
    And the session destination is set to "partner/msa_signature"

  @regression @happy_flow
  Scenario: Trial partner user proceeds normally after signing MSA
    Given a user with role "partner_trial" has a valid MSA signature with status "1"
    When the user completes SSO login
    Then the user proceeds to the intended portal destination
    And is not redirected to the MSA signature page

  @regression @unhappy_flow
  Scenario: Trial partner with MSA signature status other than 1 is treated as unsigned
    Given a user with role "partner_trial" has an MSA signature record with status "0"
    When the user completes SSO login
    Then the user is redirected to the MSA signature page

  @regression @edge_case
  Scenario: MSA signature check is skipped when session has no partnerID
    Given a user with role "partner_trial" has no partnerID in their session data
    And the user has no active MSA signature on record
    When the user completes SSO login
    Then the MSA signature check is not triggered
    And the user is not redirected to the MSA signature page

  @regression @unhappy_flow
  Scenario: Add User button is not shown for trial partners
    Given I am logged in as a partner with stage "trial"
    When I navigate to the partner detail page
    Then the "Add User" button is not displayed

  @regression @happy_flow
  Scenario: Add User button is shown for approved partners
    Given I am logged in as a partner with stage "approved"
    When I navigate to the partner detail page
    Then the "Add User" button is displayed

  # ===========================================================================
  # TERM DISCOUNTS — monthly vs annual (Billing Summary)
  # ===========================================================================

  @regression @happy_flow
  Scenario Outline: Billing summary shows correct price for payment term type
    Given I am logged in as a partner with an active "ThreatRespond" subscription
    And the subscription has a "<payment_type>" payment term
    When I navigate to the Billing Summary page
    And I load the current month billing cycle
    And I expand the subscription row
    Then the Price column shows "<price_value>"
    Examples:
      | payment_type | price_value |
      | monthly      | 100.00      |
      | upfront      | 1000.00     |

  @regression @happy_flow
  Scenario: Billing Summary page displays all required UI elements
    When I navigate to the Billing Summary page
    Then I see the "Billing" header
    And I see the "Subscriber" filter list
    And I see the "Billing Cycle" filter list
    And I see the "Search" button
    And I see the "Set Up Payment Method" button
    And I see the "View Billing History" button
    And I see the "Need Help?" button
    And I see a list of recent subscription payment statuses

  @regression @happy_flow
  Scenario: Billing Summary scope box displays all asset type counts
    When I navigate to the Billing Summary page
    Then I see the "Scope" box
    And I see a count for "Security Appliances"
    And I see a count for "Network Appliances"
    And I see a count for "Servers"
    And I see a count for "Agents"
    And I see a count for "Users"
    And I see a count for "Workstations"
    And I see the total amount value

  @regression @happy_flow
  Scenario: Billing Summary listing displays all required columns
    When I navigate to the Billing Summary page
    Then I see the "Company Name" column
    And I see the "Product" column
    And I see the "Started" column
    And I see the "Scope" column
    And I see the "Price" column

  @regression @happy_flow
  Scenario: Billing Summary monitored assets panel shows all required columns
    Given I am logged in as a partner with an active subscription
    When I navigate to the Billing Summary page
    And I expand a subscription row
    Then I see the "Monitored Assets" list
    And I see the "Asset info source" column
    And I see the "Type" column
    And I see the "Monitored Days" column
    And I see the "Price" column

  @regression @happy_flow
  Scenario Outline: Monitored assets pricing is correct per product type
    Given I am logged in as a partner with an active "<subscription_product>" subscription
    When I navigate to the Billing Summary page
    And I expand the "<subscription_product>" subscription row
    Then I see the "Monitored Assets" list with device names in "Asset info source"
    And the "Type" column matches the product type
    And the "Price" column reflects the unit price multiplied by the number of monitored assets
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

  # ===========================================================================
  # QUICKBOOKS ONLINE BILLING (my_account_partner_integration_2,
  #   my_account_partner_integration_3, partner_rule_41, partner_rule_46)
  # ===========================================================================

  @regression @happy_flow @integration
  Scenario: QBO customer record is updated after partner profile save when QBO ID exists
    Given I am logged in as an admin or "vijilan_bills" user
    And the partner has an existing QBO customer ID
    And the QBO customer record is found in QuickBooks Online
    When the partner profile is saved with updated billing contact details
    Then the QBO customer record is updated with the new billing contact and address

  @regression @happy_flow @integration
  Scenario: New QBO customer record is created when partner has no QBO ID
    Given I am logged in as an admin or "vijilan_bills" user
    And the partner has no QBO customer ID
    When the partner profile is saved
    Then a new QBO customer record is created in QuickBooks Online
    And the returned QBO customer ID is saved back to the partner record

  @regression @unhappy_flow @integration
  Scenario: QBO customer ID is not saved when QBO API returns a failure
    Given I am logged in as an admin or "vijilan_bills" user
    And the partner has no QBO customer ID
    And the QBO API is configured to return a failure response
    When the partner profile is saved
    Then no QBO customer ID is stored in the partner record
    And the partner remains unlinked from QuickBooks Online

  @regression @edge_case @integration
  Scenario: Duplicate QBO customer may be created when QBO ID exists but record is not found
    Given I am logged in as an admin or "vijilan_bills" user
    And the partner has an existing QBO customer ID
    And the QBO customer record is not found in QuickBooks Online
    When the partner profile is saved
    Then a new QBO customer record is created in QuickBooks Online
    And the system does not deduplicate against the previous QBO ID

  @regression @happy_flow @integration
  Scenario: QBO customer DisplayName is formed using partner name and prefix
    Given a partner with name "Acme Corp" and prefix "ACM"
    When the QBO customer record is created or updated
    Then the QBO DisplayName is "Acme Corp - ACM"

  @regression @unhappy_flow @integration
  Scenario Outline: QBO DisplayName is malformed when partner name or prefix is empty
    Given a partner with name "<partner_name>" and prefix "<prefix>"
    When the QBO customer record is created or updated
    Then the QBO DisplayName is "<expected_display_name>"
    Examples:
      | partner_name | prefix | expected_display_name |
      |              | ACM    |  - ACM                |
      | Acme Corp    |        | Acme Corp -           |

  @regression @happy_flow
  Scenario: QBO payment status and integration icons are visible to billing roles
    Given I am logged in as a user with the "vijilan_bills" role
    When I navigate to the partner list page
    Then I see the QuickBooks integration icon for each partner
    And I see the QBO credit card payment status icons

  @regression @unhappy_flow
  Scenario: QBO payment status is not visible to non-billing Vijilan roles
    Given I am logged in as a user with the "vijilan_sales" role
    When I navigate to the partner list page
    Then I do not see the QuickBooks integration icon
    And I do not see the QBO payment status information

  @regression @happy_flow
  Scenario: Admin user can follow the QBO customer profile link to the correct QBO account
    Given I am logged in as an admin user
    And the partner has an existing QBO customer ID
    When I click the QBO customer profile link for the partner
    Then I am redirected to the QuickBooks Online customer record for that partner

  # ===========================================================================
  # PARTNER CONTRACT TERM — auto-set on creation (partner_rule_6)
  # ===========================================================================

  @regression @happy_flow
  Scenario: Contract end date is automatically set to one year from creation date
    Given I am logged in as a Vijilan staff user
    When I create a new partner record
    Then the contract start date is set to today's date
    And the contract end date is set to exactly one year from today

  @regression @edge_case
  Scenario: No custom contract term can be set at partner creation time
    Given I am logged in as a Vijilan staff user
    When I create a new partner record
    Then there is no field available to override the default one-year contract term

  # ===========================================================================
  # PARTNER CANCELLATION GATING (partner_rule_9)
  # ===========================================================================

  @regression @unhappy_flow
  Scenario: Partner cancellation is blocked when active subscriptions exist
    Given I am logged in as a Vijilan staff user
    And the partner has at least one active subscription
    When I navigate to the partner cancellation form
    Then a warning message is displayed indicating active subscriptions must be resolved first
    And the cancellation form cannot be submitted

  @regression @happy_flow
  Scenario: Partner cancellation proceeds when all subscriptions are in terminal stages
    Given I am logged in as a Vijilan staff user
    And the partner has no active subscriptions
    When I navigate to the partner cancellation form
    And I enter a cancellation reason of at least 5 characters
    And I submit the form
    Then the partner stage is changed to "canceled"
    And all associated users are assigned the "partner_denied" role
    And the cancellation reason is recorded in the partner history log

  @regression @unhappy_flow
  Scenario: Cancellation reason shorter than 5 characters is rejected
    Given I am logged in as a Vijilan staff user
    And the partner has no active subscriptions
    When I navigate to the partner cancellation form
    And I enter a cancellation reason of fewer than 5 characters
    And I submit the form
    Then I see the error message "The reason to cancellation must be longer than 5 characters"
    And the partner is not canceled

  # ===========================================================================
  # CSV EXPORT — billing columns gated by role (partner_rule_42)
  # ===========================================================================

  @regression @happy_flow
  Scenario: Billing roles see QBO and HubSpot columns in CSV export
    Given I am logged in as a user with the "vijilan_bills" role
    When I export the partner list as CSV
    Then the CSV includes the "QBO Status" column
    And the CSV includes the "HubSpot ID" column
    And the CSV includes the "Employee Count" column
    And the CSV includes the "Company Owner" column
    And the CSV includes the "Domain" column

  @regression @unhappy_flow
  Scenario: Non-billing roles see only standard columns in CSV export
    Given I am logged in as a user with the "vijilan_sales" role
    When I export the partner list as CSV
    Then the CSV does not include the "QBO Status" column
    And the CSV does not include the "HubSpot ID" column
    And the CSV contains only the standard partner columns

  # ===========================================================================
  # PRICE CALCULATOR (Subscription-TR)
  # ===========================================================================

  @regression @happy_flow
  Scenario: Price calculator loads ThreatRespond service types with quantity inputs
    Given I am on the Price Calculator screen
    When I select the "ThreatRespond" product option
    Then the following service types are displayed with quantity input fields:
      | service_type                   |
      | Security Appliances (Firewall) |
      | Servers                        |
      | Office365 Users                |
      | Crowdstrike Falcon Agents      |
      | Cloud Services Users           |

  @regression @happy_flow
  Scenario: Price calculator enforces minimum monthly spend
    Given I am on the Price Calculator screen
    And I select the "ThreatRespond" product option
    And I enter only "1" asset across all service types
    When I select the "Monthly" payment plan
    Then a warning message "The monthly amount has been adjusted to comply with the minimum spend rule." is displayed
    And the price is adjusted to the minimum of "$99/month"

  @regression @happy_flow
  Scenario: Annual prepayment discount is applied in price calculator
    Given I am on the Price Calculator screen
    And I have entered a service quantity
    When I click the "Annual Prepayment" toggle
    Then the Annual Discount is added to the Quote Summary
    And the total reflects the discounted annual amount
