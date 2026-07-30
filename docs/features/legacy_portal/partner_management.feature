@legacy_portal
Feature: Partner Management & Onboarding
  As a Vijilan staff member or partner administrator
  I need to manage the full partner lifecycle from signup through approval, trial, activation, and cancellation
  So that partners can be correctly onboarded, tiered, integrated, and decommissioned within the portal

  Background:
    Given the Vijilan Partner Portal is accessible
    And the following partner stages exist: "waiting_validation", "msa_signature", "trial", "active", "approved", "denied", "canceled"

  # ---------------------------------------------------------------------------
  # partner_rule_1 - User activity tracking (watchdog events)
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario Outline: Activity history records supported watchdog event types
    Given a user with role "<role>" is associated with a partner
    When the watchdog event "<event_string>" is emitted
    Then the activity history record is created with event type "<expected_type>"

    Examples:
      | role           | event_string    | expected_type |
      | partner_master | Session opened  | login         |
      | partner_master | Session closed  | logout        |
      | partner_master | attempt failed  | login_failed  |

  @unhappy_flow @regression @unit
  Scenario: Unrecognized watchdog events are silently ignored
    Given a user with role "partner_master" is associated with a partner
    When the watchdog event "Password changed" is emitted
    Then no activity history record is created for that event

  # ---------------------------------------------------------------------------
  # partner_rule_2 - Logo export drush command filters
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Logo export includes only approved active partners
    Given a partner exists with status = 1 and partner_stage = "approved"
    When the logo export drush command runs
    Then the partner logo is written to "/var/www/html/v1/download/partner_logos/source/"

  @unhappy_flow @regression @unit
  Scenario Outline: Logo export excludes partners not in approved/active state
    Given a partner exists with status = 1 and partner_stage = "<stage>"
    When the logo export drush command runs
    Then the partner logo is not exported and no error is raised

    Examples:
      | stage              |
      | trial              |
      | waiting_validation |
      | msa_signature      |
      | denied             |
      | canceled           |

  # ---------------------------------------------------------------------------
  # partner_rule_3 - Partnership level qualifying asset types
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario Outline: Partnership tier counts only qualifying asset types
    Given a partner has <count> assets of type "<asset_type>"
    When the partnership level is calculated
    Then the qualifying device count is <count>

    Examples:
      | count | asset_type         |
      | 5     | Network Appliance  |
      | 5     | Security Appliance |
      | 5     | Server             |

  @unhappy_flow @regression @unit
  Scenario Outline: Non-qualifying asset types do not contribute to partnership tier
    Given a partner has 20 assets of type "<asset_type>" and 0 qualifying assets
    When the partnership level is calculated
    Then the qualifying device count is 0
    And the partner has no partnership tier assigned

    Examples:
      | asset_type  |
      | Agent       |
      | Workstation |
      | User        |

  @edge_case @unit
  Scenario: Asset type names are matched exactly (case-sensitive)
    Given a partner has 5 assets of type "network appliance" (lowercase)
    When the partnership level is calculated
    Then the qualifying device count is 0

  # ---------------------------------------------------------------------------
  # partner_rule_4 - Active subscription count exclusion list
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Only non-terminal contracts count as active subscriptions
    Given a partner has 3 contracts in stage "ongoing" and 2 contracts in stage "onboarding"
    When the active subscription count is retrieved
    Then the count is 5

  @unhappy_flow @regression @unit
  Scenario Outline: Terminal contract stages are excluded from active subscription count
    Given a partner has 1 contract in stage "<stage>"
    When the active subscription count is retrieved
    Then the count is 0

    Examples:
      | stage          |
      | expired        |
      | canceling      |
      | canceled       |
      | cancel_error   |
      | deleted        |
      | cancel_request |

  @edge_case @unit
  Scenario: cancel_error contracts do not block new subscription creation
    Given a partner in stage "approved" has 1 contract in stage "cancel_error"
    When the active subscription count is checked for limit enforcement
    Then the count is 0
    And the partner is allowed to create a new subscription

  # ---------------------------------------------------------------------------
  # partner_rule_5 - Subscription creation gated by partner stage
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario Outline: Approved and active partners can create unlimited subscriptions
    Given a partner with partner_stage = "<stage>"
    When the partner attempts to create a new subscription
    Then the subscription is created successfully

    Examples:
      | stage    |
      | approved |
      | active   |

  @unhappy_flow @regression @unit
  Scenario: Trial partner is blocked from creating a second subscription
    Given a partner with partner_stage = "trial" already has 1 subscription
    When the partner attempts to create a second subscription
    Then the system returns error "Trial limited to QA subscriptions only"

  @unhappy_flow @regression @unit
  Scenario Outline: Partners in non-approved stages cannot create subscriptions
    Given a partner with partner_stage = "<stage>"
    When the partner attempts to create a new subscription
    Then the system returns error "Account must be active to create subscriptions"

    Examples:
      | stage              |
      | waiting_validation |
      | msa_signature      |
      | denied             |
      | canceled           |

  @happy_flow @regression @unit
  Scenario: Trial partner can create exactly one QA subscription
    Given a partner with partner_stage = "trial" has 0 subscriptions
    When the partner attempts to create 1 subscription
    Then the subscription is created successfully

  # ---------------------------------------------------------------------------
  # partner_rule_6 - Contract end date hardcoded to +1 year
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Staff-created partner contract term defaults to exactly 1 year
    Given a Vijilan staff member with role "vijilan_sales" creates a new partner at timestamp T
    When the partner record is saved
    Then partner_contract_begins = T
    And partner_contract_ends = T + 365 days

  # ---------------------------------------------------------------------------
  # partner_rule_7 - Moderation token is single-use
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: First use of moderation token performs the approval action
    Given a partner with partner_stage = "msa_signature" and partner_approved not set
    When a Vijilan staff member clicks the moderation token link for the first time
    Then the partner is approved and partner_stage transitions accordingly

  @unhappy_flow @regression @unit
  Scenario: Second use of moderation token for an already-approved partner is a no-op
    Given a partner with partner_stage = "approved" and partner_approved = 1
    When a Vijilan staff member clicks the moderation token link again
    Then the system displays "No action taken"
    And the partner record is unchanged

  @edge_case @unit
  Scenario: Moderation token fires action when partner_stage is approved but partner_approved is not set
    Given a partner with partner_stage = "approved" and partner_approved not set
    When a Vijilan staff member clicks the moderation token link
    Then the action is triggered and not treated as a no-op

  # ---------------------------------------------------------------------------
  # partner_rule_8 - Role stripping on denial (form vs token)
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Denial via moderation form strips all partner_ roles and assigns partner_denied
    Given a user associated with a partner has roles "partner_master", "partner_operations"
    When a Vijilan staff member denies the partner via the moderation form
    Then the user roles "partner_master" and "partner_operations" are removed
    And the user is assigned role "partner_denied"

  @edge_case @unit
  Scenario: Denial via legacy token only adds partner_denied without removing existing roles
    Given a user associated with a partner has roles "partner_master", "organization_master"
    When the partner is denied via the legacy token link
    Then the user is assigned role "partner_denied"
    And the roles "partner_master" and "organization_master" are still present

  # ---------------------------------------------------------------------------
  # partner_rule_9 - Cancellation blocked by active subscriptions
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Partner with no active subscriptions can be canceled
    Given a partner with partner_stage = "approved" has 0 active subscriptions
    When a Vijilan staff member submits the partner cancellation form with reason "End of contract terms"
    Then the cancellation form is submitted successfully
    And partner_stage transitions to "canceled"

  @unhappy_flow @regression @unit
  Scenario: Partner with active subscriptions cannot be canceled
    Given a partner with partner_stage = "approved" has 2 contracts with contract_status = 1 not in terminal stages
    When a Vijilan staff member opens the partner cancellation form
    Then the form displays a warning about active subscriptions
    And the cancel action is blocked

  @edge_case @unit
  Scenario: cancel_error contracts do not block partner cancellation
    Given a partner has 1 contract in stage "cancel_error"
    When the active subscription check runs for cancellation
    Then the count of blocking subscriptions is 0
    And the cancellation form proceeds

  # ---------------------------------------------------------------------------
  # partner_rule_10 - Filter equivalence: waiting_verification includes msa_signature
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Filtering partner list by waiting_verification also returns msa_signature partners
    Given partners exist with partner_stage = "waiting_verification" and partner_stage = "msa_signature"
    When a Vijilan staff member filters the partner list by "waiting_verification"
    Then both "waiting_verification" and "msa_signature" partners appear in the results

  # ---------------------------------------------------------------------------
  # partner_rule_11 - Add User button visibility
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Add User button is visible on detail page of approved partner
    Given a partner with partner_stage = "approved"
    When a Vijilan staff member views the partner detail page
    Then the "Add User" button is displayed

  @unhappy_flow @regression @unit
  Scenario Outline: Add User button is hidden for non-approved partner stages
    Given a partner with partner_stage = "<stage>"
    When a Vijilan staff member views the partner detail page
    Then the "Add User" button is not displayed

    Examples:
      | stage              |
      | trial              |
      | waiting_validation |
      | msa_signature      |
      | denied             |
      | canceled           |

  # ---------------------------------------------------------------------------
  # partner_rule_12 - Ticket email notification default by CRM type
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Non-ConnectWise partner user is created with email notifications ON by default
    Given a partner is configured with CRM type "Autotask"
    When a new partner user is created
    Then the ticket email notification setting defaults to enabled

  @unhappy_flow @regression @unit
  Scenario: ConnectWise partner user is created with email notifications OFF by default
    Given a partner is configured with CRM type "ConnectWise"
    When a new partner user is created
    Then the ticket email notification setting defaults to disabled

  # ---------------------------------------------------------------------------
  # partner_rule_13 - Subscriber access control dropdown filters
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario Outline: Active-stage subscriptions appear in access control dropdown during user creation
    Given a partner has a subscription in stage "<stage>"
    When a Vijilan staff member opens the create partner user form
    Then the subscription appears in the subscriber access control dropdown

    Examples:
      | stage          |
      | new            |
      | qa             |
      | onboarding     |
      | ongoing        |
      | cancel_request |
      | review         |
      | change_request |

  @unhappy_flow @regression @unit
  Scenario Outline: Expired or canceled subscriptions are excluded from access control dropdown
    Given a partner has a subscription in stage "<stage>"
    When a Vijilan staff member opens the create partner user form
    Then the subscription does not appear in the subscriber access control dropdown

    Examples:
      | stage   |
      | expired |
      | canceled|

  # ---------------------------------------------------------------------------
  # partner_rule_14 - Account activation email skipped for contact-only users
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: User with a non-contact role receives account activation email
    Given a new partner user is created with role "partner_operations"
    When the user account is saved
    Then the account activation email is sent to the user

  @unhappy_flow @regression @unit
  Scenario: User with only the contact role does not receive account activation email
    Given a new partner user is created with role "contact" only
    When the user account is saved
    Then the account activation email is not sent (skip_email = true)

  # ---------------------------------------------------------------------------
  # partner_rule_15 - Reactivation of disabled users with same email
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Creating a user whose email matches a disabled account reactivates that account
    Given a disabled user account exists with email "jane.doe@partner.com" and status = 0
    When a Vijilan staff member creates a new partner user with email "jane.doe@partner.com"
    Then the existing account is reactivated (status = 1) instead of creating a duplicate

  @edge_case @unit
  Scenario: Reactivated account may restore stale roles from previous deactivation
    Given a disabled user account with email "stale.user@partner.com" has role "partner_denied"
    When a Vijilan staff member creates a new partner user with the same email
    Then the existing account is reactivated
    And the roles from the old account are preserved (potentially including stale permissions)

  # ---------------------------------------------------------------------------
  # partner_rule_16 - Partner prefix immutable once prospects exist
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Partner prefix can be updated when no prospects exist
    Given a partner has total_prospect = 0
    When a Vijilan staff member submits the partner edit form with a new prefix
    Then the prefix is updated successfully

  @unhappy_flow @regression @unit
  Scenario: Partner prefix change is silently ignored when prospects exist
    Given a partner has total_prospect = 3
    When a Vijilan staff member submits the partner edit form with a new prefix
    Then the form appears to succeed
    And the original prefix is retained without any error message shown

  # ---------------------------------------------------------------------------
  # partner_rule_17 - Enterprise creation partner filter
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Enterprise creation form shows only approved enterprise-type partners
    Given partners exist with type "enterprise" and partner_stage = "approved"
    And a partner exists with type "msp" and partner_stage = "approved"
    When a Vijilan staff member opens the enterprise creation form
    Then only "enterprise"-type approved partners appear in the partner selection list

  @unhappy_flow @regression @unit
  Scenario: MSP-type partner cannot be selected as enterprise parent
    Given a partner exists with type "msp" and partner_stage = "approved"
    When a Vijilan staff member opens the enterprise creation form
    Then the MSP partner is not listed as a selectable option

  # ---------------------------------------------------------------------------
  # partner_rule_18 - Enterprise product families hardcoded
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario Outline: Enterprise product families LI, LA, LR, LRX are available for selection
    Given an approved enterprise-type partner is selected
    When a Vijilan staff member views the product selection on the enterprise creation form
    Then product family "<family>" is available in the list

    Examples:
      | family |
      | LI     |
      | LA     |
      | LR     |
      | LRX    |

  @unhappy_flow @regression @unit
  Scenario: Product families outside the hardcoded list cannot be assigned to enterprise partners
    Given a product exists in family "XY" not in the approved list
    When a Vijilan staff member attempts to assign it during enterprise creation
    Then the product is not available in the selection list

  # ---------------------------------------------------------------------------
  # partner_rule_19 - CRM integration icons only for approved partners
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: CRM integration icons are displayed for approved partners in the list view
    Given a partner with partner_stage = "approved" has CRM integrations configured
    When a Vijilan staff member views the partner list
    Then CRM status icons for ConnectWise, Autotask, Freshservice, and Zendesk are displayed for that partner

  @unhappy_flow @regression @unit
  Scenario Outline: CRM integration icons are not shown for non-approved partners
    Given a partner with partner_stage = "<stage>" has CRM integrations configured
    When a Vijilan staff member views the partner list
    Then no CRM integration icons are displayed for that partner row

    Examples:
      | stage              |
      | trial              |
      | waiting_validation |
      | msa_signature      |
      | denied             |

  # ---------------------------------------------------------------------------
  # partner_rule_20 - Partnership level tier thresholds
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario Outline: Partnership tier is assigned correctly based on qualifying device count
    Given a partner has <count> qualifying devices (Network Appliance, Security Appliance, or Server)
    When the partnership level is calculated
    Then the tier is "<tier>"

    Examples:
      | count | tier        |
      | 1     | entry level |
      | 2     | entry level |
      | 3     | bronze      |
      | 4     | bronze      |
      | 5     | silver      |
      | 9     | silver      |
      | 10    | gold        |
      | 19    | gold        |
      | 20    | platinum    |
      | 25    | platinum    |

  @unhappy_flow @regression @unit
  Scenario: Partner with 0 qualifying devices has no tier assigned
    Given a partner has 0 qualifying devices
    When the partnership level is calculated
    Then no tier is assigned

  @edge_case @unit
  Scenario: Partner with exactly 10 qualifying devices receives gold tier (gold check runs before silver)
    Given a partner has exactly 10 qualifying devices
    When the partnership level is calculated
    Then the tier is "gold"

  # ---------------------------------------------------------------------------
  # partner_rule_21 - Drush migration command approval transitions
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario Outline: Drush migration command transitions qualifying partners to approved
    Given a partner with partner_stage = "<stage>"
    When the drush migration command runs
    Then the partner_stage is set to "approved"

    Examples:
      | stage               |
      | waiting_validation  |
      | msa_signature       |
      | waiting_verification|

  @unhappy_flow @regression @unit
  Scenario Outline: Drush migration command does not affect denied or canceled partners
    Given a partner with partner_stage = "<stage>"
    When the drush migration command runs
    Then the partner_stage remains "<stage>"

    Examples:
      | stage   |
      | denied  |
      | canceled|

  # ---------------------------------------------------------------------------
  # partner_rule_22 - Form approval transitions to trial (not directly approved)
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Staff approves partner via moderation form; partner transitions to trial stage
    Given a partner is in stage "msa_signature" with user role "partner_unverified"
    When a Vijilan staff member clicks "Approve" on the moderation form
    Then partner_stage transitions to "trial"
    And the user is assigned both roles "partner_trial" and "partner_master"
    And the role "partner_unverified" is removed

  @unhappy_flow @regression @unit
  Scenario: Partner approved via moderation form cannot create unlimited subscriptions immediately
    Given a partner transitions to stage "trial" via moderation form approval
    When the partner attempts to create more than 1 subscription
    Then the system returns error "Trial limited to QA subscriptions only"

  # ---------------------------------------------------------------------------
  # partner_rule_23 - Trial to active transition on payment
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Partner account activation on payment transitions trial to active
    Given a partner with partner_stage = "trial" and user role "partner_trial"
    When the partner adds payment and account activation is triggered
    Then partner_stage transitions to "active"
    And the user role "partner_trial" is removed
    And the user retains role "partner_master"

  # ---------------------------------------------------------------------------
  # partner_rule_24 - Staff-created partner starts at msa_signature
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Vijilan staff creates a partner; initial stage is msa_signature
    Given a Vijilan staff member with role "vijilan_sales" creates a new partner
    When the partner record is saved
    Then partner_stage = "msa_signature"
    And the partner user is assigned role "partner_unverified"

  # ---------------------------------------------------------------------------
  # partner_rule_25 - Token-based approval sets partner_master directly
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Token-based approval sets partner_master role directly without trial stage
    Given a partner user has role "partner_unverified" associated with a partner
    When the approval token link is clicked
    Then the user role is set to "partner_master"
    And the partner does not pass through "trial" stage

  @edge_case @unit
  Scenario: Token approval may overwrite non-partner roles for users associated with the same partner_id
    Given a user with roles "organization_master" is associated with a partner_id
    And that partner_id also has users with "partner_master" or "partner_unverified" roles
    When the approval token link is clicked
    Then roles for all matching users are updated to "partner_master"

  # ---------------------------------------------------------------------------
  # partner_rule_26 - Token-based denial sets partner_denied
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Token-based denial sets partner_denied role
    Given a partner user has role "partner_unverified"
    When the denial token link is clicked
    Then the user role is set to "partner_denied"
    And the user account remains active but portal access is blocked

  # ---------------------------------------------------------------------------
  # partner_rule_27 - Partner cancellation workflow
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Partner cancellation sets stage to canceled and locks out all users
    Given a partner with partner_stage = "approved" has no active subscriptions
    And the partner has 3 associated users
    When a Vijilan staff member submits the cancellation form with reason "Contract expired per agreement"
    Then partner_stage transitions to "canceled"
    And all 3 associated users are assigned role "partner_denied"
    And the cancellation reason and stage change are recorded in pp_partner_history
    And the browser redirects to the partner list after 5 seconds

  # ---------------------------------------------------------------------------
  # partner_rule_28 - Partner account name truncation and collision handling
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Partner account name is generated within 20 characters
    Given a partner name that generates a unique identifier
    When the partner account name is created
    Then the name is at most 20 characters long

  @edge_case @unit
  Scenario: Name collision appends a 3-digit random suffix
    Given a partner account name already exists matching the first 17 base characters
    When a new partner with the same base name is created
    Then a 3-digit random number is appended to the base name
    And the resulting name is at most 20 characters long

  # ---------------------------------------------------------------------------
  # partner_rule_29 - Username validation rules
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Valid username within 5-60 characters is accepted
    Given a partner has domain "acmecorp"
    When a staff member creates a user with username "johndoe" (7 characters)
    Then the composed username "johndoe@acmecorp" passes validation

  @unhappy_flow @regression @unit
  Scenario Outline: Invalid usernames are rejected with appropriate errors
    Given a partner has domain "acmecorp"
    When a staff member attempts to create a user with username "<username>"
    Then the form returns validation error "<error>"

    Examples:
      | username            | error                               |
      | abcd                | Username must be at least 5 chars   |
      | john doe            | Username cannot contain spaces      |
      | john'doe            | Username cannot contain single-quotes|

  @edge_case @unit
  Scenario: Username length validation accounts for partner domain suffix
    Given a partner has an identifier "longpartneridentifier" (21 characters)
    When a staff member attempts to create a user with a username exceeding maxlength
    Then the input field maxlength prevents input beyond the allowed length

  # ---------------------------------------------------------------------------
  # partner_rule_30 - Cancellation reason validation
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Cancellation reason of 5 or more characters is accepted
    Given a partner cancellation form is open
    When a staff member enters reason "End of partnership agreement"
    Then the form submits successfully

  @unhappy_flow @regression @unit
  Scenario: Cancellation reason shorter than 5 characters is rejected
    Given a partner cancellation form is open
    When a staff member enters reason "Done"
    Then the form returns error "The reason to cancellation must be longer than 5 characters"

  # ---------------------------------------------------------------------------
  # partner_rule_31 - Username field maxlength is dynamic
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Username field maxlength reflects partner identifier length
    Given a partner has an identifier of length 10 characters
    When a Vijilan staff member opens the add user form for that partner
    Then the username field maxlength is set to 60 - 10 + 1 = 51

  # ---------------------------------------------------------------------------
  # partner_rule_32 - SMS MFA phone number E.164 format validation
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Valid E.164 phone number is accepted for SMS MFA setup
    Given a partner user is configuring SMS MFA
    When the user enters phone number "+15551234567"
    Then the phone number passes validation and MFA setup proceeds

  @unhappy_flow @regression @unit
  Scenario Outline: Invalid phone numbers are rejected for SMS MFA
    Given a partner user is configuring SMS MFA
    When the user enters phone number "<phone>"
    Then the phone number fails validation

    Examples:
      | phone          |
      | 15551234567    |
      | +1555          |
      | +155512345678901|

  # ---------------------------------------------------------------------------
  # partner_rule_33 - Vijilan top-level menu role access
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario Outline: Users with authorized roles can access the Vijilan management area
    Given a user with role "<role>" is logged in
    When the user navigates to the Vijilan top-level management menu
    Then access is granted

    Examples:
      | role            |
      | admin           |
      | msp_master      |
      | vijilan_master  |
      | vijilan_sales   |
      | vijilan_soc     |
      | vijilan_labs    |
      | vijilan_support |

  @unhappy_flow @regression @unit
  Scenario: Users without authorized roles cannot access the Vijilan management area
    Given a user with role "partner_master" is logged in
    When the user navigates to the Vijilan top-level management menu
    Then access is denied

  # ---------------------------------------------------------------------------
  # partner_rule_34 - Partner list page role exclusions
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario Outline: Authorized roles can view the partner list page
    Given a user with role "<role>" is logged in
    When the user navigates to the partner list page
    Then the partner list is displayed

    Examples:
      | role            |
      | vijilan_soc     |
      | vijilan_labs    |
      | vijilan_support |
      | vijilan_master  |
      | admin           |

  @unhappy_flow @regression @unit
  Scenario: msp_master cannot access the partner list page
    Given a user with role "msp_master" is logged in
    When the user navigates to the partner list page
    Then access is denied

  # ---------------------------------------------------------------------------
  # partner_rule_35 - Partner creation restricted roles
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario Outline: Authorized roles can create new partners
    Given a user with role "<role>" is logged in
    When the user submits the new partner creation form
    Then the partner record is created successfully

    Examples:
      | role           |
      | admin          |
      | vijilan_master |
      | vijilan_sales  |

  @unhappy_flow @regression @unit
  Scenario Outline: Unauthorized roles cannot create new partners
    Given a user with role "<role>" is logged in
    When the user attempts to access the new partner creation form
    Then access is denied

    Examples:
      | role            |
      | vijilan_soc     |
      | vijilan_labs    |
      | vijilan_support |

  # ---------------------------------------------------------------------------
  # partner_rule_36 - Enterprise creation role restrictions
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario Outline: Authorized roles can create enterprise services
    Given a user with role "<role>" is logged in
    When the user submits the enterprise service creation form
    Then the enterprise service is created successfully

    Examples:
      | role            |
      | admin           |
      | vijilan_master  |
      | vijilan_support |

  @unhappy_flow @regression @unit
  Scenario: vijilan_sales cannot create enterprise services
    Given a user with role "vijilan_sales" is logged in
    When the user attempts to access the enterprise creation form
    Then access is denied

  # ---------------------------------------------------------------------------
  # partner_rule_37 - Partner user management page access
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario Outline: Authorized roles can access partner user management
    Given a user with role "<role>" is logged in
    When the user navigates to the partner user management page
    Then the user list is displayed

    Examples:
      | role                |
      | admin               |
      | partner_master      |
      | organization_master |

  @unhappy_flow @regression @unit
  Scenario Outline: Unauthorized roles cannot access partner user management
    Given a user with role "<role>" is logged in
    When the user navigates to the partner user management page
    Then access is denied

    Examples:
      | role               |
      | partner_operations |
      | partner_sales      |

  # ---------------------------------------------------------------------------
  # partner_rule_38 and partner_rule_39 - Default partner user query role set
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario Outline: Default partner user query returns users with recognized roles
    Given a partner user exists with role "<role>"
    When the default partner user query is executed
    Then the user appears in the results

    Examples:
      | role                  |
      | partner_billing       |
      | partner_denied        |
      | partner_master        |
      | partner_operations    |
      | partner_policy_beta   |
      | partner_sales         |
      | partner_unverified    |
      | partner_vijilan_api   |
      | organization_master   |
      | organization_operations|
      | organization_analyst  |
      | contact               |

  @unhappy_flow @regression @unit
  Scenario: Trial-stage users are invisible in the default partner user list
    Given a partner user exists with role "partner_trial"
    When the default partner user query is executed
    Then the user does not appear in the results

  # ---------------------------------------------------------------------------
  # partner_rule_40 - User search excludes subscriber/customer roles
  # ---------------------------------------------------------------------------

  @unhappy_flow @regression @unit
  Scenario Outline: Subscriber and customer roles do not appear in partner user search
    Given a user with role "<role>" exists
    When a staff member searches for users in the partner user list
    Then the user with role "<role>" does not appear in search results

    Examples:
      | role               |
      | customer_master    |
      | subscriber_analyst |

  # ---------------------------------------------------------------------------
  # partner_rule_41 - QBO icons visible only to admin and vijilan_bills
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario Outline: Admin and vijilan_bills users see QBO status icons on partner list
    Given a user with role "<role>" is logged in
    When the user views the partner list
    Then QuickBooks integration icons and QBO payment status are visible

    Examples:
      | role         |
      | admin        |
      | vijilan_bills|

  @unhappy_flow @regression @unit
  Scenario: vijilan_sales cannot see QBO status or payment information on partner list
    Given a user with role "vijilan_sales" is logged in
    When the user views the partner list
    Then QuickBooks integration icons and QBO payment status are not visible

  # ---------------------------------------------------------------------------
  # partner_rule_42 - CSV export column sets by role
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario Outline: Admin and vijilan_bills users receive full CSV with QBO and HubSpot columns
    Given a user with role "<role>" is logged in
    When the user exports the partner list as CSV
    Then the CSV includes columns for QBO status, HubSpot ID, employee count, company owner, and domain

    Examples:
      | role         |
      | admin        |
      | vijilan_bills|

  @unhappy_flow @regression @unit
  Scenario: Non-billing users receive CSV without QBO or HubSpot columns
    Given a user with role "vijilan_sales" is logged in
    When the user exports the partner list as CSV
    Then the CSV does not include QBO status or HubSpot ID columns

  # ---------------------------------------------------------------------------
  # partner_rule_43 - Role assignment restrictions by creator role
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: organization_master can assign organization-scoped roles to new users
    Given a user with role "organization_master" is logged in
    When the user creates a new partner user and selects role "organization_analyst"
    Then the user is created with role "organization_analyst"

  @unhappy_flow @regression @unit
  Scenario: organization_master cannot assign partner_master role to new users
    Given a user with role "organization_master" is logged in
    When the user attempts to assign role "partner_master" to a new user
    Then "partner_master" is not available in the role selection dropdown

  @happy_flow @regression @unit
  Scenario: partner_master can assign partner-scoped roles to new users
    Given a user with role "partner_master" is logged in
    When the user creates a new partner user and selects role "partner_operations"
    Then the user is created with role "partner_operations"

  # ---------------------------------------------------------------------------
  # partner_rule_44 - Google Workspace API integration
  # ---------------------------------------------------------------------------

  @happy_flow @regression @integration
  Scenario: Migration drush command syncs user sessions via Google Workspace API
    Given Drupal variables "google_workspace_base_url", "google_workspace_username", and "google_workspace_password" are configured
    When the migration drush command runs
    Then a POST request is sent to "{google_workspace_base_url}/users/login-by-id"
    And user sessions are synced successfully

  @unhappy_flow @regression @integration
  Scenario: Missing Google Workspace credentials cause API call to fail
    Given the Drupal variable "google_workspace_username" is not configured (empty string)
    When the migration drush command runs
    Then the API call uses empty string credentials and likely fails authentication

  # ---------------------------------------------------------------------------
  # partner_rule_45 - Location API uses misleadingly named variable
  # ---------------------------------------------------------------------------

  @happy_flow @regression @integration
  Scenario: Location API returns country, state, and city data when variable is correctly set
    Given "google_workspace_base_url" is set to the correct internal API base URL
    When the location API is called at "/api/v1/location/countries"
    Then country, state, and city lists are populated successfully

  @edge_case @integration
  Scenario: Misconfigured google_workspace_base_url causes location data fetch to fail silently
    Given "google_workspace_base_url" is set to the Google Workspace service URL instead of the internal API URL
    When the location API is called
    Then the location data fetch fails silently and no error is surfaced to the user

  # ---------------------------------------------------------------------------
  # partner_rule_46 - Hardcoded QBO company ID
  # ---------------------------------------------------------------------------

  @happy_flow @regression @integration
  Scenario: Admin clicks QBO link and is redirected to the correct QBO customer record
    Given a partner has a QBO customer record in company "c40"
    When an admin user clicks the QBO profile link for that partner
    Then the browser redirects to a URL containing the hardcoded company ID "c40"

  # ---------------------------------------------------------------------------
  # partner_rule_47 - SSL verification disabled on revamp API
  # ---------------------------------------------------------------------------

  @edge_case @integration
  Scenario: Revamp API call uses HTTP Basic Auth with SSL verification disabled
    Given the revamp API is configured with Basic Auth credentials
    When the revamp API call is made
    Then the request is sent with verify = false
    And a security note is flagged that TLS must be enforced at the infrastructure level

  # ---------------------------------------------------------------------------
  # partner_rule_48 - Approval notification email recipients
  # ---------------------------------------------------------------------------

  @happy_flow @regression @integration
  Scenario: Approval notification uses configured variable for recipients
    Given Drupal variable "vijilan_approve_partner_mail" is set to "custom-team@vijilan.com"
    When a partner is approved
    Then the approval notification email is sent to "custom-team@vijilan.com"

  @unhappy_flow @regression @integration
  Scenario: Approval notification falls back to hardcoded recipients when variable is not set
    Given Drupal variable "vijilan_approve_partner_mail" is not configured
    When a partner is approved
    Then the approval notification email is sent to "dg-onboarding@vijilan.com", "sales@vijilan.com", and "ricardo.paiva@vijilan.com"

  # ---------------------------------------------------------------------------
  # partner_rule_49 - Inconsistent fallback recipient lists between drush commands
  # ---------------------------------------------------------------------------

  @edge_case @integration
  Scenario: Migration command approval email does not include the named individual in fallback recipients
    Given Drupal variable "vijilan_approve_partner_mail" is not configured
    When the migration drush command triggers an approval email
    Then the email is sent to "dg-onboarding@vijilan.com" and "sales@vijilan.com" only
    And "ricardo.paiva@vijilan.com" does not receive the migration approval email

  # ---------------------------------------------------------------------------
  # partner_rule_50 - Validation email uses PHP mail() directly
  # ---------------------------------------------------------------------------

  @happy_flow @regression @integration
  Scenario: Validation email is sent with hardcoded sender and reply-to addresses
    Given a new partner sign-up triggers a validation email
    When the validation email is dispatched
    Then the email sender is "noreply@vijilan.com"
    And the reply-to is "support@vijilan.com"

  # ---------------------------------------------------------------------------
  # partner_rule_51 - New partner submission notifications
  # ---------------------------------------------------------------------------

  @happy_flow @regression @integration
  Scenario: New partner submission sends notification to sales and configured alternative address
    Given Drupal variable "vijilan_send_email_alternative" is set to "backup@vijilan.com"
    When a new partner submits the sign-up form
    Then a notification email is sent to "sales@vijilan.com"
    And a copy is sent to "backup@vijilan.com"

  @unhappy_flow @regression @integration
  Scenario: New partner submission sends only to sales when alternative address is not configured
    Given Drupal variable "vijilan_send_email_alternative" is not set
    When a new partner submits the sign-up form
    Then a notification email is sent only to "sales@vijilan.com"

  # ---------------------------------------------------------------------------
  # partner_rule_52 - Approval/denial email sent twice (primary + backup)
  # ---------------------------------------------------------------------------

  @happy_flow @regression @integration
  Scenario: Approval/denial email is sent to both primary and alternative recipients
    Given Drupal variable "vijilan_send_email_alternative" is set to "backup@vijilan.com"
    When a partner is approved or denied
    Then a notification email is sent to "dg-onboarding@vijilan.com" and "sales@vijilan.com"
    And a duplicate notification is sent to "backup@vijilan.com"

  # ---------------------------------------------------------------------------
  # partner_rule_53 - Hardcoded contact info in welcome email
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Partner receives welcome email with hardcoded account manager contact
    Given a partner is approved and a welcome email is triggered
    When the welcome email is sent
    Then the email body contains phone number "954-334-9988"
    And the email body contains a reference to account manager "David Carraro"
    And the email body contains a HubSpot meetings URL

  # ---------------------------------------------------------------------------
  # partner_rule_54 - Email validation token security
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Partner validates email within 72 hours using the validation link
    Given a partner receives a validation email with a base64-encoded token containing partner_id, uid, and timestamp
    When the partner clicks the link within 72 hours
    Then the account is validated

  @edge_case @unit
  Scenario: Base64 validation token can be decoded to reveal partner_id and uid
    Given a validation token is generated for a partner
    When the token string is base64-decoded
    Then partner_id and uid are readable from the decoded payload

  # ---------------------------------------------------------------------------
  # partner_rule_55 - Contract number auto-generation
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Contract number is auto-generated in format VPC-XXXX-YYYY
    Given a new partner is created with partner_id = 42 in year 2025
    When the contract number is generated
    Then the contract number is "VPC-0042-2025"

  @edge_case @unit
  Scenario: Partner ID exceeding 9999 produces a longer-than-expected contract number
    Given a new partner is created with partner_id = 10000 in year 2025
    When the contract number is generated
    Then the contract number is "VPC-10000-2025" (5 digits, exceeding standard format)

  # ---------------------------------------------------------------------------
  # partner_rule_56 - Hardcoded CRM/RMM/PSA list
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Staff selects from the available hardcoded CRM list when configuring a partner
    Given a staff member opens the partner configuration form
    When the CRM selection dropdown is displayed
    Then the available options include "Autotask", "ConnectWise", "Freshservice", and "Zendesk"

  # ---------------------------------------------------------------------------
  # partner_rule_57 - CSV export hardcoded path
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: CSV export file is written to the hardcoded server path
    Given the directory "/partner_portal/files/tmp/" exists and is writable
    When a staff member triggers the CSV export
    Then the exported file is written to "/partner_portal/files/tmp/" with a timestamp in the filename

  @unhappy_flow @regression @unit
  Scenario: CSV export fails when the hardcoded directory does not exist
    Given the directory "/partner_portal/files/tmp/" does not exist on the server
    When a staff member triggers the CSV export
    Then the CSV export fails with a file write error

  # ---------------------------------------------------------------------------
  # partner_rule_58 - Enterprise log parsers hardcoded
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario Outline: Hardcoded log parsers are available during enterprise service creation
    Given a staff member opens the enterprise service creation form
    When the log parser dropdown is displayed
    Then "<parser>" is available as a selection option

    Examples:
      | parser           |
      | aws-cloudtrail   |
      | falcon           |

  @unhappy_flow @regression @unit
  Scenario: Log parsers outside the hardcoded list cannot be selected without a code change
    Given a staff member opens the enterprise service creation form
    When the log parser dropdown is displayed
    Then parsers outside "aws-cloudtrail" and "falcon" are not available

  # ---------------------------------------------------------------------------
  # partner_rule_59 - Logo export hardcoded destination directory
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Logo export writes to hardcoded directory when it exists
    Given the directory "/var/www/html/v1/download/partner_logos/source/" exists and is writable
    When the logo export drush command runs for an approved partner
    Then the logo file is written to "/var/www/html/v1/download/partner_logos/source/"

  @unhappy_flow @regression @unit
  Scenario: Logo export fails when hardcoded directory does not exist
    Given the directory "/var/www/html/v1/download/partner_logos/source/" does not exist
    When the logo export drush command runs
    Then the export fails with a file write error

  # ---------------------------------------------------------------------------
  # partner_rule_60 - Moderation form Approve now routes to trial (behavioral change)
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Moderation form Approve button routes to trial stage via _partner_approve_to_trial()
    Given a partner is in stage "msa_signature"
    When a Vijilan staff member clicks the Approve button on the moderation form
    Then the partner enters stage "trial" (not "approved" directly)
    And the user is assigned roles "partner_trial" and "partner_master"

  @edge_case @unit
  Scenario: Legacy token approval bypasses trial and sets partner_master directly
    Given a partner is in stage "msa_signature"
    When the legacy approval token link is clicked
    Then the partner user is assigned role "partner_master" without passing through "trial" stage
    And the two approval paths (form vs token) produce different role and stage states

  # ---------------------------------------------------------------------------
  # partner_rule_61 - Complete default partner user role set
  # ---------------------------------------------------------------------------

  @happy_flow @regression @unit
  Scenario: Complete default partner user query role set is honored
    Given partner users exist with each of the 12 default roles
    When the default partner user query is executed without role filter
    Then users with roles "partner_billing", "partner_denied", "partner_master", "partner_operations", "partner_policy_beta", "partner_sales", "partner_unverified", "partner_vijilan_api", "organization_master", "organization_operations", "organization_analyst", and "contact" are all returned

  @unhappy_flow @regression @unit
  Scenario: partner_trial users are excluded from both Vijilan-side and partner-side default user queries
    Given partner users exist with role "partner_trial" on both Vijilan-side and partner-side
    When the default partner user query is executed on both sides
    Then users with role "partner_trial" do not appear in either query result
