@legacy_portal
Feature: CRM and Finance Integrations (Zendesk, HubSpot, QuickBooks Online)
  As a Vijilan staff member or partner administrator
  I need the portal to correctly synchronize partner and user data with Zendesk, HubSpot, and QuickBooks Online
  So that billing records, CRM contacts, and integration statuses remain accurate and consistent

  Background:
    Given the Partner Portal is accessible
    And the Keycloak SSO integration is active

  # ---------------------------------------------------------------------------
  # ZENDESK USER SYNC ON PROFILE SAVE
  # ---------------------------------------------------------------------------

  @regression @integration @happy_flow
  Scenario: Zendesk user record is updated when a user with a Zendesk ID saves their profile
    Given a partner user exists with a non-empty "zendesk_id" field
    And the Drupal variable "vijilan_sirius_online" is set to "0"
    When the user saves their profile form
    Then the portal sends an update request to the Zendesk API for that user's record
    And the Zendesk record reflects the latest profile data

  @regression @integration @unhappy_flow
  Scenario: Zendesk user sync is silently skipped when the user has no Zendesk ID
    Given a partner user exists with an empty "zendesk_id" field
    And the Drupal variable "vijilan_sirius_online" is set to "0"
    When the user saves their profile form
    Then no Zendesk API request is made for that user
    And the profile save completes without error

  @regression @integration @unhappy_flow
  Scenario: Zendesk user sync is skipped when the Sirius migration flag is active
    Given a partner user exists with a non-empty "zendesk_id" field
    And the Drupal variable "vijilan_sirius_online" is set to "1"
    When the user saves their profile form
    Then no Zendesk API request is made for that user
    And the profile save completes without error

  @regression @integration @happy_flow
  Scenario: Zendesk partner record is updated after a partner profile save with a Zendesk org ID
    Given an active partner record exists with a non-empty "partner_zendesk_id"
    And the Drupal variable "vijilan_sirius_online" is set to "0"
    When a partner_master user saves the partner account edit form
    Then the portal sends an update request to the Zendesk API for that partner's organization record
    And the Zendesk organization record reflects the updated partner data

  @regression @integration @unhappy_flow
  Scenario: Zendesk partner sync is silently skipped when the partner has no Zendesk org ID
    Given an active partner record exists with an empty "partner_zendesk_id"
    And the Drupal variable "vijilan_sirius_online" is set to "0"
    When a partner_master user saves the partner account edit form
    Then no Zendesk organization API request is made
    And the partner account save completes without error

  # ---------------------------------------------------------------------------
  # ZENDESK SYNC FEATURE FLAG (SIRIUS MIGRATION)
  # ---------------------------------------------------------------------------

  @regression @unit @happy_flow
  Scenario: Zendesk sync runs when Sirius is offline (vijilan_sirius_online = 0)
    Given the Drupal variable "vijilan_sirius_online" equals "0"
    And a partner user with a non-empty "zendesk_id" updates their profile
    When the profile form is submitted
    Then the Zendesk sync function is invoked

  @regression @unit @unhappy_flow
  Scenario: Zendesk sync is suppressed when Sirius is online (vijilan_sirius_online non-zero)
    Given the Drupal variable "vijilan_sirius_online" equals "1"
    And a partner user with a non-empty "zendesk_id" updates their profile
    When the profile form is submitted
    Then the Zendesk sync function is NOT invoked
    And no error or warning is displayed to the user

  # ---------------------------------------------------------------------------
  # CRM INTEGRATION STATUS ICONS ON PARTNER LIST
  # ---------------------------------------------------------------------------

  @regression @unit @happy_flow
  Scenario: CRM integration status icons are visible for approved partners
    Given a partner exists with partner_stage "approved"
    And the partner has CRM integrations configured for ConnectWise and Zendesk
    When a Vijilan staff member views the partner list
    Then CRM integration status icons are displayed in that partner's row

  @regression @unit @unhappy_flow
  Scenario: CRM integration status icons are not shown for non-approved partners
    Given a partner exists with partner_stage "trial"
    And the partner has a CRM integration configured
    When a Vijilan staff member views the partner list
    Then no CRM integration status icons are displayed in that partner's row

  @regression @unit @unhappy_flow
  Scenario Outline: CRM integration icons are hidden for non-approved partner stages
    Given a partner exists with partner_stage "<stage>"
    And the partner has a CRM integration configured
    When a Vijilan staff member views the partner list
    Then no CRM integration status icons are displayed in that partner's row

    Examples:
      | stage                |
      | waiting_validation   |
      | waiting_verification |
      | msa_signature        |
      | denied               |
      | canceled             |

  # ---------------------------------------------------------------------------
  # CRM SELECTION: OTHER RMM/PSA FIELD LOGIC
  # ---------------------------------------------------------------------------

  @regression @unit @happy_flow
  Scenario: "Other RMM/PSA" text field is revealed when partner selects "Other" as CRM
    Given a partner_master user is editing the partner account form
    When the user selects "Other" from the CRM/RMM/PSA dropdown
    Then the "Other RMM/PSA" text input field becomes visible

  @regression @unit @unhappy_flow
  Scenario: "Other RMM/PSA" text field is hidden when a standard CRM is selected
    Given a partner_master user is editing the partner account form
    When the user selects a standard CRM option such as "ConnectWise"
    Then the "Other RMM/PSA" text input field is not visible

  @regression @unit @happy_flow
  Scenario: Custom CRM value is saved when CRM is set to "Other"
    Given a partner has CRM set to "Other"
    And the "Other RMM/PSA" field contains the value "CustomPSA Pro"
    When the partner account edit form is submitted
    Then the partner record is saved with partner_crm_other equal to "CustomPSA Pro"

  @regression @unit @unhappy_flow
  Scenario: Custom CRM value is cleared when a standard CRM is selected after previously using "Other"
    Given a partner previously had CRM set to "Other" with partner_crm_other "OldCustomPSA"
    When the partner_master user changes the CRM dropdown to "Autotask" and saves
    Then the partner_crm_other field is saved as an empty string
    And "OldCustomPSA" is no longer stored on the partner record

  @regression @unit @unhappy_flow
  Scenario: Form validation blocks submission when CRM is "Other" but the custom field is empty
    Given a partner_master user is editing the partner account form
    And the CRM dropdown is set to "Other"
    And the "Other RMM/PSA" text field is empty
    When the user submits the partner account edit form
    Then a form validation error "Other CRM field is required" is displayed
    And the form is not saved

  # ---------------------------------------------------------------------------
  # QUICKBOOKS ONLINE (QBO) CUSTOMER RECORD MANAGEMENT
  # ---------------------------------------------------------------------------

  @regression @integration @happy_flow
  Scenario: Existing QBO customer record is updated after partner profile save
    Given an active partner has a non-empty "partner_qbo_id"
    And the corresponding QBO customer record exists in QuickBooks Online
    When a partner_master user saves the partner account edit form
    Then the portal sends an update request to QuickBooks Online with the latest billing contact and address data
    And the QBO customer record reflects the updated information

  @regression @integration @unhappy_flow
  Scenario: New QBO customer is created and ID is stored when partner has no QBO ID
    Given an active partner has an empty "partner_qbo_id"
    When a partner_master user saves the partner account edit form
    Then the portal creates a new customer record in QuickBooks Online
    And the returned QBO customer ID is saved to the partner record as "partner_qbo_id"

  @regression @integration @unhappy_flow
  Scenario: New QBO customer is created when existing QBO ID yields no matching record
    Given an active partner has a non-empty "partner_qbo_id"
    And no matching customer record is found in QuickBooks Online for that ID
    When a partner_master user saves the partner account edit form
    Then the portal creates a new customer record in QuickBooks Online
    And the new QBO customer ID overwrites the old "partner_qbo_id" on the partner record

  @regression @integration @unhappy_flow
  Scenario: QBO customer creation failure leaves partner_qbo_id unlinked
    Given an active partner has an empty "partner_qbo_id"
    And the QuickBooks Online API returns a failure response
    When a partner_master user saves the partner account edit form
    Then the portal does not store a QBO customer ID on the partner record
    And the partner remains unlinked from QuickBooks Online

  @regression @edge_case
  Scenario: Duplicate QBO customer may be created when partner_qbo_id exists but QBO lookup finds no record
    Given an active partner has "partner_qbo_id" set to an ID that no longer exists in QBO
    When a partner_master user saves the partner account edit form
    Then the portal creates a new QBO customer record
    And the new QBO ID is stored, potentially creating a duplicate customer in QuickBooks Online

  # ---------------------------------------------------------------------------
  # QBO DISPLAY NAME FORMAT
  # ---------------------------------------------------------------------------

  @regression @unit @happy_flow
  Scenario: QBO customer DisplayName is formed correctly from partner name and prefix
    Given a partner has name "Acme Networks" and prefix "ACME"
    When a new QBO customer record is created for this partner
    Then the QBO customer DisplayName is "Acme Networks - ACME"

  @regression @unit @edge_case
  Scenario: QBO DisplayName is malformed when partner prefix is empty
    Given a partner has name "Acme Networks" and an empty prefix
    When a new QBO customer record is created for this partner
    Then the QBO customer DisplayName is "Acme Networks - "

  @regression @unit @edge_case
  Scenario: QBO DisplayName is malformed when partner name is empty
    Given a partner has an empty name and prefix "ACME"
    When a new QBO customer record is created for this partner
    Then the QBO customer DisplayName is " - ACME"

  # ---------------------------------------------------------------------------
  # QBO ROLE-BASED VISIBILITY
  # ---------------------------------------------------------------------------

  @regression @unit @happy_flow
  Scenario: QBO status icons and payment info are visible to users with admin or vijilan_bills role
    Given a user has the "vijilan_bills" role
    When the user views the partner list
    Then QuickBooks Online credit card status icons are displayed for each partner row

  @regression @unit @unhappy_flow
  Scenario Outline: QBO status icons are hidden for roles without billing access
    Given a user has the "<role>" role
    When the user views the partner list
    Then no QuickBooks Online status icons are displayed

    Examples:
      | role            |
      | vijilan_sales   |
      | vijilan_soc     |
      | vijilan_support |
      | partner_master  |

  @regression @unit @happy_flow
  Scenario: CSV export includes QBO and HubSpot columns for admin and vijilan_bills users
    Given a user has the "vijilan_bills" role
    When the user exports the partner list as CSV
    Then the CSV file includes columns for QBO status, HubSpot ID, employee count, company owner, and domain

  @regression @unit @unhappy_flow
  Scenario: CSV export omits QBO and HubSpot columns for standard Vijilan roles
    Given a user has the "vijilan_sales" role
    When the user exports the partner list as CSV
    Then the CSV file does not include QBO status or HubSpot ID columns
    And only standard partner columns are present

  # ---------------------------------------------------------------------------
  # QBO COMPANY LINK (HARDCODED COMPANY ID)
  # ---------------------------------------------------------------------------

  @regression @unit @happy_flow
  Scenario: QBO customer profile link points to the correct QBO company instance
    Given a partner has a valid "partner_qbo_id"
    When an admin or vijilan_bills user clicks the QBO link for that partner
    Then the browser navigates to the QuickBooks Online customer record URL containing company ID "c40"

  @regression @edge_case
  Scenario: QBO profile links break if the QBO company ID changes from the hardcoded value
    Given the QuickBooks Online company ID has changed from "c40"
    When an admin clicks a QBO customer link on the partner list
    Then the link points to an incorrect or inaccessible QBO URL
    And a code deployment is required to correct the hardcoded company ID

  # ---------------------------------------------------------------------------
  # HUBSPOT INTEGRATION (CSV EXPORT AND PARTNER LIST)
  # ---------------------------------------------------------------------------

  @regression @unit @happy_flow
  Scenario: HubSpot ID is visible in the partner list CSV for authorized billing roles
    Given multiple partner records exist with non-empty HubSpot IDs
    And the requesting user has the "vijilan_bills" role
    When the user exports the partner list as CSV
    Then the CSV contains a HubSpot ID column with the correct values for each partner

  @regression @unit @unhappy_flow
  Scenario: HubSpot ID column is absent from CSV exports for non-billing roles
    Given multiple partner records exist with non-empty HubSpot IDs
    And the requesting user has the "vijilan_master" role
    When the user exports the partner list as CSV
    Then the CSV does not contain a HubSpot ID column

  # ---------------------------------------------------------------------------
  # TICKET EMAIL NOTIFICATION DEFAULT BY CRM TYPE
  # ---------------------------------------------------------------------------

  @regression @unit @happy_flow
  Scenario: Ticket email notifications default to ON for non-ConnectWise partner users
    Given a new partner user is being created
    And the partner's CRM is not set to "ConnectWise"
    When the user creation form is submitted
    Then the new user's ticket email notification preference is set to enabled by default

  @regression @unit @unhappy_flow
  Scenario: Ticket email notifications default to OFF for ConnectWise partner users
    Given a new partner user is being created
    And the partner's CRM is set to "ConnectWise"
    When the user creation form is submitted
    Then the new user's ticket email notification preference is set to disabled by default

  # ---------------------------------------------------------------------------
  # PARTNER NAME CHANGE EMAIL NOTIFICATION
  # ---------------------------------------------------------------------------

  @regression @integration @happy_flow
  Scenario: Partner name change triggers email notification to sales and onboarding in production
    Given the portal is running in the production environment
    And an active partner exists with the current name "Old Partner Name"
    When a partner_master user changes the partner name to "New Partner Name" and saves
    Then an email notification is sent to "sales@vijilan.com" and "dg-onboarding@vijilan.com"
    And the email includes both the old name "Old Partner Name" and the new name "New Partner Name"
    And the email includes a link to the partner profile

  @regression @integration @unhappy_flow
  Scenario: Partner name change email is redirected to the alternative address in dev environment
    Given the portal is running in the development environment
    And the Drupal variable "vijilan_send_email_alternative" is set to "dev-team@vijilan.com"
    When a partner_master user changes the partner name and saves
    Then the email notification is sent to "dev-team@vijilan.com"
    And no email is sent to "sales@vijilan.com" or "dg-onboarding@vijilan.com"

  @regression @integration @edge_case
  Scenario: Partner name change email fails silently in dev when alternative address variable is unset
    Given the portal is running in the development environment
    And the Drupal variable "vijilan_send_email_alternative" is not configured
    When a partner_master user changes the partner name and saves
    Then no email notification is sent
    And no error is displayed to the user

  # ---------------------------------------------------------------------------
  # PARTNER SHARED KEY ENCRYPTION (AES)
  # ---------------------------------------------------------------------------

  @regression @unit @happy_flow
  Scenario: Partner shared key is stored encrypted when the AES salt variable is configured
    Given the Drupal variable "vijilan_partner_shared_key_salt_p1" is set to a valid salt value
    When a partner_master user saves a partner shared key through the portal
    Then the shared key is stored in the database in AES-encrypted form
    And the plaintext key is not recorded in any application log

  @regression @unit @unhappy_flow
  Scenario: Partner shared key encryption fails when the AES salt variable is not configured
    Given the Drupal variable "vijilan_partner_shared_key_salt_p1" is not set
    When a partner_master user attempts to save a partner shared key
    Then the encryption operation fails or uses a null key
    And the stored key may be compromised

  @regression @unit @edge_case
  Scenario: Existing shared keys become unreadable if the AES salt variable is rotated
    Given the Drupal variable "vijilan_partner_shared_key_salt_p1" was previously set to "original-salt"
    And shared keys were encrypted and stored using "original-salt"
    When the variable is changed to a new salt value
    Then attempting to decrypt any previously stored shared key fails
    And the portal cannot read existing partner shared keys until the salt is restored

  # ---------------------------------------------------------------------------
  # PARTNER LOGO UPLOAD CONSTRAINTS (MIME TYPE AND SIZE)
  # ---------------------------------------------------------------------------

  @regression @unit @happy_flow
  Scenario Outline: Valid logo MIME types are accepted for partner logo upload
    Given a partner_master user is uploading a logo on the partner account edit form
    When the user uploads a file with MIME type "<mime_type>"
    Then the upload is accepted and the logo is saved

    Examples:
      | mime_type  |
      | image/png  |
      | image/jpeg |

  @regression @unit @unhappy_flow
  Scenario Outline: Invalid logo MIME types are rejected regardless of file extension
    Given a partner_master user is uploading a logo on the partner account edit form
    When the user uploads a file with MIME type "<mime_type>"
    Then the upload is rejected with an "Invalid logo image!" error
    And the partner account is not saved

    Examples:
      | mime_type  |
      | image/gif  |
      | image/webp |
      | image/svg+xml |
      | application/pdf |

  @regression @unit @unhappy_flow
  Scenario: Logo upload is rejected when file size exceeds 4 MB
    Given a partner_master user is uploading a logo on the partner account edit form
    When the user uploads a PNG file larger than 4 MB
    Then the upload is rejected with an exception
    And the partner account save is aborted

  @regression @unit @happy_flow
  Scenario: Logo upload succeeds when file size is exactly at the 4 MB limit
    Given a partner_master user is uploading a logo on the partner account edit form
    When the user uploads a JPEG file that is exactly 4,194,304 bytes
    Then the upload is accepted and the logo is saved

  # ---------------------------------------------------------------------------
  # PARTNER ACCOUNT EDIT FORM ACCESS CONTROL
  # ---------------------------------------------------------------------------

  @regression @unit @happy_flow
  Scenario Outline: Authorized roles can access the partner account edit form
    Given a user has the "<role>" role
    When the user navigates to "partner/account/edit"
    Then access is granted and the form is displayed

    Examples:
      | role           |
      | admin          |
      | partner_master |

  @regression @unit @unhappy_flow
  Scenario Outline: Unauthorized roles are denied access to the partner account edit form
    Given a user has the "<role>" role
    When the user navigates to "partner/account/edit"
    Then access is denied

    Examples:
      | role                |
      | partner_sales       |
      | partner_operations  |
      | partner_demo        |
      | vijilan_soc         |
      | subscriber_analyst  |

  @regression @unit @unhappy_flow
  Scenario: Inactive partner redirects user to front page on profile form load
    Given a partner user's associated partner record has partner_status not equal to 1
    When the user navigates to the partner account edit form
    Then the user is redirected to the front page

  # ---------------------------------------------------------------------------
  # BILLING AND TECHNICAL CONTACT VALIDATION
  # ---------------------------------------------------------------------------

  @regression @unit @unhappy_flow
  Scenario: Form submission is blocked when billing contact is empty
    Given a partner_master user is editing the partner account form
    And the billing contact field is empty
    When the user submits the form
    Then a validation error "Billing Contact field is required" is displayed
    And the form is not saved

  @regression @unit @unhappy_flow
  Scenario: Form submission is blocked when technical contact is empty
    Given a partner_master user is editing the partner account form
    And the technical contact field is empty
    When the user submits the form
    Then a validation error "Technical Contact field is required" is displayed
    And the form is not saved

  @regression @unit @happy_flow
  Scenario: Form submits successfully when both billing and technical contacts are provided
    Given a partner_master user is editing the partner account form
    And the billing contact field contains a valid value
    And the technical contact field contains a valid value
    When the user submits the form
    Then the form is saved without validation errors
    And any applicable QBO and Zendesk sync operations are triggered

  # ---------------------------------------------------------------------------
  # PREFIX CHANGE LOCK WHEN PROSPECTS EXIST
  # ---------------------------------------------------------------------------

  @regression @unit @unhappy_flow
  Scenario: Partner prefix change is silently blocked when the partner has existing prospects
    Given an active partner has total_prospect greater than 0
    And the partner's current prefix is "ACME"
    When a partner_master user changes the prefix to "NEWP" and saves the form
    Then the form appears to save successfully
    But the partner record retains the original prefix "ACME"
    And no warning or error is displayed to the user

  @regression @unit @happy_flow
  Scenario: Partner prefix can be changed when the partner has no existing prospects
    Given an active partner has total_prospect equal to 0
    And the partner's current prefix is "ACME"
    When a partner_master user changes the prefix to "NEWP" and saves the form
    Then the partner record is updated with the new prefix "NEWP"

  # ---------------------------------------------------------------------------
  # DEMO USER RESTRICTIONS ON CRM FORM
  # ---------------------------------------------------------------------------

  @regression @unit @unhappy_flow
  Scenario: Demo partner user cannot save the partner account edit form (server-side block)
    Given a user has the "partner_demo" role
    When the user submits the partner account edit form
    Then a form error "You cannot perform this action in the demo environment!" is displayed
    And no data is saved

  @regression @unit @unhappy_flow
  Scenario: Demo partner user sees the save button disabled in the profile form UI
    Given a user has the "partner_demo" role
    When the user views their profile form
    Then the save button is disabled and styled with "cursor-not-allowed"
    And a tooltip indicates the action is not available in demo mode
