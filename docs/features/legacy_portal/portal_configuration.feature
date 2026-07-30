@legacy_portal
Feature: Portal Configuration & White Labeling
  As a Vijilan administrator or authorized partner
  I want to configure portal branding, manage API keys, control feature flags, and maintain environment settings
  So that the partner portal behaves correctly, securely, and consistently for each partner instance

  # -----------------------------------------------------------------------
  # Background
  # -----------------------------------------------------------------------

  Background:
    Given the Partner Portal is accessible
    And I am operating in a known environment (production or dev)

  # -----------------------------------------------------------------------
  # SSO FEATURE FLAG — Keycloak Enabled and URL Whitelist
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: SSO login button appears when Keycloak is enabled and base URL is whitelisted
    Given the variable "keycloak_auth_enabled" is set to TRUE
    And the current portal base URL is present in the "keycloak_urls" whitelist
    When an unauthenticated user visits the login form
    Then the SSO login button is displayed on the login form

  @regression @unhappy_flow
  Scenario: SSO login button is hidden when Keycloak auth is globally disabled
    Given the variable "keycloak_auth_enabled" is set to FALSE
    And the current portal base URL is present in the "keycloak_urls" whitelist
    When an unauthenticated user visits the login form
    Then the SSO login button is not displayed on the login form

  @regression @unhappy_flow
  Scenario: SSO login button is suppressed when base URL is not in the whitelist
    Given the variable "keycloak_auth_enabled" is set to TRUE
    And the current portal base URL is NOT present in the "keycloak_urls" whitelist
    When an unauthenticated user visits the login form
    Then the SSO login button is not displayed on the login form
    And no error message is shown to the user about SSO being unavailable

  @regression @edge_case
  Scenario: Portal running on a non-whitelisted URL silently disables SSO with no user indication
    Given the variable "keycloak_auth_enabled" is set to TRUE
    And the portal is deployed at a URL not included in the "keycloak_urls" whitelist
    When an unauthenticated user visits the login form
    Then the login form renders with only username and password fields
    And there is no indication to the user that SSO has been disabled for this URL

  # -----------------------------------------------------------------------
  # SSL VERIFICATION CONFIGURATION — Keycloak Token Exchange
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: SSL verification is enforced on token exchange when explicitly configured for production
    Given the variable "keycloak_auth_verify_ssl" is set to TRUE
    When the portal processes an SSO login and performs the Keycloak token exchange
    Then SSL certificate verification is enforced on the HTTP token exchange call

  @regression @unhappy_flow
  Scenario: SSL verification defaults to disabled when the variable is not configured
    Given the variable "keycloak_auth_verify_ssl" has not been set
    When the portal processes an SSO login and performs the Keycloak token exchange
    Then the token exchange proceeds without SSL certificate verification

  @regression @unhappy_flow
  Scenario: Admin form ships with SSL verification defaulting to FALSE
    Given an administrator opens the Keycloak configuration admin form
    When they view the SSL verification setting without making any changes
    Then the SSL verification checkbox defaults to unchecked (FALSE)
    And the form documents this as a development-only default

  @regression @edge_case
  Scenario: Deploying without reviewing the admin form leaves production with SSL verification disabled
    Given the Keycloak admin form has never been explicitly configured
    And the environment is production
    When SSO logins are processed
    Then the token exchange runs with SSL verification disabled
    And no warning is surfaced to administrators about the insecure configuration

  # -----------------------------------------------------------------------
  # SSL VERIFICATION — Password Sync and User Sync Webhooks (Hardcoded)
  # -----------------------------------------------------------------------

  @regression @edge_case
  Scenario: Password sync webhook always sends data with SSL verification disabled regardless of config
    Given the variable "keycloak_auth_verify_ssl" is set to TRUE
    When a user changes their password and the sync webhook to devmsp-backend is triggered
    Then the password sync HTTP call is made with SSL verification hardcoded to FALSE
    And the "keycloak_auth_verify_ssl" variable setting does not affect this call

  @regression @edge_case
  Scenario: User-to-Keycloak sync webhook always runs with SSL verification disabled
    Given the variable "keycloak_auth_verify_ssl" is set to TRUE
    When a successful SSO login triggers the keycloak-sync webhook call
    Then the sync HTTP call is made with SSL verification hardcoded to FALSE

  # -----------------------------------------------------------------------
  # MAINTENANCE MODE BYPASS — Access Control Flag
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Login form is accessible to all users when maintenance mode is off
    Given the portal maintenance_mode variable is inactive
    When any user visits the login form
    Then the login form is rendered normally

  @regression @unhappy_flow
  Scenario: Visitors are redirected to the homepage when maintenance mode is active
    Given the portal maintenance_mode variable is active
    When a user visits the login form without the bypass parameter
    Then the user is redirected to the homepage

  @regression @edge_case
  Scenario: Internal staff can access the login form during maintenance mode using the bypass parameter
    Given the portal maintenance_mode variable is active
    When a user visits the login form with the query parameter "access_mode=vijilan"
    Then the login form is rendered and accessible

  @regression @edge_case
  Scenario: The maintenance mode bypass string is hardcoded and cannot be changed via configuration
    Given the portal maintenance_mode variable is active
    When a user visits the login form with query parameter "access_mode=custom_bypass"
    Then the user is redirected to the homepage
    And the bypass does not work for any value other than "vijilan"

  # -----------------------------------------------------------------------
  # ENVIRONMENT FLAG — Zendesk Sync (vijilan_sirius_online)
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Zendesk user sync runs on profile update when Sirius is offline
    Given the variable "vijilan_sirius_online" is set to 0
    And I am logged in as a user with a non-empty zendesk_id
    When I save my user profile
    Then the Zendesk user record is updated with my profile changes

  @regression @unhappy_flow
  Scenario: Zendesk user sync is skipped on profile update when Sirius is online
    Given the variable "vijilan_sirius_online" is set to 1
    And I am logged in as a user with a non-empty zendesk_id
    When I save my user profile
    Then the Zendesk sync is silently skipped
    And no error message is shown to the user

  @regression @edge_case
  Scenario: Zendesk sync is skipped for users without a Zendesk ID regardless of Sirius flag
    Given the variable "vijilan_sirius_online" is set to 0
    And I am logged in as a user with no zendesk_id configured
    When I save my user profile
    Then the Zendesk sync is silently skipped with no error or log entry

  # -----------------------------------------------------------------------
  # PARTNER SHARED KEY ENCRYPTION (AES Salt Configuration)
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Partner shared key is stored encrypted when the AES salt variable is configured
    Given the Drupal variable "vijilan_partner_shared_key_salt_p1" is set with a valid salt value
    When a partner shared key is submitted and saved
    Then the key is stored using AES_ENCRYPT at the database layer
    And the plaintext key does not appear in application logs

  @regression @unhappy_flow
  Scenario: Partner shared key encryption fails or is insecure when the salt variable is not configured
    Given the Drupal variable "vijilan_partner_shared_key_salt_p1" is not set
    When a partner shared key is submitted and saved
    Then the encryption uses a null or empty key
    And the stored key is not securely protected

  @regression @edge_case
  Scenario: Rotating the AES salt variable makes all previously stored shared keys unreadable
    Given the Drupal variable "vijilan_partner_shared_key_salt_p1" was previously set to "original_salt"
    And partner shared keys have been stored using that salt
    When the variable is changed to a new salt value "new_salt"
    Then existing partner shared keys cannot be decrypted
    And no automatic migration or re-encryption of old keys occurs

  # -----------------------------------------------------------------------
  # PARTNER LOGO UPLOAD — File Size and MIME Type Validation
  # -----------------------------------------------------------------------

  @regression @happy_flow @unit
  Scenario Outline: Valid logo files are accepted for upload
    Given I am logged in as a user with role "partner_master" or "admin"
    And I have a logo file of type "<mime_type>" and size "<size>"
    When I upload the logo file on the partner account edit form
    Then the logo is accepted and saved successfully

    Examples:
      | mime_type  | size    |
      | image/png  | 1 MB    |
      | image/jpeg | 4 MB    |
      | image/png  | 4194304 |

  @regression @unhappy_flow @unit
  Scenario: Logo upload is rejected when file size exceeds 4 MB
    Given I am logged in as a user with role "partner_master"
    And I have a logo file that is larger than 4 MB
    When I attempt to upload the logo file on the partner account edit form
    Then an exception is thrown and the save operation is aborted
    And the oversized logo file is not stored

  @regression @unhappy_flow @unit
  Scenario Outline: Logo upload is rejected for unsupported MIME types
    Given I am logged in as a user with role "partner_master"
    And I have a logo file with actual MIME type "<mime_type>"
    When I attempt to upload the logo file on the partner account edit form
    Then the upload is rejected with an "Invalid logo image!" error
    And the save operation is aborted

    Examples:
      | mime_type  |
      | image/gif  |
      | image/webp |
      | image/svg+xml |
      | application/pdf |

  @regression @edge_case
  Scenario: MIME type is detected from file content, not file extension
    Given I have a file with a ".png" extension but actual MIME type "image/gif"
    When I attempt to upload the file as a partner logo
    Then the upload is rejected because the actual file content MIME type is used for validation
    And the ".png" extension does not bypass the MIME type check

  # -----------------------------------------------------------------------
  # PORTAL BRANDING — Partner Logo Export Configuration
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Logo export processes only approved and active partners
    Given partners exist in various stages: "approved", "trial", "waiting_validation", "denied"
    When the logo export command is executed
    Then only partners with partner_status 1 and partner_stage "approved" have their logos exported
    And partners in "trial", "waiting_validation", or "denied" stages are silently excluded

  @regression @unhappy_flow
  Scenario: Logo export fails if the destination directory does not exist or is not writable
    Given the logo export destination directory does not exist at the configured server path
    When the logo export command is executed
    Then the export fails
    And the destination path cannot be changed without a code deployment

  # -----------------------------------------------------------------------
  # PARTNER PREFIX — Immutability Once Subscribers Exist
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Partner prefix can be updated when no subscribers exist
    Given I am logged in as "admin" or "partner_master"
    And the partner has no active prospects or subscribers (total_prospect equals 0)
    When I submit a new prefix value on the partner account edit form
    Then the prefix is updated and saved successfully

  @regression @unhappy_flow
  Scenario: Partner prefix change is silently blocked when subscribers already exist
    Given I am logged in as "admin" or "partner_master"
    And the partner has one or more existing prospects or subscribers
    When I submit a new prefix value on the partner account edit form
    Then the form appears to succeed
    But the original prefix is retained without change
    And no error or warning message is shown to me

  # -----------------------------------------------------------------------
  # ENVIRONMENT-BASED EMAIL ROUTING
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Partner name change notification emails go to production distribution lists in production
    Given the portal is running in a production environment
    And a partner_master user changes the partner name on the account edit form
    When the form is saved successfully
    Then a notification email is sent to "sales@vijilan.com" and "dg-onboarding@vijilan.com"
    And the email includes the old partner name, new partner name, and a link to the partner profile

  @regression @unhappy_flow
  Scenario: Partner name change notification emails are redirected in dev environment
    Given the portal is running in a dev environment
    And the Drupal variable "vijilan_send_email_alternative" is configured
    And a partner_master user changes the partner name on the account edit form
    When the form is saved successfully
    Then the notification email is sent only to the address in "vijilan_send_email_alternative"
    And the production distribution lists do not receive the email

  @regression @edge_case
  Scenario: Partner name change email fails silently in dev when alternative address is not configured
    Given the portal is running in a dev environment
    And the Drupal variable "vijilan_send_email_alternative" is not set
    And a partner_master user changes the partner name on the account edit form
    When the form is saved successfully
    Then the email destination is null
    And no notification email is delivered

  # -----------------------------------------------------------------------
  # APPROVAL EMAIL NOTIFICATIONS — Configurable Recipient List
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Partner approval notification uses configured recipient list when variable is set
    Given the Drupal variable "vijilan_approve_partner_mail" is set to "custom@example.com"
    When a partner is approved via the moderation form
    Then the approval notification email is sent to "custom@example.com"

  @regression @unhappy_flow
  Scenario: Partner approval notification falls back to hardcoded recipients when variable is not configured
    Given the Drupal variable "vijilan_approve_partner_mail" is not set
    When a partner is approved via the moderation form
    Then the approval notification email is sent to the hardcoded fallback addresses
    And the fallback includes "dg-onboarding@vijilan.com" and "sales@vijilan.com"

  @regression @happy_flow
  Scenario: New partner submission sends notification to sales and alternative addresses
    Given the Drupal variable "vijilan_send_email_alternative" is configured
    When a new partner completes the signup form and submits
    Then "sales@vijilan.com" receives a new partner notification email
    And the address in "vijilan_send_email_alternative" also receives a copy

  @regression @unhappy_flow
  Scenario: New partner submission sends notification only to sales when alternative is not configured
    Given the Drupal variable "vijilan_send_email_alternative" is not set
    When a new partner completes the signup form and submits
    Then only "sales@vijilan.com" receives the new partner notification email

  # -----------------------------------------------------------------------
  # APPROVAL/DENIAL NOTIFICATIONS — Dual-Send Redundancy
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Approval and denial notifications are sent twice as a redundancy measure
    Given the Drupal variable "vijilan_approve_partner_mail" is set
    And the variable "vijilan_send_email_alternative" is configured
    When a partner is approved or denied
    Then both the primary recipient list and the alternative address receive the notification email
    And this dual-send behavior is intentional for critical workflow emails

  @regression @unhappy_flow
  Scenario: Only primary recipients receive approval notification when alternative address is not configured
    Given the Drupal variable "vijilan_send_email_alternative" is not set
    When a partner is approved or denied
    Then only the primary recipient list receives the notification email

  # -----------------------------------------------------------------------
  # EMAIL VALIDATION TOKENS — Security and Expiry
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Partner receives and uses a validation email link within the communicated 72-hour window
    Given a new partner has been created and a validation email has been sent
    And the validation email contains a token-based link
    When the partner clicks the link within 72 hours
    Then the partner account is validated
    And portal access is granted after the validation gate

  @regression @edge_case
  Scenario: Email validation token is a reversible base64 string that exposes partner_id and user uid
    Given a partner validation email has been sent containing a base64-encoded token
    When the token is decoded using standard base64 decoding
    Then the token reveals the partner_id, user uid, and a Unix timestamp
    And no cryptographic signature or HMAC is present in the token

  @regression @edge_case
  Scenario: Validation token does not prevent forgery if partner_id and uid are known
    Given the token format is base64-encoded partner_id plus uid plus timestamp without signing
    When a token is constructed from known partner_id and uid values
    Then the constructed token may be accepted by the validation endpoint
    And the absence of a signed token is a recognized security limitation

  # -----------------------------------------------------------------------
  # HTTP TIMEOUT THRESHOLDS — Integration Calls
  # -----------------------------------------------------------------------

  @regression @unit
  Scenario: Keycloak token exchange fails authentication after 30-second timeout
    Given the portal is processing an SSO login
    When the Keycloak authorization server does not respond within 30 seconds
    Then an HTTP timeout exception is thrown
    And the authentication flow fails

  @regression @unit
  Scenario: Password sync webhook times out after 10 seconds
    Given a user has changed their password
    When the devmsp-backend password sync webhook does not respond within 10 seconds
    Then the webhook call times out
    And the Keycloak password may be out of sync with the portal password

  @regression @unit
  Scenario: User-to-Keycloak sync failure is silently ignored to prevent blocking login
    Given a successful SSO login triggers the keycloak-sync webhook
    When the sync call times out or errors after 10 seconds
    Then the exception is silently swallowed
    And the portal login continues normally
    And no user-facing error or admin alert is shown for the sync failure

  @regression @unit
  Scenario: Backend session management API calls time out after 15 seconds
    Given an admin is using the session management AJAX interface
    When the devmsp-backend does not respond within 15 seconds
    Then an HTTP timeout exception is thrown for the session management call

  # -----------------------------------------------------------------------
  # ROLE-BASED ACCESS — Admin Session Management
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Admin role can access the Keycloak Sessions management page
    Given I am logged in as a user with the "admin" role
    When I navigate to the Keycloak Sessions admin page
    Then access is granted
    And the session management interface is displayed

  @regression @unhappy_flow
  Scenario: Non-admin roles are denied access to the Keycloak Sessions management page
    Given I am logged in as a user with role "vijilan_master"
    When I navigate to the Keycloak Sessions admin page
    Then access is denied
    And I cannot access any AJAX sub-endpoints of the sessions page

  # -----------------------------------------------------------------------
  # KEYCLOAK SYNC STATUS DISPLAY — Badge States
  # -----------------------------------------------------------------------

  @regression @happy_flow @unit
  Scenario Outline: User Keycloak sync status badges display correct state in session management UI
    Given I am logged in as an admin and on the Keycloak Sessions management page
    And a user record has sync state "<sync_state>"
    When I view the user row in the session list
    Then the badge displayed is "<expected_badge>"
    And the badge color styling matches "<badge_style>"

    Examples:
      | sync_state                           | expected_badge   | badge_style |
      | has_active_session flag is set       | Active Session   | green       |
      | keycloak_id present, no active session | Synced         | standard    |
      | no keycloak_id present               | Not synced       | pending     |

  # -----------------------------------------------------------------------
  # QBO INTEGRATION — Access Control and Configuration
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Users with admin or vijilan_bills role can see QuickBooks integration status on partner list
    Given I am logged in as a user with role "vijilan_bills"
    When I view the partner list page
    Then QBO credit card status icons are visible for each partner row
    And QBO payment information columns are displayed

  @regression @unhappy_flow
  Scenario: Users without admin or vijilan_bills role cannot see QuickBooks integration status
    Given I am logged in as a user with role "vijilan_sales"
    When I view the partner list page
    Then QBO credit card status icons are not visible
    And QBO payment information is not shown

  @regression @edge_case
  Scenario: QuickBooks customer profile links use a hardcoded company ID in the URL
    Given I am logged in as an admin and viewing the partner list
    When I click a QBO customer profile link for any partner
    Then the URL contains the hardcoded QBO company ID "c40"
    And changing to a different QBO account instance would require a code deployment to fix the links

  # -----------------------------------------------------------------------
  # CSV EXPORT — Column Set Based on Role
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Admin and vijilan_bills users receive full CSV export with financial columns
    Given I am logged in as a user with role "admin" or "vijilan_bills"
    When I trigger the partner CSV export
    Then the downloaded CSV contains QBO status, HubSpot ID, employee count, company owner, and domain columns

  @regression @unhappy_flow
  Scenario: Non-billing users receive CSV export without financial or CRM columns
    Given I am logged in as a user with role "vijilan_sales"
    When I trigger the partner CSV export
    Then the downloaded CSV contains only the standard partner columns
    And QBO status, HubSpot ID, and company owner columns are absent

  # -----------------------------------------------------------------------
  # OIDC SCOPE CONFIGURATION — Hardcoded OAuth2 Scopes
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: OIDC authorization request includes openid, email, and profile scopes
    Given the portal is configured for Keycloak SSO
    When the portal initiates an OIDC authorization request to Keycloak
    Then the request includes exactly the scopes "openid email profile"
    And user claims available within these three scopes are returned in the token

  @regression @edge_case
  Scenario: Claims outside the three configured OIDC scopes are not returned
    Given the portal is configured for Keycloak SSO with scopes "openid email profile"
    And a downstream feature requires a custom attribute claim not in those scopes
    When SSO login completes
    Then the custom attribute claim is absent from the token payload
    And the downstream feature relying on the absent claim does not receive that data

  # -----------------------------------------------------------------------
  # CSRF STATE VALIDATION — OIDC Callback Behavior
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: OIDC callback with matching CSRF state parameter proceeds without warnings
    Given a user initiated an SSO login and a state parameter was stored in the session
    When the Keycloak OIDC callback arrives with a matching state parameter
    Then authentication continues normally
    And no CSRF warning is logged

  @regression @unhappy_flow
  Scenario: CSRF state mismatch logs a warning but does not block authentication
    Given a user initiated an SSO login and a state parameter was stored in the session
    When the Keycloak OIDC callback arrives with a mismatched state parameter
    Then a warning-level event is logged
    But authentication is not blocked and the login continues
    And no error is shown to the user

  @regression @edge_case
  Scenario: Missing session state in proxy or Docker environments generates CSRF warning without blocking login
    Given the portal is deployed behind a reverse proxy or in a Docker environment where session cookies can be lost
    When the OIDC callback arrives with an empty stored state value
    Then a warning-level event is logged
    And authentication still continues successfully

  # -----------------------------------------------------------------------
  # JWT VALIDATION — Structural Check Only
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: JWT token with valid three-part structure is accepted
    Given Keycloak has returned a JWT token with the standard header.payload.signature format
    When the portal decodes the token
    Then the payload is base64-decoded and parsed as JSON
    And the user identity data is extracted for session setup

  @regression @unhappy_flow
  Scenario Outline: JWT tokens with invalid structure are rejected and login fails
    Given Keycloak has returned a JWT token with "<structure_description>"
    When the portal attempts to decode the token
    Then an error-level event is logged
    And FALSE is returned
    And the login fails

    Examples:
      | structure_description              |
      | only two parts (header.payload)    |
      | four parts                        |
      | a single string with no delimiters |

  @regression @unhappy_flow
  Scenario: JWT token with a valid three-part structure but unparseable payload fails login
    Given Keycloak has returned a JWT token with three parts
    But the payload section is not valid base64-encoded JSON
    When the portal attempts to decode the token payload
    Then an error-level event is logged
    And the login fails

  @regression @edge_case
  Scenario: JWT tokens are not cryptographically verified — trust relies on HTTPS channel
    Given a JWT token has arrived with a valid three-part structure
    When the portal decodes and uses the token
    Then no cryptographic signature verification is performed on the token
    And no expiry claim verification is described in the token processing path
    And trust is placed entirely on the HTTPS token exchange channel

  # -----------------------------------------------------------------------
  # ALLOWED_SUBSCRIBERS — MSP Master Comma-Separated Configuration
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: MSP master user logs in and allowed_subscribers are populated from field_subscribers
    Given I am logged in as a user with role "msp_master"
    And the field_subscribers value is "sub001,sub002,sub003"
    When post-login processing runs
    Then the session allowed_subscribers is set to the array ["sub001", "sub002", "sub003"]

  @regression @unhappy_flow
  Scenario: MSP master with empty field_subscribers has an empty allowed_subscribers in session
    Given I am logged in as a user with role "msp_master"
    And the field_subscribers field is empty
    When post-login processing runs
    Then the session allowed_subscribers is set to an empty array
    And the user has access to no subscribers

  @regression @edge_case
  Scenario: field_subscribers values with extra whitespace are stored as-is without trimming
    Given I am logged in as a user with role "msp_master"
    And the field_subscribers value is "sub001, sub002 ,sub003"
    When post-login processing runs
    Then the session allowed_subscribers contains " sub002 " with surrounding spaces intact
    And this may cause subscriber ID matching to fail for that entry

  # -----------------------------------------------------------------------
  # HARDCODED CRM AND ENTERPRISE PRODUCT CONFIGURATION
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Staff can select from the supported CRM systems when configuring a partner
    Given I am logged in as a user with role "vijilan_master" or "admin"
    When I configure a CRM system for a partner
    Then I can select from the available CRM options including ConnectWise, Autotask, Freshservice, and Zendesk

  @regression @edge_case
  Scenario: Adding a new CRM integration requires a code deployment
    Given the portal has a hardcoded list of supported CRM systems
    When a new CRM or PSA system needs to be added to the available options
    Then the change cannot be made via portal configuration alone
    And a code deployment is required to add the new option

  @regression @happy_flow
  Scenario: Enterprise service creation allows selection from the four supported product families
    Given I am logged in as a user with role "admin" or "vijilan_support"
    When I create an enterprise service and select a product family
    Then I can select from the product families LI, LA, LR, and LRX

  @regression @edge_case
  Scenario: Enterprise service creation does not offer product families outside the hardcoded list
    Given I am logged in as a user with role "admin" or "vijilan_support"
    When I view the product family options for enterprise service creation
    Then products outside the LI, LA, LR, LRX families are not available
    And adding a new product family requires a code deployment

  # -----------------------------------------------------------------------
  # CONTRACT TERM AND NUMBER GENERATION
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Staff-created partner automatically receives a one-year contract term
    Given I am logged in as a user with role "vijilan_master" or "admin"
    When I create a new partner record
    Then the partner_contract_begins is set to the current date and time
    And the partner_contract_ends is set to exactly one year from creation

  @regression @edge_case
  Scenario: Contract term cannot be customized at partner creation — always defaults to one year
    Given I am logged in as a user with role "vijilan_master" or "admin"
    When I create a new partner record
    Then there is no input field to specify a custom contract term
    And the one-year term is applied automatically with no override mechanism

  @regression @happy_flow
  Scenario: Contract number is auto-generated in the format VPC-XXXX-YYYY
    Given a new partner record has been created with a numeric partner_id
    When the contract number is generated
    Then the contract number follows the pattern "VPC-" plus the partner_id zero-padded to 4 digits plus "-" plus the current year

  @regression @edge_case
  Scenario: Contract number format extends beyond expected length for partner IDs greater than 9999
    Given a partner record is created with a partner_id of 10000 or greater
    When the contract number is generated
    Then the XXXX portion exceeds 4 digits
    And the resulting contract number is longer than the standard format

  # -----------------------------------------------------------------------
  # PARTNER ACCOUNT NAME UNIQUENESS
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Partner account name is generated and truncated to 20 characters maximum
    Given a new partner is being created with a long name
    When the account identifier is generated
    Then the generated name is truncated to a maximum of 20 characters

  @regression @unhappy_flow
  Scenario: Name collision causes a 3-digit random suffix to be appended
    Given a partner account name would collide with an existing identifier
    When the system resolves the collision
    Then a random 3-digit numeric suffix is appended to the base name
    And the total identifier does not exceed 20 characters (17 base characters plus 3 suffix digits)

  # -----------------------------------------------------------------------
  # INTERNAL LOCATION API — Misleading Variable Name
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Countries, states, and cities are loaded from the internal location API
    Given the Drupal variable "google_workspace_base_url" is set to the correct internal API base URL
    When a partner account form loads and requires location data
    Then the countries, states, and cities dropdowns are populated from "/api/v1/location/countries"

  @regression @edge_case
  Scenario: Location API and Google Workspace share the same base URL variable creating misconfiguration risk
    Given both the Google Workspace API and the internal location API require separate base URLs
    When only the "google_workspace_base_url" variable is available for both configurations
    Then configuring one service may inadvertently break the other
    And the misleading variable name can cause administrators to misconfigure the location data endpoint

  # -----------------------------------------------------------------------
  # MOBILE NOTIFICATIONS — Default on New User Login
  # -----------------------------------------------------------------------

  @regression @happy_flow
  Scenario: Mobile notifications setting is loaded from database for returning users
    Given a user has a mobile_notifications record in the database with a stored value
    When the user logs in and post-login processing runs
    Then the mobile_notifications session value is set to the stored database value

  @regression @unhappy_flow
  Scenario: Mobile notifications defaults to disabled for new users with no record
    Given a new user has no mobile_notifications record in the database
    When the user logs in and post-login processing runs
    Then the mobile_notifications session value defaults to 0 (disabled)
