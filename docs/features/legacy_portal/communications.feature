@legacy_portal
Feature: Announcements and Communication Plans
  As a Vijilan staff member or partner portal user
  I want to ensure that all email notifications, announcements, and escalation contacts
  are delivered correctly and to the right recipients at each stage of the partner lifecycle
  So that stakeholders are informed of critical events without gaps or misrouting

  # ─────────────────────────────────────────────────────────────────────────────
  # Background
  # ─────────────────────────────────────────────────────────────────────────────

  Background:
    Given the Partner Portal is accessible and not in maintenance mode
    And the Keycloak SSO integration is enabled for the current portal URL

  # ─────────────────────────────────────────────────────────────────────────────
  # RE-ENROLLMENT ALERT EMAILS — Internal Onboarding Notification
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario Outline: Re-enrollment alert email is sent to the correct recipient list when a denied or canceled partner sets their first password
    Given a partner whose partner_stage is "<stage>"
    And the partner account is active
    And the partner has no password set yet
    And the "vijilan_approve_partner_mail" variable is configured with a recipient list
    When the partner sets up a password for the first time
    Then a re-enrollment alert email is sent to the configured "vijilan_approve_partner_mail" recipients
    And the email subject and body reference the re-enrollment event

    Examples:
      | stage    |
      | denied   |
      | canceled |

  @regression @unhappy_flow
  Scenario: Re-enrollment alert email falls back to hardcoded recipients when the vijilan_approve_partner_mail variable is not configured
    Given a partner whose partner_stage is "denied"
    And the partner account is active
    And the partner has no password set yet
    And the "vijilan_approve_partner_mail" variable is not configured
    When the partner sets up a password for the first time
    Then a re-enrollment alert email is sent to "dg-onboarding@vijilan.com" and "sales@vijilan.com"

  @regression @edge_case
  Scenario: Re-enrollment alert email is not sent when the partner already has a password set
    Given a partner whose partner_stage is "denied"
    And the partner account is active
    And the partner already has a password set
    When the partner updates their profile
    Then no re-enrollment alert email is sent

  @regression @edge_case
  Scenario: Re-enrollment alert email is not sent when the partner account is inactive
    Given a partner whose partner_stage is "denied"
    And the partner account is inactive
    And the partner has no password set yet
    When the partner attempts to set up a password
    Then no re-enrollment alert email is sent

  # ─────────────────────────────────────────────────────────────────────────────
  # PARTNER_UNVERIFIED FIRST PASSWORD — Dual Email Notification
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: partner_unverified user completing first password setup triggers dual email notification to approval list and alternative address
    Given a user with role "partner_unverified" with no password set and an active account
    And the "vijilan_approve_partner_mail" variable is configured
    And the "vijilan_send_email_alternative" variable is configured
    When the user completes the first-login password setup
    Then a notification email is sent to the "vijilan_approve_partner_mail" recipients
    And a backup copy is sent to the "vijilan_send_email_alternative" address

  @regression @unhappy_flow
  Scenario: partner_unverified first password setup sends only one email when the alternative address variable is not configured
    Given a user with role "partner_unverified" with no password set and an active account
    And the "vijilan_approve_partner_mail" variable is configured
    And the "vijilan_send_email_alternative" variable is not configured
    When the user completes the first-login password setup
    Then a notification email is sent to the "vijilan_approve_partner_mail" recipients
    And no second email is dispatched to an alternative address

  # ─────────────────────────────────────────────────────────────────────────────
  # PARTNER_SALES ACTIVATION — Welcome Email and Partner Master Confirmation
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: partner_sales user completing first password setup receives a welcome email
    Given a user with role "partner_sales" with no password set and an active account
    When the partner_sales user completes the first-login password setup
    Then a welcome email is sent to the partner_sales user's own email address

  @regression @happy_flow
  Scenario: partner_sales activation sends confirmation emails to all partner_master users in the same partner org
    Given a user with role "partner_sales" with no password set and an active account
    And the partner org has two "partner_master" users
    When the partner_sales user completes the first-login password setup
    Then activation confirmation emails are sent to all two "partner_master" users in the same org
    And no confirmation emails are sent to partner_master users from a different org

  @regression @unhappy_flow
  Scenario: partner_sales activation sends no confirmation emails when the partner org has no partner_master users
    Given a user with role "partner_sales" with no password set and an active account
    And the partner org has no "partner_master" users
    When the partner_sales user completes the first-login password setup
    Then a welcome email is sent to the partner_sales user
    And no activation confirmation emails are sent

  # ─────────────────────────────────────────────────────────────────────────────
  # PARTNER APPROVAL NOTIFICATIONS — Announcement to Staff
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: Partner approval notification is sent to the configured vijilan_approve_partner_mail address
    Given the "vijilan_approve_partner_mail" variable is set to a custom email list
    When a partner is approved via the moderation form
    Then the approval notification email is sent to the custom configured recipients

  @regression @unhappy_flow
  Scenario: Partner approval notification falls back to hardcoded recipients when vijilan_approve_partner_mail is not configured
    Given the "vijilan_approve_partner_mail" variable is not configured
    When a partner is approved via the moderation form
    Then the approval notification email is sent to "dg-onboarding@vijilan.com" and "sales@vijilan.com" and "ricardo.paiva@vijilan.com"

  @regression @happy_flow
  Scenario: Partner approval and denial notifications are sent to both primary and alternative addresses for redundancy
    Given the "vijilan_approve_partner_mail" variable is configured
    And the "vijilan_send_email_alternative" variable is configured
    When a partner approval or denial event occurs
    Then the notification email is sent to the primary approval recipients
    And a backup copy is sent to the alternative address

  @regression @unhappy_flow
  Scenario: Partner approval notification is only sent to primary recipients when alternative address is not configured
    Given the "vijilan_approve_partner_mail" variable is configured
    And the "vijilan_send_email_alternative" variable is not configured
    When a partner approval event occurs
    Then the notification email is sent only to the primary approval recipients
    And no backup copy is dispatched

  # ─────────────────────────────────────────────────────────────────────────────
  # PARTNER APPROVAL — Welcome Email to Partner with Hardcoded Contact Details
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: Approved partner receives a welcome email containing the account manager contact details
    Given a partner has been approved and a welcome email is triggered
    When the welcome email is delivered to the partner
    Then the email contains the phone number "954-334-9988"
    And the email references the account manager "David Carraro"
    And the email contains a HubSpot meetings URL for scheduling

  @regression @edge_case
  Scenario: Welcome email account manager details are hardcoded and cannot be updated without a deployment
    Given the welcome email is configured with hardcoded contact information
    When the welcome email is sent to a newly approved partner
    Then the contact details in the email reflect the hardcoded values regardless of any portal configuration

  # ─────────────────────────────────────────────────────────────────────────────
  # MIGRATION APPROVAL NOTIFICATIONS — Drush Command Email Routing
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: Migration command approval notification is sent to onboarding and sales addresses only
    Given the migration drush command transitions qualifying partners to approved status
    And the "vijilan_approve_partner_mail" variable is not configured
    When the migration command runs and approval emails are dispatched
    Then the approval notification email is sent to "dg-onboarding@vijilan.com" and "sales@vijilan.com"
    And the named individual "ricardo.paiva@vijilan.com" does not receive the migration approval email

  @regression @edge_case
  Scenario: Migration command approval email fallback recipients differ from the check-partner-awaiting-approval command fallback
    Given neither drush command has the "vijilan_approve_partner_mail" variable configured
    When the migration approval command sends notifications
    Then the migration command sends to "dg-onboarding@vijilan.com" and "sales@vijilan.com"
    And the check-partner-awaiting-approval command also sends to "ricardo.paiva@vijilan.com"

  # ─────────────────────────────────────────────────────────────────────────────
  # NEW PARTNER SIGNUP NOTIFICATIONS
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: New partner signup notification is sent to sales and the alternative address
    Given a new partner has submitted the signup form
    And the "vijilan_send_email_alternative" variable is configured
    When the signup notification is triggered
    Then a notification email is sent to "sales@vijilan.com"
    And a copy is sent to the "vijilan_send_email_alternative" address

  @regression @unhappy_flow
  Scenario: New partner signup notification is sent only to sales when the alternative address is not configured
    Given a new partner has submitted the signup form
    And the "vijilan_send_email_alternative" variable is not configured
    When the signup notification is triggered
    Then a notification email is sent to "sales@vijilan.com"
    And no copy is sent to an alternative address

  # ─────────────────────────────────────────────────────────────────────────────
  # PARTNER NAME CHANGE NOTIFICATIONS
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: Partner name change in production sends a notification email to sales and onboarding
    Given the portal is running in the production environment
    And a partner_master user changes the partner name on the account edit form
    When the form is submitted and the name change is saved
    Then a notification email is sent to "sales@vijilan.com" and "dg-onboarding@vijilan.com"
    And the email includes the old partner name, the new partner name, and a link to the partner profile

  @regression @happy_flow
  Scenario: Partner name change in dev environment redirects notification to the alternative address
    Given the portal is running in the development environment
    And the "vijilan_send_email_alternative" variable is configured
    And a partner_master user changes the partner name on the account edit form
    When the form is submitted and the name change is saved
    Then the notification email is sent to the "vijilan_send_email_alternative" address instead of the production distribution lists

  @regression @unhappy_flow
  Scenario: Partner name change in dev environment with no alternative address configured results in a failed or null email
    Given the portal is running in the development environment
    And the "vijilan_send_email_alternative" variable is not configured
    And a partner_master user changes the partner name on the account edit form
    When the form is submitted and the name change is saved
    Then the partner name change notification email has no valid destination and fails silently

  @regression @unhappy_flow
  Scenario: Partner name change notification is not sent when the partner name is unchanged on save
    Given a partner_master user views the account edit form
    And the partner name field is not modified
    When the form is submitted
    Then no partner name change notification email is sent

  # ─────────────────────────────────────────────────────────────────────────────
  # EMAIL VALIDATION TOKEN — Formal Announcement to New Partners
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: New partner signup triggers a validation email sent from the hardcoded noreply address
    Given a new partner has submitted the signup form with a valid email address
    When the system generates and sends the validation email
    Then the email is sent from "noreply@vijilan.com"
    And the reply-to address is "support@vijilan.com"
    And the email contains a validation link with the partner's identity encoded in the token

  @regression @happy_flow
  Scenario: Validation email token contains the partner_id, user uid, and a Unix timestamp
    Given a new partner has submitted the signup form
    When the validation email is generated
    Then the email token encodes the partner_id, user uid, and current Unix timestamp
    And the email communicates a 72-hour expiry window to the recipient

  @regression @edge_case
  Scenario: Validation email is sent via PHP mail bypassing Drupal mail system and its logging
    Given a new partner has submitted the signup form
    When the validation email is dispatched
    Then the email is sent via the native mail function bypassing any configured Drupal mail handlers
    And delivery failures for this email are harder to diagnose through Drupal logging

  @regression @edge_case
  Scenario: Validation token can be base64-decoded to reveal partner_id and uid without a signature check
    Given a validation email has been sent to a new partner
    When the token portion of the validation link is base64-decoded
    Then the partner_id and user uid are readable from the decoded token
    And no HMAC or cryptographic signature is present in the token

  # ─────────────────────────────────────────────────────────────────────────────
  # TICKET EMAIL NOTIFICATION — Partner User Preference
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: Partner user sees the ticket email notification toggle in their profile
    Given I am logged in as a user with role "partner_master"
    And my session contains a valid partnerID for an active partner
    When I navigate to "My Profile"
    Then I should see the ticket email notification checkbox

  @regression @unhappy_flow
  Scenario: Non-partner user does not see the ticket email notification toggle in their profile
    Given I am logged in as a user without a partner role
    When I navigate to "My Profile"
    Then I should not see the ticket email notification checkbox

  @regression @happy_flow
  Scenario: Non-ConnectWise partner user is created with ticket email notifications enabled by default
    Given a new portal user is being created for a partner whose CRM is not ConnectWise
    When the user account is created
    Then the ticket email notification setting defaults to enabled

  @regression @happy_flow
  Scenario: ConnectWise partner user is created with ticket email notifications disabled by default
    Given a new portal user is being created for a partner whose CRM is ConnectWise
    When the user account is created
    Then the ticket email notification setting defaults to disabled

  # ─────────────────────────────────────────────────────────────────────────────
  # TICKET NOTIFICATION — Profile Save for Partner Roles
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario Outline: Partner staff roles with a valid session partnerID can save their ticket notification preference
    Given I am logged in as a user with role "<role>"
    And my session contains a valid partnerID for an active partner
    When I update the ticket notification checkbox and submit the profile form
    Then the ticket notification preference is saved successfully

    Examples:
      | role               |
      | partner_master     |
      | partner_sales      |
      | partner_operations |

  @regression @unhappy_flow
  Scenario: Ticket notification preference is not saved when the session lacks a partnerID
    Given I am logged in as a user with role "partner_master"
    But my session does not contain a partnerID
    When I submit the profile form with an updated ticket notification preference
    Then the ticket notification field is not saved

  # ─────────────────────────────────────────────────────────────────────────────
  # CONTACT-ONLY USER — No Activation Email
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: A new user created with only the contact role does not receive an activation email
    Given a new user is being created in the partner portal
    And the only role assigned to the new user is "contact"
    When the user account is created
    Then the activation email is skipped for this user
    And no onboarding email is sent

  @regression @happy_flow
  Scenario: A new user created with a role other than contact-only receives an activation email
    Given a new user is being created in the partner portal
    And the user is assigned the "partner_sales" role
    When the user account is created
    Then the activation email is sent to the user

  # ─────────────────────────────────────────────────────────────────────────────
  # ESCALATION CONTACTS — Approval and Onboarding Recipient Lists
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: The approval notification recipient list is overridden when vijilan_approve_partner_mail is configured
    Given the "vijilan_approve_partner_mail" variable is set to "custom-team@vijilan.com"
    When a partner approval notification is triggered
    Then the email is sent to "custom-team@vijilan.com"
    And the hardcoded fallback addresses are not used

  @regression @unhappy_flow
  Scenario Outline: Hardcoded fallback addresses are used when vijilan_approve_partner_mail is not configured for key partner events
    Given the "vijilan_approve_partner_mail" variable is not configured
    When a "<event>" notification is triggered
    Then the email is sent to the hardcoded fallback address list

    Examples:
      | event                      |
      | re-enrollment alert        |
      | partner_unverified signup  |
      | partner approval           |

  @regression @edge_case
  Scenario: The hardcoded welcome email account manager contact cannot be changed at runtime
    Given a partner has been approved
    When the welcome email is sent
    Then the email contains the hardcoded phone number "954-334-9988" regardless of any runtime configuration
    And there is no portal setting to override the account manager name or contact URL in the email

  # ─────────────────────────────────────────────────────────────────────────────
  # ZENDESK PROFILE SYNC — Conditional on Sirius Flag
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: Zendesk user sync runs after profile update when Sirius is offline
    Given the "vijilan_sirius_online" variable is set to 0
    And the user has a non-empty "zendesk_id" field
    When the user saves their profile
    Then the Zendesk user record is updated with the new profile data

  @regression @unhappy_flow
  Scenario: Zendesk user sync is skipped when Sirius is online
    Given the "vijilan_sirius_online" variable is set to a non-zero value
    And the user has a non-empty "zendesk_id" field
    When the user saves their profile
    Then the Zendesk sync is silently skipped and no update is sent to Zendesk

  @regression @unhappy_flow
  Scenario: Zendesk user sync is silently skipped when the user has no zendesk_id
    Given the "vijilan_sirius_online" variable is set to 0
    And the user does not have a "zendesk_id" field value
    When the user saves their profile
    Then the Zendesk sync is silently skipped with no error or log entry

  @regression @happy_flow
  Scenario: Zendesk partner record is updated after partner profile save when zendesk_id is present
    Given a partner has a non-empty "partner_zendesk_id" field
    When a partner_master user saves the partner account edit form
    Then the Zendesk partner record is updated with the current partner data

  @regression @unhappy_flow
  Scenario: Zendesk partner sync is silently skipped when the partner has no zendesk_id
    Given a partner does not have a "partner_zendesk_id" field value
    When a partner_master user saves the partner account edit form
    Then the Zendesk partner sync is silently skipped with no error displayed

  # ─────────────────────────────────────────────────────────────────────────────
  # FORMAL ANNOUNCEMENT — Partner Denied via Moderation
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: Denied partner receives communication that their application was not approved
    Given a partner is in "waiting_verification" stage
    When a Vijilan staff member denies the partner via the moderation form
    Then the partner's users are assigned the "partner_denied" role
    And all roles prefixed with "partner_" are removed from the affected users

  @regression @edge_case
  Scenario: Token-based denial leaves non-partner roles intact unlike the form-based denial path
    Given a partner user holds a "partner_unverified" role and a non-partner additional role
    When the denial is performed via the legacy token link rather than the moderation form
    Then the user receives the "partner_denied" role
    And the non-partner role that was previously present is not removed

  # ─────────────────────────────────────────────────────────────────────────────
  # FORMAL ANNOUNCEMENT — Partner Cancellation Communication
  # ─────────────────────────────────────────────────────────────────────────────

  @regression @happy_flow
  Scenario: Partner cancellation is recorded in partner history with a reason
    Given a partner has no active subscriptions
    And a cancellation reason of at least 5 characters is provided
    When a Vijilan staff member submits the cancellation form
    Then the cancellation reason and stage change are recorded in the partner history log
    And all associated users are assigned the "partner_denied" role

  @regression @unhappy_flow
  Scenario: Partner cancellation cannot proceed with an empty or too-short reason
    Given a partner has no active subscriptions
    And the cancellation reason provided has fewer than 5 characters
    When a Vijilan staff member submits the cancellation form
    Then a form error "The reason to cancellation must be longer than 5 characters" is shown
    And the cancellation is not processed
    And no history entry is created

  # ─────────────────────────────────────────────────────────────────────────────
  # PASSWORD SYNC — Internal Webhook Communication
  # ─────────────────────────────────────────────────────────────────────────────

  @integration @happy_flow
  Scenario: Password sync webhook is called when a user changes their password
    Given a portal user changes their password
    And the password sync webhook at "api/v1/webhook/keycloak-password-sync" is available
    When the password change is saved
    Then the new password is transmitted to the backend webhook within 10 seconds
    And the Keycloak password is updated to match the portal password

  @integration @unhappy_flow
  Scenario: Password sync webhook timeout leaves Keycloak password out of sync with portal
    Given a portal user changes their password
    And the password sync webhook does not respond within 10 seconds
    When the password change is saved
    Then the sync timeout is raised
    And the portal password is saved but the Keycloak password may remain stale

  # ─────────────────────────────────────────────────────────────────────────────
  # KEYCLOAK SYNC ON LOGIN — Communication to Backend
  # ─────────────────────────────────────────────────────────────────────────────

  @integration @happy_flow
  Scenario: Keycloak sync webhook is called on every successful SSO login for partner users
    Given a partner user completes SSO login
    And the sync webhook at "api/v1/webhook/keycloak-sync" is available
    When the post-login processing runs
    Then the sync webhook is called to confirm or update the Keycloak account
    And the login completes normally

  @integration @unhappy_flow
  Scenario: Keycloak sync webhook failure on login is silently ignored and login still completes
    Given a partner user completes SSO login
    And the sync webhook at "api/v1/webhook/keycloak-sync" fails or times out
    When the post-login processing runs
    Then the webhook failure is silently swallowed
    And the partner user is still granted portal access
    And no user-facing error message is shown
    And no admin alert is triggered for the sync failure

  # ─────────────────────────────────────────────────────────────────────────────
  # REMOTE LOGOUT WEBHOOK — Forced Session Termination Communication
  # ─────────────────────────────────────────────────────────────────────────────

  @integration @happy_flow
  Scenario: Remote logout webhook with a valid shared secret terminates the targeted user's Drupal sessions
    Given the logout webhook at "api/v1/webhook/keycloak-logout" is publicly accessible
    And the calling service sends the correct shared webhook secret header
    When the webhook is invoked for a specific user
    Then the Drupal sessions for that user are cleared

  @integration @unhappy_flow
  Scenario: Remote logout webhook with an invalid shared secret does not clear sessions
    Given the logout webhook at "api/v1/webhook/keycloak-logout" is publicly accessible
    And the calling service sends an invalid or missing webhook secret header
    When the webhook is invoked for a specific user
    Then the Drupal sessions for that user are not cleared

  @integration @edge_case
  Scenario: Remote logout webhook endpoint is publicly reachable and relies entirely on the shared secret for security
    Given the logout webhook endpoint is deployed
    When an external party attempts to call the webhook endpoint without any authorization header
    Then the endpoint is reachable at the network level
    And security relies solely on the shared secret header validation to prevent unauthorized session clearing
