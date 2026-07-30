@legacy_portal
Feature: Authentication and Session Management
  As a partner portal user
  I want to securely authenticate and manage my session
  So that I can access the portal features appropriate to my role and account status

  # ─────────────────────────────────────────────────────────────────────────────
  # SSO Login Gate — Email Validation for New-Stage Partners
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: Active partner who completed email validation can log in via SSO
    Given a partner with partner_stage "active" and partner_status 1
    And the partner has completed email validation
    When the partner attempts SSO login
    Then the SSO login proceeds normally
    And the partner is granted access to the portal

  @regression @unhappy_flow
  Scenario: Active partner in new stage blocked from SSO login until email is validated
    Given a partner with partner_stage "new" and partner_status 1
    And the partner has not completed email validation
    When the partner attempts SSO login
    Then the partner sees the error message "Email validation required"
    And the partner is redirected to the login page

  @regression @edge_case
  Scenario: Inactive partner in new stage bypasses email validation gate
    Given a partner with partner_stage "new" and partner_status 0
    When the partner attempts SSO login
    Then the email validation gate is not triggered
    And the login flow continues to the next applicable check

  # ─────────────────────────────────────────────────────────────────────────────
  # SSO Login Gate — Trial MSA Signature Requirement
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: Trial partner with active MSA signature proceeds past login gate
    Given an authenticated user with role "partner_trial"
    And the session contains a valid partnerID
    And the partner has an MSA signature record with status 1
    When the post-login checks run
    Then the user proceeds to their intended destination
    And the MSA signature page redirect is not triggered

  @regression @unhappy_flow
  Scenario: Trial partner without any MSA signature is redirected to sign MSA
    Given an authenticated user with role "partner_trial"
    And the session contains a valid partnerID
    And no MSA signature record exists for this partner
    When the post-login checks run
    Then the user is redirected to "partner/msa_signature"

  @regression @unhappy_flow
  Scenario: Trial partner with inactive MSA signature record is redirected to sign MSA
    Given an authenticated user with role "partner_trial"
    And the session contains a valid partnerID
    And an MSA signature record exists for this partner with status 0
    When the post-login checks run
    Then the user is redirected to "partner/msa_signature"

  @regression @edge_case
  Scenario: Trial partner login MSA check is skipped when session lacks partnerID
    Given an authenticated user with role "partner_trial"
    And the session does not contain a partnerID
    When the post-login checks run
    Then the MSA signature check is skipped entirely
    And no redirect to the MSA signature page occurs

  @regression @edge_case
  Scenario: Non-trial partner is not subject to the MSA signature redirect
    Given an authenticated user with role "partner_master"
    And the session contains a valid partnerID
    And no MSA signature record exists for this partner
    When the post-login checks run
    Then the user proceeds to their intended destination without an MSA redirect

  # ─────────────────────────────────────────────────────────────────────────────
  # Blocked Account — Drupal Account Status Check
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: Active Drupal account can complete SSO login
    Given a user whose Drupal account status is active
    And Keycloak authentication succeeds for that user
    When the SSO login callback is processed
    Then the login is allowed to continue

  @regression @unhappy_flow
  Scenario: Blocked Drupal account is denied access even when Keycloak authenticates successfully
    Given a user whose Drupal account status is blocked
    And Keycloak authentication succeeds for that user
    When the SSO login callback is processed
    Then the user sees the error message "Your account is blocked"
    And the user is redirected to the login page
    And the authentication flow is aborted

  # ─────────────────────────────────────────────────────────────────────────────
  # SSO Feature Flag — Keycloak Enabled and URL Whitelist
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: SSO login button appears when Keycloak is enabled and portal URL is whitelisted
    Given the Keycloak SSO feature flag is enabled
    And the current portal URL is present in the Keycloak URL whitelist
    When a user visits the login page
    Then the SSO login button is displayed on the login form

  @regression @unhappy_flow
  Scenario: SSO login button is hidden when Keycloak feature flag is disabled
    Given the Keycloak SSO feature flag is disabled
    When a user visits the login page
    Then the SSO login button is not displayed on the login form

  @regression @unhappy_flow
  Scenario: SSO login button is hidden when portal URL is not in the Keycloak whitelist
    Given the Keycloak SSO feature flag is enabled
    And the current portal URL is not present in the Keycloak URL whitelist
    When a user visits the login page
    Then the SSO login button is not displayed on the login form

  # ─────────────────────────────────────────────────────────────────────────────
  # CSRF State Validation During OIDC Callback
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: OIDC callback with matching state parameter completes without warning
    Given a user initiates the SSO login flow
    And the state parameter stored in the session matches the state in the callback
    When the OIDC callback is received
    Then login proceeds without any CSRF warning logged
    And no authentication interruption occurs

  @regression @unhappy_flow
  Scenario: OIDC callback with mismatched state parameter logs a warning but allows login
    Given a user initiates the SSO login flow
    And the state parameter in the callback does not match the stored session state
    When the OIDC callback is received
    Then a CSRF mismatch warning is written to the system log
    And authentication continues without blocking the user
    And no user-facing error message is shown

  @regression @edge_case
  Scenario: OIDC callback with empty stored state logs a warning but allows login
    Given a user initiates the SSO login flow
    And the stored session state is empty
    When the OIDC callback is received
    Then a CSRF mismatch warning is written to the system log
    And authentication continues without blocking the user

  # ─────────────────────────────────────────────────────────────────────────────
  # JWT Token Validation
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: Valid three-part JWT token allows successful login
    Given Keycloak returns a JWT token with exactly three parts separated by dots
    And the payload base64-decodes to valid JSON
    When the token is validated
    Then the payload is accepted and login proceeds

  @regression @unhappy_flow
  Scenario Outline: JWT token with invalid structure blocks login
    Given Keycloak returns a JWT token with <part_count> parts
    When the token is validated
    Then an error is logged
    And login is blocked

    Examples:
      | part_count |
      | 2          |
      | 4          |
      | 1          |

  @regression @unhappy_flow
  Scenario: JWT token with malformed payload JSON blocks login
    Given Keycloak returns a JWT token with exactly three parts
    And the payload base64-decodes to invalid JSON
    When the token is validated
    Then an error is logged
    And login is blocked

  # ─────────────────────────────────────────────────────────────────────────────
  # Role-Based Session Data — MSP Master Subscriber Sync
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: MSP master user login syncs allowed_subscribers from field_subscribers
    Given an authenticated user with role "msp_master"
    And the user's field_subscribers field contains "sub1,sub2,sub3"
    When the post-login session setup runs
    Then the session allowed_subscribers contains exactly "sub1", "sub2", and "sub3"

  @regression @unhappy_flow
  Scenario: MSP master user with empty field_subscribers gets empty allowed_subscribers
    Given an authenticated user with role "msp_master"
    And the user's field_subscribers field is empty
    When the post-login session setup runs
    Then the session allowed_subscribers is set to an empty list

  @regression @edge_case
  Scenario: MSP master field_subscribers with extra whitespace stores values as-is without trimming
    Given an authenticated user with role "msp_master"
    And the user's field_subscribers field contains "sub1, sub2 ,sub3"
    When the post-login session setup runs
    Then the session allowed_subscribers contains "sub1", " sub2 ", and "sub3" exactly as stored

  # ─────────────────────────────────────────────────────────────────────────────
  # Admin Session Management Page Access Control
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: Admin user can access Keycloak Sessions management page
    Given a user with the "admin" role
    When the user navigates to the Keycloak Sessions admin page
    Then access is granted and the session list is displayed

  @regression @unhappy_flow
  Scenario Outline: Non-admin user is denied access to Keycloak Sessions management page
    Given a user with the "<role>" role
    When the user navigates to the Keycloak Sessions admin page
    Then access is denied

    Examples:
      | role               |
      | partner_master     |
      | vijilan_soc        |
      | vijilan_sales      |
      | partner_operations |
      | msp_master         |

  # ─────────────────────────────────────────────────────────────────────────────
  # User Sync Status Badges in Admin UI
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: User with an active session displays Active Session badge
    Given the admin is viewing the session management list
    And a user has the has_active_session flag set
    When the user's row is rendered
    Then the "Active Session" badge is shown in green

  @regression @unhappy_flow
  Scenario: User with a Keycloak ID but no active session displays Synced badge
    Given the admin is viewing the session management list
    And a user has a keycloak_id but no active session flag
    When the user's row is rendered
    Then the "Synced" badge is shown

  @regression @unhappy_flow
  Scenario: User without a Keycloak ID displays Not Synced badge
    Given the admin is viewing the session management list
    And a user has no keycloak_id
    When the user's row is rendered
    Then the "Not synced" badge is shown in pending state

  # ─────────────────────────────────────────────────────────────────────────────
  # HTTP Timeouts — Token Exchange
  # ─────────────────────────────────────────────────────────────────────────────

  @integration @unhappy_flow
  Scenario: Keycloak token exchange that exceeds 30 seconds causes login failure
    Given the Keycloak server is responding slowly
    When the authorization code to access token exchange takes longer than 30 seconds
    Then an HTTP timeout exception is raised
    And the login attempt fails with an appropriate error

  @integration @happy_flow
  Scenario: Keycloak token exchange that completes within 30 seconds succeeds
    Given the Keycloak server is responding normally
    When the authorization code to access token exchange completes within 30 seconds
    Then the token is exchanged successfully
    And login proceeds

  # ─────────────────────────────────────────────────────────────────────────────
  # HTTP Timeouts — User Sync Webhook
  # ─────────────────────────────────────────────────────────────────────────────

  @integration @unhappy_flow
  Scenario: Keycloak user sync webhook timeout is silently ignored and login continues
    Given a partner user completes SSO authentication
    And the Keycloak sync webhook at api/v1/webhook/keycloak-sync does not respond within 10 seconds
    When the post-login sync is attempted
    Then the sync timeout exception is silently swallowed
    And the Drupal login completes successfully without interruption
    And no user-facing error is shown

  @integration @happy_flow
  Scenario: Keycloak user sync webhook completes within 10 seconds on successful login
    Given a partner user completes SSO authentication
    And the Keycloak sync webhook responds within 10 seconds
    When the post-login sync is attempted
    Then the sync completes successfully
    And the Drupal login completes normally

  # ─────────────────────────────────────────────────────────────────────────────
  # HTTP Timeouts — Password Sync Webhook
  # ─────────────────────────────────────────────────────────────────────────────

  @integration @unhappy_flow
  Scenario: Password sync webhook timeout leaves Keycloak password out of sync
    Given a user changes their password in the portal
    And the password sync webhook at api/v1/webhook/keycloak-password-sync does not respond within 10 seconds
    When the password sync is attempted
    Then the sync timeout exception is raised
    And the Keycloak password may remain out of sync with the portal password

  # ─────────────────────────────────────────────────────────────────────────────
  # Remote Logout Webhook
  # ─────────────────────────────────────────────────────────────────────────────

  @integration @happy_flow
  Scenario: Remote logout webhook with valid secret clears Drupal sessions for the targeted user
    Given the logout webhook endpoint at api/v1/webhook/keycloak-logout is accessible
    And the calling service sends the correct webhook secret header
    When the webhook is invoked for a specific user
    Then the Drupal sessions for that user are cleared

  @integration @unhappy_flow
  Scenario: Remote logout webhook with invalid secret does not clear sessions
    Given the logout webhook endpoint at api/v1/webhook/keycloak-logout is accessible
    And the calling service sends an invalid webhook secret header
    When the webhook is invoked for a specific user
    Then the Drupal sessions for that user are not cleared

  # ─────────────────────────────────────────────────────────────────────────────
  # Maintenance Mode Login Bypass
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @unhappy_flow
  Scenario: Visitor is redirected to homepage during maintenance mode
    Given the portal is in maintenance mode
    And a visitor accesses the login page without the bypass parameter
    When the login page loads
    Then the visitor is redirected to the homepage

  @regression @edge_case
  Scenario: Internal staff can access login during maintenance mode using bypass parameter
    Given the portal is in maintenance mode
    And a visitor accesses the login page with the query parameter "access_mode=vijilan"
    When the login page loads
    Then the login form is displayed normally

  @regression @happy_flow
  Scenario: All users can access login when maintenance mode is off
    Given the portal is not in maintenance mode
    When a user visits the login page
    Then the login form is displayed normally

  # ─────────────────────────────────────────────────────────────────────────────
  # Sign Out — Logged-In User Accessing Password Reset
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @unhappy_flow
  Scenario: Logged-in user accessing the forgot-password page is automatically signed out
    Given a user is currently authenticated in the portal
    When the user navigates to the forgot-password page at /user/password
    Then the current session is destroyed
    And the user is treated as anonymous
    And the user is redirected back to the forgot-password page

  @regression @happy_flow
  Scenario: Anonymous user accesses the forgot-password page without session disruption
    Given the user is not authenticated
    When the user navigates to the forgot-password page at /user/password
    Then the forgot-password form is displayed normally with no redirect

  # ─────────────────────────────────────────────────────────────────────────────
  # Password Reset Gate — Partner Stage Waiting Validation
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @unhappy_flow
  Scenario: Partner in waiting_validation stage cannot reset their password
    Given a partner whose partner_stage is "waiting_validation"
    When the partner submits the forgot-password form
    Then the password reset is blocked
    And a generic message is displayed
    And the user is redirected to the login page

  @regression @happy_flow
  Scenario: Partner in approved stage can successfully request a password reset
    Given a partner whose partner_stage is "approved"
    When the partner submits the forgot-password form with their registered email
    Then the standard Drupal password reset flow proceeds
    And a reset link is sent to the partner's email

  # ─────────────────────────────────────────────────────────────────────────────
  # First-Login Account Setup Flow
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: User following a first-login link sees the stripped-down account setup form
    Given a user follows a first-login link containing a non-empty "pass-reset-token" query parameter
    When the account profile page loads
    Then only the password fields are displayed
    And all other profile fields are hidden
    And the form title shows "Account setup"

  @regression @happy_flow
  Scenario: User without first-login token sees the full profile form
    Given a user navigates to their profile page without a "pass-reset-token" query parameter
    When the account profile page loads
    Then the full profile form is displayed with all fields

  @regression @unhappy_flow
  Scenario: First-login account setup blocked when password field is left empty
    Given a user is on the first-login account setup form
    When the user submits the form without entering a password
    Then a form error "Oops! Enter a password" is shown
    And the form submission is blocked

  @regression @happy_flow
  Scenario: First-login account setup succeeds when a non-empty password is provided
    Given a user is on the first-login account setup form
    When the user submits the form with a valid non-empty password
    Then the account setup completes successfully

  # ─────────────────────────────────────────────────────────────────────────────
  # Mobile Notifications Default
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @unhappy_flow
  Scenario: New user with no mobile notifications record defaults to notifications disabled
    Given a user who has no mobile_notifications record in the database
    When post-login session setup runs
    Then the session mobile_notifications value is set to 0

  @regression @happy_flow
  Scenario: Existing user with mobile notifications record loads their stored preference
    Given a user who has a mobile_notifications record with value 1
    When post-login session setup runs
    Then the session mobile_notifications value is set to 1

  # ─────────────────────────────────────────────────────────────────────────────
  # Demo User Read-Only Enforcement
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @unhappy_flow
  Scenario: Demo partner user cannot save profile changes — UI save button is disabled
    Given a user with the "partner_demo" role is viewing their profile
    When the profile page renders
    Then the save button is disabled with a "cursor-not-allowed" style indicator

  @regression @unhappy_flow
  Scenario: Demo partner user profile form submission is blocked server-side
    Given a user with the "partner_demo" role
    When the user submits the profile form directly
    Then a form error "You cannot perform this action in the demo environment!" is shown
    And no profile data is saved

  @regression @happy_flow
  Scenario: Non-demo partner user can successfully save profile changes
    Given a user with the "partner_master" role
    When the user submits the profile form with valid data
    Then the form processes normally and data is saved

  # ─────────────────────────────────────────────────────────────────────────────
  # Re-Enrollment Workflow
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario Outline: Partner in denied or canceled stage triggers re-enrollment on first password setup
    Given a partner whose partner_stage is "<stage>"
    And the partner account is active
    And the partner has no password set yet
    When the partner sets up a password for the first time
    Then the partner_stage is updated to "waiting_verification"
    And an internal re-enrollment alert email is sent to the onboarding team

    Examples:
      | stage    |
      | denied   |
      | canceled |

  @regression @edge_case
  Scenario: Partner with existing password does not retrigger re-enrollment flow
    Given a partner who already has a password set
    When the partner updates their profile
    Then the re-enrollment logic is not triggered

  # ─────────────────────────────────────────────────────────────────────────────
  # Partner Stage — New Stage Email Validation (Inactive Partner Edge Case)
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @edge_case
  Scenario: Inactive partner with new stage bypasses email validation check on SSO login
    Given a partner with partner_stage "new" and partner_status 0
    When the partner attempts SSO login
    Then the new-stage email validation gate does not apply
    And the login flow continues past the email validation check

  # ─────────────────────────────────────────────────────────────────────────────
  # Session Management DataTables Default Page Size
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @unhappy_flow
  Scenario: Admin session user list defaults to 10 records per page when no length parameter is provided
    Given the admin is viewing the Keycloak Sessions user list
    And no "length" POST parameter is sent in the request
    When the user list data is loaded
    Then exactly 10 records are returned per page by default

  @regression @happy_flow
  Scenario: Admin session user list respects the provided length parameter for page size
    Given the admin is viewing the Keycloak Sessions user list
    And the request includes a "length" POST parameter with value 25
    When the user list data is loaded
    Then 25 records are returned per page

  # ─────────────────────────────────────────────────────────────────────────────
  # Partner ID Mismatch — Session Integrity Check
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @unhappy_flow
  Scenario: User with mismatched session partner_id and database partner record is redirected to front page
    Given a user whose session partner_id does not match the partner record resolved from the database
    When the user attempts to load the profile form
    Then the user is silently redirected to the front page
    And no error message is displayed

  @regression @happy_flow
  Scenario: User whose session partner_id matches the database partner record can load their profile
    Given a user whose session partner_id matches the resolved partner record in the database
    When the user navigates to their profile form
    Then the profile form loads normally

  # ─────────────────────────────────────────────────────────────────────────────
  # Masquerade — Partner Context in Impersonated Session
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: Admin masquerading as a partner user has partnerID correctly set in the session
    Given an admin initiates a masquerade session as a partner user with a valid field_partner_id
    When the masquerade session is established
    Then the session partnerID is set to the partner user's field_partner_id value
    And partner-contextual UI renders correctly during the masquerade

  @regression @edge_case
  Scenario: Admin masquerading as a user with no field_partner_id results in no partnerID in session
    Given an admin initiates a masquerade session as a user who has no field_partner_id
    When the masquerade session is established
    Then no partnerID is stored in the session
    And partner-contextual UI is not displayed during the masquerade

  @regression @happy_flow
  Scenario: Switchback menu item is visible only during an active masquerade session
    Given an admin is actively masquerading as another user
    When the admin views the navigation menu
    Then the switchback menu item is visible

  @regression @unhappy_flow
  Scenario: Switchback menu item is not visible when no masquerade session is active
    Given a user is browsing the portal without an active masquerade session
    When the user views the navigation menu
    Then the switchback menu item is not displayed

  # ─────────────────────────────────────────────────────────────────────────────
  # SSL Verification Security Configuration
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @edge_case
  Scenario: SSL verification is disabled by default for Keycloak token exchange and poses a production risk
    Given the keycloak_auth_verify_ssl variable has not been explicitly configured
    When the system reads the SSL verification setting
    Then SSL verification is set to FALSE
    And the token exchange proceeds without certificate validation

  @regression @happy_flow
  Scenario: SSL verification is enforced when keycloak_auth_verify_ssl is explicitly set to TRUE
    Given the keycloak_auth_verify_ssl variable is explicitly set to TRUE
    When the Keycloak token exchange HTTP client is initialized
    Then SSL certificate verification is enforced on the connection

  # ─────────────────────────────────────────────────────────────────────────────
  # Partner Approval and Trial Workflow
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: Partner approved via moderation form transitions to trial stage with correct roles
    Given a partner in "waiting_verification" stage with a user holding the "partner_unverified" role
    When a Vijilan staff member approves the partner via the moderation form
    Then the partner_stage is set to "trial"
    And the user's role is updated to include both "partner_trial" and "partner_master"
    And the user no longer holds the "partner_unverified" role

  @regression @happy_flow
  Scenario: Trial partner with payment added transitions to active stage
    Given a partner in "trial" stage with a user holding the "partner_trial" role
    When payment is added and the account is activated
    Then the partner_stage is set to "active"
    And the "partner_trial" role is removed from all associated users
    And the "partner_master" role is retained

  @regression @unhappy_flow
  Scenario: Trial partner is limited to one QA subscription
    Given an authenticated partner in "trial" stage
    And the partner already has one active QA subscription
    When the partner attempts to create a second subscription
    Then an error message "Trial limited to QA subscriptions only" is shown
    And the new subscription is not created

  @regression @happy_flow
  Scenario: Approved partner can create subscriptions without limit
    Given an authenticated partner in "approved" stage
    When the partner creates multiple subscriptions
    Then all subscriptions are created successfully without any limit error

  @regression @unhappy_flow
  Scenario Outline: Partners in non-approved and non-trial stages cannot create subscriptions
    Given an authenticated partner in "<stage>" stage
    When the partner attempts to create a subscription
    Then an error message "Account must be active to create subscriptions" is shown

    Examples:
      | stage               |
      | waiting_validation  |
      | waiting_verification|
      | denied              |
      | canceled            |
      | msa_signature       |

  # ─────────────────────────────────────────────────────────────────────────────
  # Partner Denial and Cancellation Role Management
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: Partner denied via moderation form has all partner roles replaced with partner_denied
    Given a partner user holding multiple "partner_" roles
    When a Vijilan staff member denies the partner via the moderation form
    Then all roles prefixed with "partner_" are removed
    And the user is assigned the "partner_denied" role

  @regression @unhappy_flow
  Scenario: Partner cancellation is blocked when the partner has active subscriptions
    Given a partner with one or more active subscriptions
    When a staff member attempts to cancel the partner
    Then a warning is displayed indicating active subscriptions must be resolved first
    And the cancellation is blocked

  @regression @happy_flow
  Scenario: Partner cancellation succeeds when no active subscriptions exist
    Given a partner with no active subscriptions
    And a cancellation reason of at least 5 characters is provided
    When a staff member submits the cancellation form
    Then the partner_stage is set to "canceled"
    And all associated user roles are changed to "partner_denied"
    And the cancellation reason is recorded in the partner history

  @regression @unhappy_flow
  Scenario: Partner cancellation is blocked when the cancellation reason is too short
    Given a partner with no active subscriptions
    And a cancellation reason of fewer than 5 characters is provided
    When a staff member submits the cancellation form
    Then a form error "The reason to cancellation must be longer than 5 characters" is shown
    And the cancellation is not processed

  # ─────────────────────────────────────────────────────────────────────────────
  # Moderation Token — One-Time Use Enforcement
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: First use of a moderation token performs the approval or denial action
    Given a partner whose moderation has not yet been completed
    And a valid moderation token link exists
    When the token link is clicked for the first time
    Then the corresponding approval or denial action is performed

  @regression @edge_case
  Scenario: Subsequent use of an already-processed moderation token results in no action
    Given a partner whose partner_stage is "approved" and partner_approved is set
    When the same moderation token link is clicked again
    Then no action is taken
    And the response displays "No action taken"

  # ─────────────────────────────────────────────────────────────────────────────
  # MFA Phone Number Validation
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario Outline: Valid E.164 phone number is accepted for SMS MFA setup
    Given a user is configuring SMS MFA
    When the user enters the phone number "<phone>"
    Then the phone number is accepted and MFA SMS setup proceeds

    Examples:
      | phone          |
      | +15551234567   |
      | +447911123456  |
      | +5511999998888 |

  @regression @unhappy_flow
  Scenario Outline: Invalid phone number format is rejected for SMS MFA setup
    Given a user is configuring SMS MFA
    When the user enters the phone number "<phone>"
    Then the phone number is rejected with a validation error

    Examples:
      | phone          |
      | 15551234567    |
      | +1555          |
      | +05551234567   |
      | 555-123-4567   |

  # ─────────────────────────────────────────────────────────────────────────────
  # User Activity Tracking
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario Outline: Recognized watchdog events are recorded in user activity history
    Given the system receives a watchdog event matching "<event_type>"
    When the activity history processor runs
    Then the event is recorded to the user's activity history

    Examples:
      | event_type     |
      | Session opened |
      | Session closed |
      | attempt failed |

  @regression @unhappy_flow
  Scenario: Unrecognized watchdog events are silently ignored and not recorded
    Given the system receives a watchdog event that does not match any tracked event type
    When the activity history processor runs
    Then no entry is written to the user's activity history
