@legacy_portal
Feature: Asset and Device Management
  As a Vijilan partner or Vijilan staff member
  I want to manage assets, devices, endpoint agents, and collectors
  So that partnership tiers are accurately calculated and device inventories reflect the correct security posture

  # ---------------------------------------------------------------------------
  # PARTNERSHIP TIER CALCULATION — qualifying asset types
  # ---------------------------------------------------------------------------

  @regression @happy_flow
  Scenario Outline: Partnership tier is assigned based on qualifying device count
    Given the partner is in "approved" stage
    And the partner has <qualifying_count> assets of qualifying types
    When the partnership level is calculated
    Then the partner tier should be "<expected_tier>"

    Examples:
      | qualifying_count | expected_tier |
      | 0                | none          |
      | 1                | entry level   |
      | 2                | entry level   |
      | 3                | bronze        |
      | 4                | bronze        |
      | 5                | silver        |
      | 9                | silver        |
      | 10               | gold          |
      | 19               | gold          |
      | 20               | platinum      |
      | 50               | platinum      |

  @regression @happy_flow
  Scenario: Network Appliance counts toward partnership tier
    Given the partner has 1 asset of type "Network Appliance"
    And the partner has no other qualifying assets
    When the partnership level is calculated
    Then the partner tier should be "entry level"

  @regression @happy_flow
  Scenario: Security Appliance counts toward partnership tier
    Given the partner has 1 asset of type "Security Appliance"
    And the partner has no other qualifying assets
    When the partnership level is calculated
    Then the partner tier should be "entry level"

  @regression @happy_flow
  Scenario: Server counts toward partnership tier
    Given the partner has 1 asset of type "Server"
    And the partner has no other qualifying assets
    When the partnership level is calculated
    Then the partner tier should be "entry level"

  @regression @unhappy_flow
  Scenario: Agent assets do not count toward partnership tier
    Given the partner has 25 assets of type "Agent"
    And the partner has no assets of types "Network Appliance", "Security Appliance", or "Server"
    When the partnership level is calculated
    Then the partner tier should be "none"

  @regression @unhappy_flow
  Scenario: Workstation assets do not count toward partnership tier
    Given the partner has 25 assets of type "Workstation"
    And the partner has no assets of types "Network Appliance", "Security Appliance", or "Server"
    When the partnership level is calculated
    Then the partner tier should be "none"

  @regression @unhappy_flow
  Scenario: User assets do not count toward partnership tier
    Given the partner has 25 assets of type "User"
    And the partner has no assets of types "Network Appliance", "Security Appliance", or "Server"
    When the partnership level is calculated
    Then the partner tier should be "none"

  @regression @edge_case
  Scenario: Exactly 10 qualifying devices results in gold tier, not silver
    Given the partner has exactly 10 assets of qualifying types
    When the partnership level is calculated
    Then the partner tier should be "gold"
    And the partner tier should not be "silver"

  @regression @edge_case
  Scenario: Mixed qualifying and non-qualifying asset types — only qualifying types counted
    Given the partner has 3 assets of type "Network Appliance"
    And the partner has 2 assets of type "Security Appliance"
    And the partner has 20 assets of type "Workstation"
    And the partner has 50 assets of type "Agent"
    When the partnership level is calculated
    Then the partner tier should be "bronze"
    And the qualifying device count used should be 5

  @regression @edge_case
  Scenario: Asset type names are matched exactly for tier calculation
    Given the partner has an asset with type name "network appliance" in lowercase
    When the partnership level is calculated
    Then that asset should not count toward the partnership tier

  # ---------------------------------------------------------------------------
  # SUBSCRIPTION GATING BY PARTNER STAGE
  # ---------------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Approved partner can create unlimited subscriptions
    Given the partner is in "approved" stage
    When the partner attempts to create a new subscription
    Then the subscription creation should succeed
    And there should be no limit on further subscription creation

  @regression @happy_flow
  Scenario: Active partner can create unlimited subscriptions
    Given the partner is in "active" stage
    When the partner attempts to create a new subscription
    Then the subscription creation should succeed

  @regression @happy_flow
  Scenario: Trial partner can create exactly one QA subscription
    Given the partner is in "trial" stage
    And the partner has no existing subscriptions
    When the partner attempts to create a QA subscription
    Then the subscription creation should succeed

  @regression @unhappy_flow
  Scenario: Trial partner is blocked from creating a second subscription
    Given the partner is in "trial" stage
    And the partner already has 1 active subscription
    When the partner attempts to create another subscription
    Then the subscription creation should be denied
    And the error message should be "Trial limited to QA subscriptions only"

  @regression @unhappy_flow
  Scenario Outline: Partners in non-active stages cannot create subscriptions
    Given the partner is in "<partner_stage>" stage
    When the partner attempts to create a new subscription
    Then the subscription creation should be denied
    And the error message should be "Account must be active to create subscriptions"

    Examples:
      | partner_stage       |
      | waiting_validation  |
      | waiting_verification|
      | msa_signature       |
      | denied              |
      | canceled            |

  # ---------------------------------------------------------------------------
  # ACTIVE SUBSCRIPTION COUNT — exclusion logic
  # ---------------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Active subscription count excludes terminal contract stages
    Given a partner has subscriptions in the following stages:
      | stage          |
      | ongoing        |
      | new            |
      | onboarding     |
    When the active subscription count is calculated
    Then the count should be 3

  @regression @unhappy_flow
  Scenario Outline: Terminal contract stages are excluded from active subscription count
    Given a partner has one subscription in "<terminal_stage>" stage
    When the active subscription count is calculated
    Then the count should be 0

    Examples:
      | terminal_stage |
      | expired        |
      | canceling      |
      | canceled       |
      | cancel_error   |
      | deleted        |
      | cancel_request |

  @regression @edge_case
  Scenario: A contract in cancel_error does not block partner cancellation
    Given the partner has one subscription in "cancel_error" stage
    And the partner has no other active subscriptions
    When Vijilan staff attempts to cancel the partner account
    Then the cancellation form should be presented without a blocking warning

  @regression @edge_case
  Scenario: Partner cancellation is blocked when active subscriptions exist
    Given the partner has 2 subscriptions in "ongoing" stage
    When Vijilan staff attempts to cancel the partner account
    Then the cancellation form should display a warning
    And the cancel action should be blocked

  # ---------------------------------------------------------------------------
  # ASSET TYPE AND FAMILY MANAGEMENT
  # ---------------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Staff can view the asset type list filtered by family
    Given the user is logged in as "admin"
    When the user filters the asset list by a specific asset family
    Then only assets belonging to that family should be displayed

  @regression @happy_flow
  Scenario: Partner can view their full asset inventory
    Given the partner is in "approved" stage
    And the partner has assets across multiple types
    When the partner navigates to their asset inventory page
    Then all associated assets should be listed with their type and family

  @regression @happy_flow
  Scenario: Asset vendor information is displayed in the asset detail view
    Given an asset exists with a vendor assigned
    When the user views the asset detail page
    Then the vendor name should be visible in the asset details

  @regression @unhappy_flow
  Scenario: Non-approved partners do not have CRM integration icons shown in asset context
    Given the partner is in "trial" stage
    When the partner list view is loaded
    Then no CRM integration status icons should be displayed for that partner's assets

  @regression @happy_flow
  Scenario: Approved partners show CRM integration status icons for assets
    Given the partner is in "approved" stage
    And the partner has a configured CRM integration
    When the partner list view is loaded
    Then CRM integration status icons should be visible for that partner

  # ---------------------------------------------------------------------------
  # ENTERPRISE PRODUCT FAMILIES
  # ---------------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Enterprise service creation allows selection from approved product families
    Given the user has the "vijilan_master" role
    And the target partner is "approved" and of type "enterprise"
    When the user creates an enterprise service
    Then the product family selection should include "LI", "LA", "LR", and "LRX"

  @regression @unhappy_flow
  Scenario: Enterprise service creation does not allow product families outside LI LA LR LRX
    Given the user has the "vijilan_master" role
    And the target partner is "approved" and of type "enterprise"
    When the user attempts to select a product family outside "LI", "LA", "LR", "LRX"
    Then the product family should not be available for selection

  @regression @unhappy_flow
  Scenario: Enterprise service cannot be created for an MSP-type partner
    Given the user has the "vijilan_master" role
    And the target partner is "approved" and of type "MSP"
    When the user attempts to create an enterprise service for that partner
    Then the partner should not appear in the enterprise parent selection list

  @regression @unhappy_flow
  Scenario: Enterprise service cannot be created for a non-approved partner
    Given the user has the "vijilan_support" role
    And the target partner is in "trial" stage and of type "enterprise"
    When the user attempts to create an enterprise service for that partner
    Then the partner should not appear in the enterprise parent selection list

  @regression @regression
  Scenario: Enterprise log parser selection is limited to aws-cloudtrail and falcon
    Given the user has the "vijilan_master" role
    And the user is creating an enterprise service for an approved enterprise partner
    When the user views the log parser options
    Then only "aws-cloudtrail" and "falcon" should be available as selections

  # ---------------------------------------------------------------------------
  # ROLE-BASED ACCESS TO DEVICE AND ASSET MANAGEMENT
  # ---------------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Admin role can access asset and device management pages
    Given the user is logged in with role "admin"
    When the user navigates to the asset management section
    Then access should be granted

  @regression @unhappy_flow
  Scenario: vijilan_soc can view partner list but cannot create partner or asset records
    Given the user is logged in with role "vijilan_soc"
    When the user attempts to create a new partner record
    Then access should be denied

  @regression @unhappy_flow
  Scenario: partner_operations cannot access partner user management pages
    Given the user is logged in with role "partner_operations"
    When the user navigates to the partner user management page
    Then access should be denied

  @regression @happy_flow
  Scenario: partner_master can access partner user management pages
    Given the user is logged in with role "partner_master"
    When the user navigates to the partner user management page
    Then access should be granted

  @regression @unhappy_flow
  Scenario: Enterprise creation is denied for vijilan_sales role
    Given the user is logged in with role "vijilan_sales"
    When the user attempts to access the enterprise creation form
    Then access should be denied

  @regression @happy_flow
  Scenario: Enterprise creation is allowed for vijilan_support role
    Given the user is logged in with role "vijilan_support"
    And an approved enterprise-type partner exists
    When the user accesses the enterprise creation form
    Then access should be granted

  # ---------------------------------------------------------------------------
  # SUBSCRIPTION ACCESS DROPDOWN FOR DEVICE ASSOCIATION
  # ---------------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Subscriber access dropdown during user creation shows only active-stage subscriptions
    Given the partner has subscriptions in multiple stages
    When a new partner user is being created
    Then the subscriber access dropdown should contain subscriptions in "new", "qa", "onboarding", "ongoing", "cancel_request", "review", and "change_request" stages

  @regression @unhappy_flow
  Scenario: Expired subscriptions are excluded from subscriber access dropdown during user creation
    Given the partner has a subscription in "expired" stage
    When a new partner user is being created
    Then the "expired" subscription should not appear in the subscriber access dropdown

  @regression @unhappy_flow
  Scenario: Canceled subscriptions are excluded from subscriber access dropdown during user creation
    Given the partner has a subscription in "canceled" stage
    When a new partner user is being created
    Then the "canceled" subscription should not appear in the subscriber access dropdown

  # ---------------------------------------------------------------------------
  # LOGO EXPORT — approved partners only
  # ---------------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Logo export processes only approved active partners
    Given partners exist in multiple stages including "approved", "trial", and "denied"
    When the logo export command is executed
    Then only partners with status "1" and stage "approved" should have their logos exported

  @regression @unhappy_flow
  Scenario: Logo export excludes trial-stage partners
    Given a partner is in "trial" stage with status "1"
    When the logo export command is executed
    Then that partner's logo should not be exported

  @regression @unhappy_flow
  Scenario: Logo export excludes inactive partners even if stage is approved
    Given a partner is in "approved" stage with status "0" (inactive)
    When the logo export command is executed
    Then that partner's logo should not be exported

  # ---------------------------------------------------------------------------
  # PARTNER PREFIX LOCK — device/subscriber association integrity
  # ---------------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Partner prefix can be changed when no prospects or subscribers exist
    Given the partner has 0 total prospects and 0 subscribers
    When Vijilan staff submits a partner prefix change
    Then the new prefix should be saved successfully

  @regression @unhappy_flow
  Scenario: Partner prefix cannot be changed once prospects or subscribers exist
    Given the partner has at least 1 prospect or subscriber on record
    When Vijilan staff submits a partner prefix change via the edit form
    Then the old prefix should be silently retained
    And no error or warning message should be displayed to the submitter

  @regression @edge_case
  Scenario: Submitting a prefix change with existing subscribers appears to succeed but retains old prefix
    Given the partner has 3 active subscribers
    And the edit form is submitted with a new prefix value
    When the form submission completes
    Then the partner prefix in the database should remain unchanged
    And the form should not display a validation error

  # ---------------------------------------------------------------------------
  # CONTRACT NUMBER AUTO-GENERATION
  # ---------------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Contract number is auto-generated in VPC-XXXX-YYYY format on partner creation
    Given a new partner is created with partner_id 42
    And the current year is 2025
    When the partner record is saved
    Then the contract number should be "VPC-0042-2025"

  @regression @edge_case
  Scenario: Partner ID exceeding 9999 produces a contract number longer than expected format
    Given a new partner is created with partner_id 10000
    And the current year is 2025
    When the partner record is saved
    Then the contract number should be "VPC-10000-2025"
    And the format deviates from the standard 4-digit zero-pad

  # ---------------------------------------------------------------------------
  # CONTRACT TERM — hardcoded 1-year default
  # ---------------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Partner contract end date is automatically set to one year from creation
    Given Vijilan staff creates a new partner record today
    When the partner record is saved
    Then partner_contract_begins should equal today's date
    And partner_contract_ends should equal today's date plus exactly 1 year

  @regression @edge_case
  Scenario: No custom contract term can be set at creation time
    Given Vijilan staff creates a new partner record
    When the staff attempts to set a custom contract end date
    Then the contract end date should still be calculated as creation date plus 1 year

  # ---------------------------------------------------------------------------
  # ACTIVE SUBSCRIPTION DEFINITION CONSISTENCY
  # ---------------------------------------------------------------------------

  @regression @edge_case
  Scenario: cancel_request stage is treated as active in subscriber access dropdown but excluded in some active-count definitions
    Given a subscription is in "cancel_request" stage
    When the subscriber access control dropdown for user creation is loaded
    Then the "cancel_request" subscription should appear in the dropdown
    And when the active subscription count is used for subscription creation gating
    Then the behavior should be consistent with the portal's canonical definition

  # ---------------------------------------------------------------------------
  # USER ACTIVITY TRACKING FOR DEVICE-RELATED SESSIONS
  # ---------------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Successful login event is recorded in user activity history
    Given a partner user exists and is active
    When the user successfully logs in via SSO
    Then an activity record with event type "Session opened" should be written

  @regression @happy_flow
  Scenario: Logout event is recorded in user activity history
    Given a partner user is currently logged in
    When the user logs out
    Then an activity record with event type "Session closed" should be written

  @regression @unhappy_flow
  Scenario: Failed login attempt is recorded in user activity history
    Given a partner user exists
    When the user submits incorrect credentials
    Then an activity record with event type "attempt failed" should be written

  @regression @edge_case
  Scenario: Non-login watchdog events are not recorded to activity history
    Given the system emits a watchdog event not matching login, logout, or failed login
    When activity history is checked
    Then no record for that watchdog event should appear in the activity log

  # ---------------------------------------------------------------------------
  # DEMO ROLE — READ-ONLY DEVICE/ASSET ACCESS
  # ---------------------------------------------------------------------------

  @regression @unhappy_flow
  Scenario: Demo partner user cannot modify their profile or asset settings
    Given the user has the "partner_demo" role
    When the user attempts to submit the profile edit form
    Then a form error should be shown with message "You cannot perform this action in the demo environment!"
    And no profile data should be saved

  @regression @unhappy_flow
  Scenario: Demo partner user sees a disabled save button on the profile form
    Given the user has the "partner_demo" role
    When the user views the profile form
    Then the save button should be disabled with a "cursor-not-allowed" style

  @regression @edge_case
  Scenario: customer_demo user bypassing the disabled button is not blocked server-side
    Given the user has the "customer_demo" role
    When the user submits the profile form by bypassing the disabled UI button
    Then the form submission should not be blocked by a server-side demo check
    And the data may be saved unless another validation blocks it

  # ---------------------------------------------------------------------------
  # PARTNER ACCOUNT NAME GENERATION
  # ---------------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Partner account name is truncated to 20 characters on creation
    Given a new partner account name would exceed 20 characters
    When the partner record is created
    Then the account name should be truncated to 20 characters

  @regression @edge_case
  Scenario: Collision on generated account name appends a 3-digit random suffix
    Given the generated 20-character account name already exists in the system
    When the partner record is created
    Then a 3-digit random number should be appended to 17 base characters
    And the resulting account name should be unique

  # ---------------------------------------------------------------------------
  # PARTNER CANCELLATION REASON VALIDATION
  # ---------------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Partner cancellation proceeds with a reason of at least 5 characters
    Given the partner has no active subscriptions
    When Vijilan staff submits a cancellation with reason "Churned due to pricing"
    Then the cancellation should succeed
    And the partner stage should be set to "canceled"
    And all associated users should be assigned the "partner_denied" role

  @regression @unhappy_flow
  Scenario: Partner cancellation is blocked when reason is fewer than 5 characters
    Given the partner has no active subscriptions
    When Vijilan staff submits a cancellation with reason "Bad"
    Then a form error should appear with message "The reason to cancellation must be longer than 5 characters"
    And the cancellation should not proceed

  # ---------------------------------------------------------------------------
  # USERNAME VALIDATION FOR PARTNER USERS
  # ---------------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Valid username within allowed length range is accepted
    Given the partner identifier length is 10 characters
    When a new partner user is created with a username of 20 characters
    Then the username should be accepted and the composed username should be within 60 characters

  @regression @unhappy_flow
  Scenario Outline: Username validation fails for invalid input
    Given a partner user creation form is submitted
    When the username is "<invalid_username>"
    Then the form should display a validation error

    Examples:
      | invalid_username                              |
      | abc                                           |
      | user name with spaces                         |
      | user'with'quotes                              |
      | averylongusernamethatexceedssixtycharacterslimit |

  # ---------------------------------------------------------------------------
  # SMS MFA PHONE VALIDATION
  # ---------------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Valid E.164 phone number is accepted for SMS MFA setup
    Given the user is setting up SMS MFA
    When the user enters phone number "+15551234567"
    Then the phone number should be accepted

  @regression @unhappy_flow
  Scenario Outline: Invalid phone number formats are rejected for SMS MFA
    Given the user is setting up SMS MFA
    When the user enters phone number "<invalid_phone>"
    Then the phone number should be rejected

    Examples:
      | invalid_phone   |
      | 15551234567     |
      | +1555           |
      | +155512345678901|
      | +05551234567    |
