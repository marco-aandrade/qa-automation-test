@legacy_portal
Feature: User Account & Profile Management
  As a portal user (partner, demo, or customer role)
  I want to manage my account profile and password
  So that my information is accurate and my access is appropriately controlled

  # -----------------------------------------------------------------------
  # Background
  # -----------------------------------------------------------------------

  Background:
    Given the Partner Portal is accessible and not in maintenance mode
    And the Keycloak SSO integration is enabled for the current portal URL

  # -----------------------------------------------------------------------
  # PROFILE FORM VISIBILITY — Role-based rendering
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario Outline: Partner staff roles see partner and organizational context in the profile form
    Given I am logged in as a user with role "<role>"
    And my session contains a valid partnerID for an active partner
    When I navigate to "My Profile"
    Then I should see the partner information section
    And I should see the organizational context fields

    Examples:
      | role                |
      | partner_master      |
      | partner_sales       |
      | partner_operations  |
      | customer_master     |
      | subscriber_analyst  |
      | organization_analyst|

  @regression @unhappy_flow
  Scenario: User without a permitted role does not see partner or organizational sections
    Given I am logged in as a user with role "partner_billing"
    And my session contains a valid partnerID
    When I navigate to "My Profile"
    Then I should not see the partner information section
    And I should not see the organizational context fields

  @regression @happy_flow
  Scenario: Customer roles see subscriber and account info section
    Given I am logged in as a user with role "customer_master"
    And my session contains a valid partnerID for an active partner
    When I navigate to "My Profile"
    Then I should see the subscriber and account information section

  @regression @unhappy_flow
  Scenario: Partner staff roles do not see subscriber and account info section
    Given I am logged in as a user with role "partner_sales"
    And my session contains a valid partnerID for an active partner
    When I navigate to "My Profile"
    Then I should not see the subscriber and account information section

  @regression @happy_flow
  Scenario: Partner user sees ticket email notification toggle in profile
    Given I am logged in as a user with role "partner_master"
    And my session contains a valid partnerID for an active partner
    When I navigate to "My Profile"
    Then I should see the ticket email notification checkbox

  @regression @unhappy_flow
  Scenario: Non-partner user does not see ticket email notification toggle in profile
    Given I am logged in as a user without a partner role
    When I navigate to "My Profile"
    Then I should not see the ticket email notification checkbox

  @regression @happy_flow
  Scenario: Admin user sees raw Drupal profile form without custom UI overrides
    Given I am logged in as a user with role "admin"
    When I navigate to a user profile edit page
    Then I should see the standard Drupal form controls without partner customizations

  @regression @happy_flow
  Scenario: Non-admin user sees customized profile form
    Given I am logged in as a user with role "partner_master"
    When I navigate to "My Profile"
    Then I should see the customized partner profile form

  # -----------------------------------------------------------------------
  # DEMO USER RESTRICTIONS
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario Outline: Demo users see the profile save button disabled with a visual indicator
    Given I am logged in as a user with role "<demo_role>"
    When I navigate to "My Profile"
    Then the save button should be visually disabled
    And the save button should have a "cursor-not-allowed" style indicator

    Examples:
      | demo_role      |
      | partner_demo   |
      | customer_demo  |

  @regression @unhappy_flow
  Scenario: partner_demo user is blocked server-side when attempting to submit the profile form
    Given I am logged in as a user with role "partner_demo"
    When I submit the profile form bypassing the disabled save button
    Then I should see the error message "You cannot perform this action in the demo environment!"
    And no profile data should be saved

  @regression @edge_case
  Scenario: customer_demo user is only blocked at UI level but not server-side
    Given I am logged in as a user with role "customer_demo"
    When I submit the profile form bypassing the disabled save button
    Then the form submission should not be blocked by a server-side partner_demo check
    And the save button should be visually disabled to prevent standard UI submission

  # -----------------------------------------------------------------------
  # FIRST-LOGIN PASSWORD SETUP (pass-reset-token flow)
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: First-login link with pass-reset-token displays the Account Setup form
    Given I have received a first-login email containing a "pass-reset-token" link
    When I open the first-login link
    Then I should be shown the stripped-down "Account setup" form
    And most profile fields should be hidden
    And only password entry fields should be visible

  @regression @unhappy_flow
  Scenario: Navigating to the profile page without a pass-reset-token shows the full profile form
    Given I am logged in as a user with role "partner_master"
    When I navigate to "My Profile" without a "pass-reset-token" query parameter
    Then I should see the full profile form

  @regression @unhappy_flow
  Scenario: Submitting the Account Setup form with an empty password shows a validation error
    Given I am on the "Account setup" page via a first-login link
    When I leave the password field blank and submit the form
    Then I should see the error message "Oops! Enter a password"
    And the form should not be submitted

  @regression @unhappy_flow
  Scenario: Password strength meter warns when password is fewer than 6 characters
    Given I am on the "Account setup" page via a first-login link
    When I enter a password with fewer than 6 characters
    Then the password strength meter should display the hint "Make it at least 6 characters"

  @regression @edge_case
  Scenario: Any non-empty pass-reset-token value triggers Account Setup mode regardless of token validity
    Given I navigate to the profile page with a non-empty but invalid "pass-reset-token" parameter
    Then I should see the stripped-down "Account setup" form
    And the token value itself is not pre-validated by the form rendering logic

  # -----------------------------------------------------------------------
  # FORGOT PASSWORD / PASSWORD RESET WORKFLOW
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Anonymous user can access the forgot-password form normally
    Given I am not logged in
    When I navigate to "/user/password"
    Then I should see the forgot-password form

  @regression @unhappy_flow
  Scenario: Logged-in user visiting the forgot-password page is logged out and redirected back
    Given I am logged in as a user with role "partner_master"
    When I navigate to "/user/password"
    Then my session should be destroyed
    And I should be redirected back to the forgot-password page as an anonymous user

  @regression @unhappy_flow
  Scenario: Password reset is blocked for a partner in waiting_validation stage
    Given I am an anonymous user
    And there is a partner account in "waiting_validation" stage
    When I submit the forgot-password form with that partner's email
    Then the password reset should be blocked
    And I should see a generic message indicating the action cannot be completed
    And I should be redirected to the login page

  @regression @happy_flow
  Scenario: Password reset proceeds normally for a partner in an approved stage
    Given I am an anonymous user
    And there is a partner account in "approved" stage
    When I submit the forgot-password form with that partner's email
    Then the password reset flow should proceed normally

  # -----------------------------------------------------------------------
  # RE-ENROLLMENT WORKFLOW (denied / canceled partners)
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario Outline: Denied or canceled partner who sets a password triggers re-enrollment
    Given there is a partner account in "<stage>" stage with no password set and an active account status
    When the partner sets their password for the first time
    Then the partner stage should be updated to "waiting_verification"
    And a re-enrollment alert email should be sent to the internal onboarding team

    Examples:
      | stage    |
      | denied   |
      | canceled |

  @regression @unhappy_flow
  Scenario: Partner already having a password does not re-trigger the re-enrollment workflow
    Given I am logged in as a user with role "partner_master"
    And the partner account already has a password set
    When I update my profile
    Then the re-enrollment logic should not run
    And no re-enrollment alert email should be sent

  @regression @edge_case
  Scenario: Re-enrollment logic is skipped for inactive accounts even when no password is set
    Given there is a partner account in "denied" stage with no password set and an inactive account status
    When the partner attempts to set their password
    Then the re-enrollment workflow should not be triggered

  # -----------------------------------------------------------------------
  # PARTNER_UNVERIFIED FIRST PASSWORD SETUP — Dual email notification
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: partner_unverified user completing first password setup triggers dual email notification
    Given there is a user with role "partner_unverified" with no password set and an active account
    When the user completes the first-login password setup
    Then a notification email should be sent to the approval recipient list
    And a backup copy should be sent to the alternative email address

  @regression @happy_flow
  Scenario: partner_sales user completing first password setup receives a welcome email and triggers partner_master notifications
    Given there is a user with role "partner_sales" with no password set and an active account
    And the partner org has at least one "partner_master" user
    When the partner_sales user completes the first-login password setup
    Then a welcome email should be sent to the partner_sales user
    And activation confirmation emails should be sent to all partner_master users in the same org

  @regression @unhappy_flow
  Scenario: partner_sales user completing first password setup with no partner_master in the org sends no confirmation emails
    Given there is a user with role "partner_sales" with no password set and an active account
    And the partner org has no "partner_master" users
    When the partner_sales user completes the first-login password setup
    Then a welcome email should be sent to the partner_sales user
    And no activation confirmation emails should be sent

  # -----------------------------------------------------------------------
  # MAINTENANCE MODE BYPASS
  # -----------------------------------------------------------------------

  @regression @unhappy_flow
  Scenario: Visitor is redirected to the homepage when maintenance mode is active and no bypass parameter is present
    Given the portal is in maintenance mode
    When I navigate to the login page without any special query parameters
    Then I should be redirected to the homepage

  @regression @happy_flow
  Scenario: Internal staff can access the login page during maintenance mode with the bypass parameter
    Given the portal is in maintenance mode
    When I navigate to the login page with the query parameter "access_mode=vijilan"
    Then I should see the login form

  @regression @edge_case
  Scenario: Bypass string is case-sensitive and only the exact value grants access during maintenance
    Given the portal is in maintenance mode
    When I navigate to the login page with the query parameter "access_mode=Vijilan"
    Then I should be redirected to the homepage

  # -----------------------------------------------------------------------
  # PARTNER ACCOUNT EDIT FORM — Access control
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario Outline: Authorized roles can access the partner account edit form
    Given I am logged in as a user with role "<role>"
    When I navigate to "partner/account/edit"
    Then I should see the partner account edit form

    Examples:
      | role           |
      | admin          |
      | partner_master |

  @regression @unhappy_flow
  Scenario Outline: Unauthorized roles are denied access to the partner account edit form
    Given I am logged in as a user with role "<role>"
    When I navigate to "partner/account/edit"
    Then I should be denied access

    Examples:
      | role               |
      | partner_sales      |
      | partner_operations |
      | partner_demo       |
      | subscriber_analyst |

  @regression @happy_flow
  Scenario: Partner account edit form does not load for an inactive partner
    Given I am logged in as a user with role "partner_master"
    And the associated partner has an inactive status
    When I navigate to "partner/account/edit"
    Then I should be redirected to the front page

  # -----------------------------------------------------------------------
  # PARTNER ACCOUNT EDIT FORM — Field validation
  # -----------------------------------------------------------------------

  @regression @unhappy_flow
  Scenario: Submitting the partner account edit form without a billing contact shows a validation error
    Given I am logged in as a user with role "partner_master"
    And I am on the "partner/account/edit" page
    When I clear the billing contact field and submit the form
    Then I should see the error message "Billing Contact field is required"

  @regression @unhappy_flow
  Scenario: Submitting the partner account edit form without a technical contact shows a validation error
    Given I am logged in as a user with role "partner_master"
    And I am on the "partner/account/edit" page
    When I clear the technical contact field and submit the form
    Then I should see the error message "Technical Contact field is required"

  @regression @happy_flow
  Scenario: Selecting Other as CRM reveals the custom CRM text field
    Given I am logged in as a user with role "partner_master"
    And I am on the "partner/account/edit" page
    When I select "Other" from the CRM dropdown
    Then the "Other RMM/PSA" text field should become visible

  @regression @unhappy_flow
  Scenario: Selecting Other as CRM and leaving the custom field empty shows a validation error
    Given I am logged in as a user with role "partner_master"
    And I am on the "partner/account/edit" page
    When I select "Other" from the CRM dropdown
    And I leave the custom CRM text field empty
    And I submit the form
    Then I should see the error message "Other CRM field is required"

  @regression @happy_flow
  Scenario: Selecting a standard CRM hides the custom CRM text field and clears any prior value on save
    Given I am logged in as a user with role "partner_master"
    And I am on the "partner/account/edit" page
    And the CRM was previously set to "Other" with a custom value
    When I select a standard CRM option and submit the form
    Then the custom CRM value should be saved as empty
    And the "Other RMM/PSA" text field should be hidden

  # -----------------------------------------------------------------------
  # PARTNER LOGO UPLOAD
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario Outline: Valid image types are accepted for the partner logo upload
    Given I am logged in as a user with role "partner_master"
    And I am on the "partner/account/edit" page
    When I upload a logo file with MIME type "<mime_type>" that is under 4 MB
    And I submit the form
    Then the logo should be saved successfully

    Examples:
      | mime_type  |
      | image/png  |
      | image/jpeg |

  @regression @unhappy_flow
  Scenario Outline: Invalid image types are rejected for the partner logo upload
    Given I am logged in as a user with role "partner_master"
    And I am on the "partner/account/edit" page
    When I upload a logo file with MIME type "<mime_type>"
    Then the upload should be rejected with an "Invalid logo image!" error
    And the form save should be aborted

    Examples:
      | mime_type  |
      | image/gif  |
      | image/webp |
      | image/svg+xml |

  @regression @unhappy_flow
  Scenario: Logo file exceeding 4 MB is rejected
    Given I am logged in as a user with role "partner_master"
    And I am on the "partner/account/edit" page
    When I upload a logo file larger than 4 MB
    Then the upload should be rejected with a file size error
    And the form save should be aborted

  @regression @edge_case
  Scenario: Logo MIME type is validated from file content, not extension
    Given I am logged in as a user with role "partner_master"
    And I am on the "partner/account/edit" page
    When I upload a file with a ".png" extension but with a GIF MIME content type
    Then the upload should be rejected with an "Invalid logo image!" error

  # -----------------------------------------------------------------------
  # PARTNER ID / SESSION CONSISTENCY
  # -----------------------------------------------------------------------

  @regression @unhappy_flow
  Scenario: Mismatch between session partner_id and database partner record redirects user to front page
    Given I am logged in as a user with a stale or mismatched partner_id in session
    When I navigate to "My Profile"
    Then I should be silently redirected to the front page
    And no error message should be displayed

  @regression @unhappy_flow
  Scenario: User without a partnerID in session does not see partner-contextual UI regardless of role
    Given I am logged in as a user with role "partner_master"
    But my session does not contain a partnerID
    When I navigate to "My Profile"
    Then I should not see the partner information section

  # -----------------------------------------------------------------------
  # MASQUERADE / IMPERSONATION SESSION HANDLING
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Admin masquerading as a partner user has partner context loaded in session
    Given I am logged in as a user with role "admin"
    When I switch to a partner user who has a valid field_partner_id via masquerade
    Then the partnerID should be present in the impersonated session
    And the partner-contextual UI should render correctly

  @regression @unhappy_flow
  Scenario: Admin masquerading as a user without field_partner_id does not get partner context
    Given I am logged in as a user with role "admin"
    When I switch to a user who has no field_partner_id via masquerade
    Then the partnerID should not be present in the impersonated session
    And the partner-contextual UI should not render

  @regression @happy_flow
  Scenario: The switchback menu item is visible during an active masquerade session
    Given I am logged in as a user with role "admin"
    And I have an active masquerade session impersonating a partner user
    When I view any portal page
    Then the "Switch back" menu item should be visible

  @regression @unhappy_flow
  Scenario: The switchback menu item is hidden when no masquerade session is active
    Given I am logged in as a user with role "admin"
    And I do not have an active masquerade session
    When I view any portal page
    Then the "Switch back" menu item should not be visible

  # -----------------------------------------------------------------------
  # PROFILE SAVE — Partner-specific fields
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario Outline: Partner staff roles with session partnerID can save ticket notification and location fields
    Given I am logged in as a user with role "<role>"
    And my session contains a valid partnerID
    When I update the ticket notification preference and location on the profile form
    And I submit the form
    Then the ticket notification and location fields should be saved

    Examples:
      | role               |
      | partner_master     |
      | partner_sales      |
      | partner_operations |

  @regression @unhappy_flow
  Scenario: Profile save for partner fields is skipped when partnerID is absent from session
    Given I am logged in as a user with role "partner_master"
    But my session does not contain a partnerID
    When I submit the profile form
    Then the ticket notification and location fields should not be saved

  @regression @happy_flow
  Scenario Outline: Customer roles trigger the customer-context save path for location and notification fields
    Given I am logged in as a user with role "<role>"
    When I update the location and notification fields on the profile form
    And I submit the form
    Then the fields should be saved via the customer profile save path

    Examples:
      | role                 |
      | customer_master      |
      | subscriber_analyst   |
      | organization_analyst |

  # -----------------------------------------------------------------------
  # SUCCESS PAGE ACCESS CONTROL (partner/account/edit/successful)
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario Outline: Authorized roles can access the partner account edit success page
    Given I am logged in as a user with role "<role>"
    When I navigate directly to "partner/account/edit/successful"
    Then I should see the success page

    Examples:
      | role           |
      | admin          |
      | partner_master |

  @regression @unhappy_flow
  Scenario: Lower-privilege users cannot access the partner account edit success page directly
    Given I am logged in as a user with role "partner_sales"
    When I navigate directly to "partner/account/edit/successful"
    Then I should be denied access

  # -----------------------------------------------------------------------
  # MY PROFILE MENU — Access gate
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Authenticated user can access the My Profile menu item
    Given I am logged in as any authenticated user
    When I look at the portal navigation
    Then the "My Profile" menu item should be accessible

  @regression @unhappy_flow
  Scenario: Anonymous user cannot access the My Profile section
    Given I am not logged in
    When I navigate to the My Profile page
    Then I should be denied access or redirected to the login page
