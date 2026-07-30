@legacy_portal
Feature: MSP User Management
  As a partner administrator or Vijilan staff member
  I want to provision users, assign roles, manage team members, and control customer access
  So that the right people have the right access within the partner portal

  # -----------------------------------------------------------------------
  # Background
  # -----------------------------------------------------------------------

  Background:
    Given the Partner Portal is accessible and not in maintenance mode
    And the Keycloak SSO integration is enabled for the current portal URL

  # -----------------------------------------------------------------------
  # USER MANAGEMENT PAGE ACCESS — Role-based access control
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario Outline: Authorized roles can access the partner user management page
    Given I am logged in as a user with role "<role>"
    When I navigate to the partner user management page
    Then I should see the partner user list

    Examples:
      | role                |
      | admin               |
      | partner_master      |
      | organization_master |

  @regression @unhappy_flow
  Scenario Outline: Unauthorized roles are denied access to the partner user management page
    Given I am logged in as a user with role "<role>"
    When I navigate to the partner user management page
    Then I should be denied access

    Examples:
      | role               |
      | partner_sales      |
      | partner_operations |
      | partner_billing    |
      | subscriber_analyst |

  # -----------------------------------------------------------------------
  # USER LIST — Default query and role visibility
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Default partner user list displays users with standard partner roles
    Given I am logged in as a user with role "partner_master"
    And the partner org has users with roles including "partner_sales", "partner_operations", and "partner_billing"
    When I view the partner user management page
    Then I should see all users with standard partner roles in the list

  @regression @edge_case
  Scenario: Trial-stage users are invisible in the default partner user list
    Given I am logged in as a user with role "partner_master"
    And the partner org has a user with role "partner_trial"
    When I view the partner user management page
    Then the partner_trial user should not appear in the user list

  @regression @edge_case
  Scenario: Searching for a customer_master or subscriber_analyst user in the partner list returns no results
    Given I am logged in as a user with role "partner_master"
    When I search for a user who holds the role "customer_master"
    Then the search results should not contain that user

  # -----------------------------------------------------------------------
  # ADD USER — Visibility based on partner stage
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: The Add User button is visible on the partner detail page for an approved partner
    Given I am logged in as a user with role "admin"
    And I am viewing the detail page of a partner in "approved" stage
    When I look at the partner detail page
    Then I should see the "Add User" button

  @regression @unhappy_flow
  Scenario Outline: The Add User button is not shown for non-approved partner stages
    Given I am logged in as a user with role "admin"
    And I am viewing the detail page of a partner in "<stage>" stage
    When I look at the partner detail page
    Then I should not see the "Add User" button

    Examples:
      | stage               |
      | trial               |
      | waiting_validation  |
      | msa_signature       |
      | denied              |
      | canceled            |

  # -----------------------------------------------------------------------
  # USER CREATION — Username validation
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: A valid unique username within the allowed character range creates the user successfully
    Given I am logged in as a user with role "partner_master"
    And I am on the Add User form for an approved partner
    When I enter a username of 8 characters with no spaces or single-quotes
    And I submit the form
    Then the user account should be created successfully

  @regression @unhappy_flow
  Scenario Outline: Username failing length requirements is rejected on user creation
    Given I am logged in as a user with role "partner_master"
    And I am on the Add User form for an approved partner
    When I enter a username of "<length>" characters
    And I submit the form
    Then I should see a username length validation error

    Examples:
      | length |
      | 3      |
      | 65     |

  @regression @unhappy_flow
  Scenario: Username containing spaces is rejected on user creation
    Given I am logged in as a user with role "partner_master"
    And I am on the Add User form for an approved partner
    When I enter a username containing spaces
    And I submit the form
    Then I should see a username format validation error

  @regression @unhappy_flow
  Scenario: Username containing single-quotes is rejected on user creation
    Given I am logged in as a user with role "partner_master"
    And I am on the Add User form for an approved partner
    When I enter a username containing a single-quote character
    And I submit the form
    Then I should see a username format validation error

  @regression @unhappy_flow
  Scenario: A duplicate username is rejected on user creation
    Given I am logged in as a user with role "partner_master"
    And I am on the Add User form for an approved partner
    And a user with the same username already exists
    When I submit the form with the duplicate username
    Then I should see a username uniqueness validation error

  @regression @edge_case
  Scenario: The username input field maxlength is reduced when the partner identifier is long
    Given I am logged in as a user with role "partner_master"
    And I am on the Add User form for a partner with a long identifier
    When I view the username input field
    Then the maxlength attribute of the username field should be set so that the composed username stays within 60 characters

  # -----------------------------------------------------------------------
  # USER CREATION — Role assignment by creating user's role
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: partner_master can assign standard partner roles when creating a new user
    Given I am logged in as a user with role "partner_master"
    And I am on the Add User form for an approved partner
    When I view the role assignment dropdown
    Then the available roles should include "partner_master", "partner_operations", "partner_sales", and "contact"

  @regression @happy_flow
  Scenario: organization_master can assign organization-scoped roles when creating a new user
    Given I am logged in as a user with role "organization_master"
    And I am on the Add User form
    When I view the role assignment dropdown
    Then the available roles should include "organization_master", "organization_operations", and "organization_analyst"
    And the available roles should not include "partner_master" or "partner_sales"

  @regression @unhappy_flow
  Scenario: organization_master cannot assign partner_master or other partner roles to a new user
    Given I am logged in as a user with role "organization_master"
    And I am on the Add User form
    When I attempt to assign the role "partner_master" to a new user
    Then the role should not be available in the role assignment options

  # -----------------------------------------------------------------------
  # USER CREATION — Subscriber access control dropdown
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Subscriber access dropdown only shows subscriptions in active stages
    Given I am logged in as a user with role "partner_master"
    And I am on the Add User form for an approved partner
    And the partner has subscriptions in "ongoing", "qa", and "expired" stages
    When I view the subscriber access control dropdown
    Then the dropdown should contain subscriptions in "ongoing" and "qa" stages
    And the dropdown should not contain subscriptions in "expired" stage

  @regression @unhappy_flow
  Scenario Outline: Expired or terminal subscriptions are excluded from subscriber access assignment
    Given I am logged in as a user with role "partner_master"
    And I am on the Add User form for an approved partner
    And the partner has a subscription in "<stage>" stage
    When I view the subscriber access control dropdown
    Then that subscription should not appear in the dropdown

    Examples:
      | stage          |
      | expired        |
      | canceled       |
      | deleted        |
      | cancel_error   |

  # -----------------------------------------------------------------------
  # USER CREATION — Ticket email notification default by CRM
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Ticket email notification defaults to ON for partners not using ConnectWise
    Given I am logged in as a user with role "partner_master"
    And the partner CRM is set to a non-ConnectWise integration
    When I create a new partner user
    Then the ticket email notification preference should default to enabled

  @regression @unhappy_flow
  Scenario: Ticket email notification defaults to OFF for ConnectWise partners
    Given I am logged in as a user with role "partner_master"
    And the partner CRM is set to "ConnectWise"
    When I create a new partner user
    Then the ticket email notification preference should default to disabled

  # -----------------------------------------------------------------------
  # USER CREATION — Contact-only role skips activation email
  # -----------------------------------------------------------------------

  @regression @unhappy_flow
  Scenario: Creating a user with only the contact role does not send an activation email
    Given I am logged in as a user with role "partner_master"
    And I am on the Add User form for an approved partner
    When I create a new user and assign only the "contact" role
    Then no activation email should be sent to the new user

  @regression @happy_flow
  Scenario: Creating a user with any role other than contact-only sends an activation email
    Given I am logged in as a user with role "partner_master"
    And I am on the Add User form for an approved partner
    When I create a new user and assign the role "partner_sales"
    Then an activation email should be sent to the new user

  # -----------------------------------------------------------------------
  # USER CREATION — Reactivation of disabled accounts
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Creating a user with an email matching a disabled account reactivates the existing account
    Given I am logged in as a user with role "partner_master"
    And I am on the Add User form for an approved partner
    And a disabled user account exists with the same email address
    When I submit the Add User form with that email address
    Then the existing account should be reactivated rather than a new account being created

  @regression @edge_case
  Scenario: Reactivating a disabled account may restore its previous roles and data
    Given a disabled user account with stale role assignments exists for the email
    When the account is reactivated via the Add User form
    Then the previously assigned roles and profile data are restored as part of reactivation

  # -----------------------------------------------------------------------
  # SMS MFA — Phone number validation
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario Outline: Valid E.164 phone numbers are accepted for SMS MFA setup
    Given I am logged in as a user managing their MFA settings
    When I enter the phone number "<phone_number>" for SMS MFA
    Then the phone number should be accepted

    Examples:
      | phone_number   |
      | +15551234567   |
      | +447911123456  |
      | +5521987654321 |

  @regression @unhappy_flow
  Scenario Outline: Invalid phone number formats are rejected for SMS MFA setup
    Given I am logged in as a user managing their MFA settings
    When I enter the phone number "<phone_number>" for SMS MFA
    Then I should see a phone number format validation error

    Examples:
      | phone_number    |
      | 15551234567     |
      | +1555123        |
      | +155512345678901|

  # -----------------------------------------------------------------------
  # VIJILAN-SIDE PARTNER MANAGEMENT — User access to partner management area
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario Outline: Vijilan staff roles can access the top-level partner management area
    Given I am logged in as a user with role "<role>"
    When I navigate to the Vijilan partner management area
    Then I should be granted access

    Examples:
      | role             |
      | admin            |
      | msp_master       |
      | vijilan_master   |
      | vijilan_sales    |
      | vijilan_soc      |
      | vijilan_labs     |
      | vijilan_support  |

  @regression @unhappy_flow
  Scenario: A partner_master user cannot access the Vijilan partner management area
    Given I am logged in as a user with role "partner_master"
    When I navigate to the Vijilan partner management area
    Then I should be denied access

  @regression @unhappy_flow
  Scenario: msp_master cannot access the partner list page despite accessing the parent menu
    Given I am logged in as a user with role "msp_master"
    When I navigate to the partner list page within the management area
    Then I should be denied access

  # -----------------------------------------------------------------------
  # PARTNER CREATION — Role restrictions
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario Outline: Authorized Vijilan roles can create new partner records
    Given I am logged in as a user with role "<role>"
    When I navigate to the partner creation form
    Then I should be able to create a new partner record

    Examples:
      | role           |
      | admin          |
      | vijilan_master |
      | vijilan_sales  |

  @regression @unhappy_flow
  Scenario Outline: Non-authorized Vijilan roles cannot create new partner records
    Given I am logged in as a user with role "<role>"
    When I navigate to the partner creation form
    Then I should be denied access

    Examples:
      | role             |
      | vijilan_soc      |
      | vijilan_labs     |
      | vijilan_support  |

  # -----------------------------------------------------------------------
  # PARTNER APPROVAL WORKFLOW — Trial stage transition
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Vijilan staff approving a partner via the moderation form transitions the partner to trial stage
    Given I am logged in as a user with role "vijilan_master"
    And there is a partner with role "partner_unverified" awaiting moderation
    When I approve the partner via the moderation form
    Then the partner stage should be set to "trial"
    And the user should be assigned both "partner_trial" and "partner_master" roles

  @regression @edge_case
  Scenario: Clicking the approval token link a second time after the partner is already approved results in no action
    Given a partner is already in "approved" stage with partner_approved set
    When a second click on the approval token link is made
    Then the system should display "No action taken"
    And no stage or role change should occur

  @regression @edge_case
  Scenario: Token-based approval sets partner_master directly without going through trial stage
    Given I am a Vijilan staff member
    And a partner is awaiting approval
    When I use the legacy approval token link to approve the partner
    Then the user should be assigned the "partner_master" role directly
    And the partner should not pass through the "trial" stage

  # -----------------------------------------------------------------------
  # PARTNER DENIAL WORKFLOW — Role handling
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Denying a partner via the moderation form removes all partner_ roles and assigns partner_denied
    Given I am logged in as a user with role "vijilan_master"
    And there is a partner user with roles "partner_unverified" and "partner_master"
    When I deny the partner via the moderation form
    Then all roles prefixed with "partner_" should be removed from the user
    And the user should be assigned the "partner_denied" role

  @regression @edge_case
  Scenario: Token-based denial only assigns partner_denied without removing pre-existing non-partner roles
    Given a partner user has a non-partner role alongside their partner role
    When the denial is performed via the legacy token link
    Then the "partner_denied" role should be assigned
    And any pre-existing non-partner roles should remain on the user

  # -----------------------------------------------------------------------
  # PARTNER CANCELLATION — User role transitions
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Canceling a partner with a valid reason transitions all associated users to partner_denied
    Given I am logged in as a user with role "admin"
    And there is a partner with no active subscriptions
    When I cancel the partner with a reason of at least 5 characters
    Then the partner stage should be set to "canceled"
    And all associated partner users should have their roles changed to "partner_denied"
    And the cancellation reason should be logged in the partner history

  @regression @unhappy_flow
  Scenario: Cancellation reason shorter than 5 characters is rejected
    Given I am logged in as a user with role "admin"
    And there is a partner with no active subscriptions
    When I submit the cancellation form with a reason of fewer than 5 characters
    Then I should see the error message "The reason to cancellation must be longer than 5 characters"
    And the partner should not be canceled

  @regression @unhappy_flow
  Scenario: A partner with active subscriptions cannot be canceled
    Given I am logged in as a user with role "admin"
    And there is a partner with at least one active subscription
    When I navigate to the partner cancellation form
    Then I should see a warning indicating active subscriptions must be resolved first
    And the cancel action should be blocked

  # -----------------------------------------------------------------------
  # PARTNER PREFIX — Lock after prospect creation
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: A new partner with no existing prospects can have their prefix updated
    Given I am logged in as a user with role "admin"
    And I am editing a partner who has no associated prospects or subscribers
    When I submit a new partner prefix
    Then the new prefix should be saved successfully

  @regression @unhappy_flow
  Scenario: A partner prefix change is silently blocked when the partner already has prospects
    Given I am logged in as a user with role "admin"
    And I am editing a partner who has at least one associated prospect or subscriber
    When I submit a new partner prefix value
    Then the form should appear to succeed
    And the original prefix should remain unchanged without any user-facing error

  # -----------------------------------------------------------------------
  # MSP_MASTER ROLE — Subscriber access session sync
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: msp_master user logs in and their allowed_subscribers are synced from field_subscribers
    Given there is a user with role "msp_master"
    And the user's field_subscribers field contains a comma-separated list of subscriber IDs
    When the user completes SSO login
    Then the allowed_subscribers in the session should match the list of IDs from field_subscribers

  @regression @unhappy_flow
  Scenario: msp_master user with an empty field_subscribers field has no subscribers in session
    Given there is a user with role "msp_master"
    And the user's field_subscribers field is empty
    When the user completes SSO login
    Then the allowed_subscribers in the session should be an empty list

  @regression @edge_case
  Scenario: field_subscribers value with extra spaces around IDs is stored as-is without trimming
    Given there is a user with role "msp_master"
    And the user's field_subscribers field contains values with leading or trailing spaces around the commas
    When the user completes SSO login
    Then the allowed_subscribers in the session should contain the untrimmed ID segments

  # -----------------------------------------------------------------------
  # SSO LOGIN — Partner stage gates
  # -----------------------------------------------------------------------

  @regression @unhappy_flow
  Scenario: Active partner in new stage is blocked from SSO login until email validation is complete
    Given there is an active partner user whose partner stage is "new"
    When the user attempts SSO login
    Then the login should be blocked
    And the user should see an email validation required error message
    And the user should be redirected to the login page

  @regression @edge_case
  Scenario: Inactive partner in new stage bypasses the email validation SSO gate
    Given there is an inactive partner user whose partner stage is "new"
    When the user attempts SSO login
    Then the email validation check should be skipped
    And the login should not be blocked by the new-stage gate

  @regression @unhappy_flow
  Scenario: Trial partner without an active MSA signature is redirected to the MSA signature page after login
    Given there is a user with role "partner_trial" who has a partnerID in session
    And the partner has no MSA signature record with status 1
    When the user completes SSO login
    Then the user should be redirected to the MSA signature page

  @regression @happy_flow
  Scenario: Trial partner with an active MSA signature proceeds past the MSA gate after login
    Given there is a user with role "partner_trial" who has a partnerID in session
    And the partner has an MSA signature record with status 1
    When the user completes SSO login
    Then the user should proceed to their intended destination without MSA redirect

  @regression @edge_case
  Scenario: Trial partner without a partnerID in session data skips the MSA check entirely
    Given there is a user with role "partner_trial"
    And the session does not contain a partnerID
    When the user completes SSO login
    Then the MSA signature check should be skipped

  @regression @unhappy_flow
  Scenario: User with a blocked Drupal account is denied SSO login even when Keycloak authentication succeeds
    Given there is a user whose Drupal account status is blocked
    When the user successfully authenticates via Keycloak SSO
    Then the portal login should be denied
    And the user should see a "Your account is blocked" error message
    And the user should be redirected to the login page

  # -----------------------------------------------------------------------
  # KEYCLOAK ADMIN SESSION MANAGEMENT — Access control
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Admin role user can access the Keycloak Sessions management page
    Given I am logged in as a user with role "admin"
    When I navigate to the Keycloak Sessions admin page
    Then I should see the session management interface

  @regression @unhappy_flow
  Scenario Outline: Non-admin roles cannot access the Keycloak Sessions management page or its AJAX endpoints
    Given I am logged in as a user with role "<role>"
    When I navigate to the Keycloak Sessions admin page
    Then I should be denied access

    Examples:
      | role             |
      | partner_master   |
      | vijilan_master   |
      | vijilan_soc      |
      | msp_master       |

  # -----------------------------------------------------------------------
  # KEYCLOAK SYNC STATUS — Badge display in admin session UI
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: User with an active Keycloak session displays an Active Session badge in the admin session UI
    Given I am logged in as a user with role "admin"
    And I am viewing the Keycloak Sessions management page
    And a user has the has_active_session flag set
    When I look at that user's sync status badge
    Then I should see a green "Active Session" badge

  @regression @happy_flow
  Scenario: User with a Keycloak ID but no active session displays a Synced badge
    Given I am logged in as a user with role "admin"
    And I am viewing the Keycloak Sessions management page
    And a user has a keycloak_id but no active session
    When I look at that user's sync status badge
    Then I should see a "Synced" badge

  @regression @unhappy_flow
  Scenario: User with no Keycloak ID displays a Not Synced badge in the admin session UI
    Given I am logged in as a user with role "admin"
    And I am viewing the Keycloak Sessions management page
    And a user has no keycloak_id on record
    When I look at that user's sync status badge
    Then I should see a "Not synced" badge in a pending state

  # -----------------------------------------------------------------------
  # QBO VISIBILITY — Role-based access to payment status
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario Outline: Users with billing roles see QuickBooks integration icons and QBO payment status on the partner list
    Given I am logged in as a user with role "<role>"
    When I view the partner list
    Then I should see QuickBooks integration icons and payment status for partners

    Examples:
      | role         |
      | admin        |
      | vijilan_bills|

  @regression @unhappy_flow
  Scenario: vijilan_sales cannot see QBO payment status on the partner list
    Given I am logged in as a user with role "vijilan_sales"
    When I view the partner list
    Then I should not see QuickBooks integration icons or payment status information

  # -----------------------------------------------------------------------
  # CSV EXPORT — Role-based column sets
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario Outline: Users with billing roles receive a CSV export with full financial and CRM data columns
    Given I am logged in as a user with role "<role>"
    When I export the partner list as CSV
    Then the CSV should include columns for QBO status, HubSpot ID, employee count, company owner, and domain

    Examples:
      | role         |
      | admin        |
      | vijilan_bills|

  @regression @unhappy_flow
  Scenario: Non-billing users receive a CSV export without QBO or HubSpot columns
    Given I am logged in as a user with role "vijilan_sales"
    When I export the partner list as CSV
    Then the CSV should not include QBO status or HubSpot ID columns

  # -----------------------------------------------------------------------
  # CRM INTEGRATION ICONS — Approved partners only
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Approved partner row displays CRM integration status icons on the partner list
    Given I am logged in as a user with role "admin"
    And there is a partner in "approved" stage with a CRM configured
    When I view the partner list
    Then I should see CRM integration status icons for that partner

  @regression @unhappy_flow
  Scenario Outline: Non-approved partners do not show CRM integration status icons
    Given I am logged in as a user with role "admin"
    And there is a partner in "<stage>" stage with a CRM configured
    When I view the partner list
    Then no CRM integration status icons should be displayed for that partner

    Examples:
      | stage              |
      | trial              |
      | waiting_validation |
      | msa_signature      |
      | denied             |
