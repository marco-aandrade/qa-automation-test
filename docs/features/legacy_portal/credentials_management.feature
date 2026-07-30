@legacy_portal
Feature: Credentials Management - Azure AD/Defender, Office365, and SIEM Integrator

  Background: Pre-requisites for Credentials Management
    Given A valid Partner Portal account with active status
    And The partner account has at least one active subscription
    And The partner stage is 'approved' or 'active'
    And The SSO login is enabled and the portal URL is whitelisted in 'keycloak_urls'
    And The Keycloak token exchange is available and responds within 30 seconds

# ===========================================================================
# SECTION 1 - SSO LOGIN GATE FOR CREDENTIAL MANAGEMENT ACCESS
# ===========================================================================

  @regression @unhappy_flow
  Scenario: Partner in 'new' stage is blocked from accessing credentials management via SSO
    Given A partner user with partner_stage 'new' and partner_status '1'
    When The user attempts SSO login to access the credentials management area
    Then The portal displays an 'Email validation required' error message
    And The user is redirected to 'user/login'
    And The credentials management area is not accessible

  @regression @happy_flow
  Scenario: Partner with completed email validation accesses credentials management via SSO
    Given A partner user with partner_stage 'approved' and partner_status '1'
    And The partner has completed email validation
    When The user performs SSO login
    Then The login proceeds normally
    And The credentials management area is accessible

  @regression @unhappy_flow
  Scenario: Partner with blocked Drupal account is denied SSO access to credentials management
    Given A partner user whose Drupal account has status '0' (blocked)
    And The Keycloak authentication succeeds for the user
    When The user attempts SSO login
    Then The portal displays a 'Your account is blocked' error message
    And The user is redirected to 'user/login'
    And The credentials management area is not accessible

  @regression @edge_case
  Scenario: Inactive partner in 'new' stage bypasses email validation gate
    Given A partner user with partner_stage 'new' and partner_status not equal to '1' (inactive)
    When The user attempts SSO login
    Then The email validation gate is not triggered
    And The login proceeds to the next applicable check

  @regression @unhappy_flow
  Scenario: Trial partner without active MSA signature is redirected before accessing credentials
    Given A partner user with role 'partner_trial'
    And The partner has no MSA signature record or signature status is not '1'
    And The user's session contains a valid partnerID
    When The user performs SSO login
    Then The session destination is set to 'partner/msa_signature'
    And The user is redirected to the MSA signature page
    And The credentials management area is not accessible until MSA is signed

  @regression @happy_flow
  Scenario: Trial partner with active MSA signature proceeds past SSO gate
    Given A partner user with role 'partner_trial'
    And The partner has an MSA signature record with status '1'
    And The user's session contains a valid partnerID
    When The user performs SSO login
    Then The MSA gate is passed
    And The user proceeds to the intended destination

  @regression @edge_case
  Scenario: Trial partner session without partnerID skips MSA check
    Given A partner user with role 'partner_trial'
    And The user's session data does not contain a partnerID
    When The user performs SSO login
    Then The MSA signature check is skipped entirely
    And The user proceeds without MSA redirect

# ===========================================================================
# SECTION 2 - AZURE AD / DEFENDER CREDENTIAL CREATION
# ===========================================================================

  @regression @happy_flow
  Scenario Outline: Create Azure Application credentials with a single application scope
    Given The user is logged in as a 'partner_master' user
    And The user is on the 'Create Credentials' page
    And The user selects a company with an 'Office365 and Microsoft Defender' subscription
    And The user selects 'Office365 and Microsoft Defender' as the product
    And The user inputs a valid 'Credential Title'
    And The user inputs a valid 'Tenant ID'
    And The user inputs a valid 'Application ID'
    And The user inputs a valid 'Secret Key'
    And The user selects a valid 'Cloud Type'
    And The user selects a valid 'Expiration Date'
    And The user selects '<application_scope>' on the 'Application Scope' field
    When The user clicks the 'Save' button
    Then The credential is successfully stored with scope '<application_scope>'
    And The new credential appears in the credentials listing
    And The credential title matches what was entered in the creation form
    Examples:
      | application_scope  |
      | microsoft_defender |
      | microsoft_365      |
      | microsoft_entraid  |

  @regression @happy_flow
  Scenario Outline: Create Azure Application credentials with multiple application scopes
    Given The user is logged in as a 'partner_master' user
    And The user is on the 'Create Credentials' page
    And The user selects a company with an 'Office365 and Microsoft Defender' subscription
    And The user selects 'Office365 and Microsoft Defender' as the product
    And The user inputs all required credential fields with valid values
    And The user selects '<scope_1>' on the 'Application Scope' field
    And The user also selects '<scope_2>' on the 'Application Scope' field
    When The user clicks the 'Save' button
    Then Both scopes '<scope_1>' and '<scope_2>' are stored on the credential record
    And The credential appears in the listing reflecting both scopes
    Examples:
      | scope_1            | scope_2            |
      | microsoft_defender | microsoft_365      |
      | microsoft_365      | microsoft_entraid  |
      | microsoft_entraid  | microsoft_defender |

  @regression @unhappy_flow
  Scenario Outline: Azure credential creation fails when a required field is missing
    Given The user is logged in as a 'partner_master' user
    And The user is on the 'Create Credentials' page
    And The user fills in all credential fields except '<missing_field>'
    When The user clicks the 'Save' button
    Then An error message is displayed indicating '<missing_field>' is required
    And The credential is not stored
    Examples:
      | missing_field      |
      | Tenant ID          |
      | Application ID     |
      | Secret Key         |
      | Credential Title   |
      | Expiration Date    |
      | Application Scope  |

  @regression @unhappy_flow
  Scenario Outline: Azure credential creation fails when an invalid value is provided
    Given The user is logged in as a 'partner_master' user
    And The user is on the 'Create Credentials' page
    And The user provides an invalid value for '<credential_field>'
    When The user clicks the 'Save' button
    Then An error log message is generated
    And The credential is not stored
    Examples:
      | credential_field |
      | client_id        |
      | tenant_id        |
      | secret_id        |
      | logscale_url     |
      | connector_id     |

# ===========================================================================
# SECTION 3 - AZURE AD / DEFENDER CREDENTIAL VALIDATION
# ===========================================================================

  @regression @happy_flow
  Scenario Outline: Validate Azure Application credentials for a single scope
    Given The user has '<application_scope>' credentials stored with status 'new'
    When The user clicks the 'Validate' button on the credential
    Then A validation modal for '<application_scope>' is displayed
    And There is an 'Authentication' field verification result
    And There is a '<permission_1>' permission verification result
    And There is a '<permission_2>' permission verification result
    And There is a '<permission_3>' permission verification result
    Examples:
      | application_scope  | permission_1           | permission_2            | permission_3              |
      | microsoft_365      | ActivityFeed.Read      | ActivityFeed.ReadDlp    | -                         |
      | microsoft_entraid  | Directory.Read.All     | SecurityEvents.Read.All | User.Read.All             |
      | microsoft_defender | SecurityAlert.Read.All | SecurityEvents.Read.All | SecurityIncident.Read.All |

  @regression @happy_flow
  Scenario: Validate Azure credentials with more than one application scope selected
    Given The user has 'Office365 and Microsoft Defender' credentials with more than one 'Application Scope'
    When The user clicks the 'Validate' button on the credential
    Then A validation modal is displayed showing all selected application scopes
    And There is an 'Authentication' section
    And The respective permissions are displayed below each 'Application Scope' label

  @regression @unhappy_flow
  Scenario Outline: Azure credential status transitions to error on validation failure
    Given A newly created Azure credential with status 'new'
    And The credential has an invalid value for '<invalid_field>'
    When The validation job runs for this credential
    Then The credential status changes to 'error'
    And An error log entry is recorded
    Examples:
      | invalid_field  |
      | tenant_id      |
      | secret_key     |
      | client_id      |
      | auth_url       |

  @regression @happy_flow
  Scenario: Azure credential status transitions to validated on successful validation
    Given A newly created Azure credential with status 'new'
    And The credential contains valid data for all fields
    When The validation job runs for this credential
    Then The credential status changes to 'validated'

# ===========================================================================
# SECTION 4 - OFFICE365 CREDENTIAL MANAGEMENT
# ===========================================================================

  @regression @happy_flow
  Scenario: Create Office365 credential with valid data
    Given The user is logged in as a 'partner_master' user
    And The user is on the 'Create Credentials' page
    And The user selects a company with a 'Microsoft 365' subscription
    And The user selects 'Microsoft 365' as the product
    And The user inputs a valid 'Credential Title'
    And The user inputs a valid 'Tenant ID'
    And The user inputs a valid 'Application ID'
    And The user inputs a valid 'Secret Key'
    And The user selects a valid 'Expiration Date'
    And The user selects 'microsoft_365' on the 'Application Scope' field
    When The user clicks the 'Save' button
    Then The Microsoft 365 credential is successfully created
    And The credential is listed on the 'Credentials' page with the correct title and type

  @regression @happy_flow
  Scenario: Create a second Office365 credential when one already exists for the account
    Given The user is logged in as a 'partner_master' user
    And The account already has 'Microsoft 365' credentials
    And The user is on the 'Create Credentials' page
    And The user inputs all valid credential fields
    And The user inputs an 'Application ID' that is different from the existing one
    When The user clicks the 'Save' button
    Then The new 'Microsoft 365' credential is successfully created
    And Both credentials are listed on the 'Credentials' page

  @regression @happy_flow
  Scenario: View Office365 credentials details
    Given The user has 'Microsoft 365' credentials stored
    When The user clicks the 'View' button on the credential
    Then A popup is displayed showing the credential information
    And The 'Name' value matches the credential 'Title'
    And The 'Expiration Date' is shown inside the popup
    And The credential title matches the listing

  @regression @unhappy_flow
  Scenario Outline: Edit Office365 credential with blank required fields
    Given The user is logged in as a 'partner_master' user
    And There is an existing 'Microsoft 365' credential
    When The user opens the 'Credentials' page
    And The user clicks 'Edit' on the 'Microsoft 365' credential
    And The user clears the '<edit_field>' to blank
    And The user clicks the 'Save' button
    Then An error message is displayed
    And The '<edit_field>' is not updated
    Examples:
      | edit_field       |
      | credential_title |
      | expiration_date  |

  @regression @unhappy_flow
  Scenario Outline: Edit Office365 credential with invalid expiration date format
    Given The user is logged in as a 'partner_master' user
    And There is an existing 'Microsoft 365' credential
    When The user opens the 'Credentials' page
    And The user clicks 'Edit' on the credential
    And The user enters '<invalid_date_input>' into the expiration_date field
    And The user clicks the 'Save' button
    Then An error message is displayed
    And The expiration date is not updated
    Examples:
      | invalid_date_input |
      | past date          |
      | invalid format     |
      | string             |
      | boolean            |
      | float              |

  @regression @happy_flow
  Scenario: Edit Office365 credential selecting unknown expiration date
    Given The user is logged in as a 'partner_master' user
    And There is an existing 'Microsoft 365' credential
    When The user opens the 'Credentials' page
    And The user clicks 'Edit' on the credential
    And The user selects the 'Unknown' checkbox on the expiration_date field
    And The user clicks the 'Save' button
    Then The credential is updated successfully
    And The expiration date is automatically set to two years from the current date

# ===========================================================================
# SECTION 5 - SIEM INTEGRATOR CREDENTIALS
# ===========================================================================

  @regression @happy_flow
  Scenario Outline: Create SIEM integrator credentials for supported products
    Given The user is logged in as a 'partner_master' user
    And The user is on the 'Create Credentials' page
    And The user selects a company with a '<siem_product>' subscription
    And The user selects '<siem_product>' as the product
    And The user inputs a valid 'Credential Title'
    And The user inputs all required fields for the '<siem_product>' credential form
    And The user selects a valid 'Expiration Date'
    When The user clicks the 'Save' button
    Then The '<siem_product>' credential is successfully created
    And The credential appears in the credentials listing
    And The credential type matches the selected product
    Examples:
      | siem_product     |
      | Office365        |
      | Sentinel One     |
      | Cisco Umbrella   |
      | Crowdstrike      |
      | Cisco Duo        |
      | Google Workspace |
      | Mimecast         |
      | NetDocuments     |

  @regression @happy_flow
  Scenario Outline: Edit SIEM integrator credentials with valid values
    Given The user is logged in as a 'partner_master' user
    And There is an existing '<siem_product>' credential
    When The user opens the 'Credentials' page
    And The user clicks 'Edit' on the '<siem_product>' credential
    And The user updates the credential title with a valid value
    And The user updates the expiration date with a valid future date
    And The user clicks the 'Save' button
    Then A success message is displayed to the user
    And The updated credential appears in the listing
    And The updated title matches what was entered in the edit form
    And The updated expiration date matches what was entered in the edit form
    Examples:
      | siem_product     |
      | Office365        |
      | Sentinel One     |
      | Cisco Umbrella   |
      | Crowdstrike      |
      | Cisco Duo        |
      | Google Workspace |
      | Mimecast         |
      | NetDocuments     |

  @regression @happy_flow
  Scenario Outline: Edit SIEM credential selecting unknown expiration date
    Given The user is logged in as a 'partner_master' user
    And There is an existing '<siem_product>' credential
    When The user opens the 'Credentials' page
    And The user clicks 'Edit' on the '<siem_product>' credential
    And The user selects the 'Unknown' checkbox on the expiration_date field
    And The user clicks the 'Save' button
    Then The credential is updated successfully
    And The expiration date is set to two years from the current date
    Examples:
      | siem_product     |
      | Office365        |
      | Sentinel One     |
      | Cisco Umbrella   |
      | Crowdstrike      |
      | Cisco Duo        |
      | Google Workspace |
      | Mimecast         |
      | NetDocuments     |

# ===========================================================================
# SECTION 6 - CREDENTIAL STATUS LIFECYCLE
# ===========================================================================

  @regression @happy_flow
  Scenario Outline: Newly created credential appears in listing with 'new' status
    Given A newly created credential from a 'partner_master' user
    And The user is logged in as '<user_type>'
    When The user opens the 'Credentials' page
    Then The credential is listed with status 'new'
    And The subscription name for the respective product is shown in the credential entry
    And The credential title matches what was entered in the creation form
    And The credential type matches the selected product
    And The credential expiration date is displayed
    Examples:
      | user_type |
      | Partner   |
      | Vijilan   |

  @regression @happy_flow
  Scenario Outline: Credential status transitions from 'new' to 'validated' via validation job
    Given A credential with status 'new' and valid data
    And The user is logged in as '<user_type>'
    When The validation job runs for this credential
    Then The credential status changes to 'validated'
    Examples:
      | user_type |
      | Partner   |
      | Vijilan   |

  @regression @unhappy_flow
  Scenario Outline: Credential status transitions from 'new' to 'error' when data is invalid
    Given A credential with status 'new'
    And The credential has an invalid value for '<invalid_field>'
    And The user is logged in as '<user_type>'
    When The validation job runs for this credential
    Then The credential status changes to 'error'
    Examples:
      | user_type | invalid_field |
      | Partner   | tenant_id     |
      | Partner   | secret_key    |
      | Partner   | client_id     |
      | Partner   | auth_url      |
      | Vijilan   | tenant_id     |
      | Vijilan   | secret_key    |
      | Vijilan   | client_id     |
      | Vijilan   | auth_url      |

  @regression @unhappy_flow
  Scenario Outline: Credential with past expiration date is automatically marked as 'expired'
    Given A credential with status '<current_status>' belonging to a partner
    And The credential's expiration date has passed
    And The user is logged in as '<user_type>'
    When The user opens the 'Credentials' page
    Then The credential status is displayed as 'expired'
    And The credential's encrypted value in the database is replaced with '*****'
    Examples:
      | user_type | current_status |
      | Partner   | new            |
      | Partner   | validated      |
      | Partner   | error          |
      | Vijilan   | new            |
      | Vijilan   | validated      |
      | Vijilan   | error          |

  @regression @happy_flow
  Scenario Outline: Credential can be removed from any non-expired status
    Given A credential with status '<current_status>' belonging to a partner
    And The user is logged in as '<user_type>'
    When The user opens the 'Credentials' page
    And The user clicks the 'Remove' button on the credential
    And The user confirms the remove operation
    Then The credential status changes to 'removed'
    And The credential remains visible in the listing with 'removed' status
    And The credential's encrypted value in the database is replaced with '*****'
    And The credential record is not physically deleted from the database
    Examples:
      | user_type | current_status |
      | Partner   | new            |
      | Partner   | validated      |
      | Partner   | error          |
      | Partner   | expired        |
      | Vijilan   | new            |
      | Vijilan   | validated      |
      | Vijilan   | error          |
      | Vijilan   | expired        |

# ===========================================================================
# SECTION 7 - AZURE APPLICATION SCOPE EDIT AND REMOVAL
# ===========================================================================

  @regression @happy_flow
  Scenario Outline: Edit Azure credential to change the application scope
    Given The user has '<current_scope>' credentials stored
    When The user edits the credential to select '<new_scope>' on the 'Application Scope' field
    And The user saves the changes
    Then The credential is successfully updated
    And The credential reflects the '<new_scope>' application scope
    Examples:
      | current_scope      | new_scope          |
      | microsoft_365      | microsoft_entraid  |
      | microsoft_entraid  | microsoft_defender |
      | microsoft_defender | microsoft_365      |

  @regression @unhappy_flow
  Scenario Outline: Removing the last application scope from an Azure credential is blocked
    Given The user has an Azure credential with only '<last_scope>' as the application scope
    When The user edits the credential to remove the '<last_scope>' from the 'Application Scope' field
    And The user saves the changes
    Then An error message is displayed to the user
    And The '<last_scope>' application scope is not removed
    And The credential remains unchanged in the listing
    Examples:
      | last_scope         |
      | microsoft_365      |
      | microsoft_entraid  |
      | microsoft_defender |

# ===========================================================================
# SECTION 8 - UNIFIED MICROSOFT CREDENTIAL DELETION BEHAVIOR
# ===========================================================================

  @regression @happy_flow
  Scenario Outline: Delete one Microsoft service credential when both are present
    Given The user has a credential covering both 'Microsoft Defender' and 'Microsoft 365' (M365 and Defender)
    When The user deletes the '<credential_to_delete>' credential
    Then The '<credential_to_delete>' is no longer displayed in the listing
    And The remaining credential type is updated to '<remaining_credential>'
    Examples:
      | credential_to_delete | remaining_credential |
      | Microsoft Defender   | Microsoft 365        |
      | Microsoft 365        | Microsoft Defender   |

  @regression @happy_flow
  Scenario Outline: Delete the only Microsoft service credential
    Given The user has a '<sole_credential>' credential with no other Microsoft service linked
    When The user deletes the '<sole_credential>'
    Then The credential is no longer displayed in the listing
    Examples:
      | sole_credential    |
      | Microsoft Defender |
      | Microsoft 365      |

# ===========================================================================
# SECTION 9 - CREDENTIALS LISTING AND FILTERING
# ===========================================================================

  @regression @happy_flow
  Scenario Outline: Credentials listing displays correct information per user type
    Given There are credentials created by partner users
    And The user is logged in as '<user_type>'
    When The user opens the 'Credentials' page
    Then The subscription name for each product is shown in the respective credential entry
    And The credential title matches what was entered at creation
    And The credential type matches the selected product
    And The expiration date is displayed for each credential
    Examples:
      | user_type |
      | Partner   |
      | Vijilan   |

  @regression @happy_flow
  Scenario: Vijilan user filters credentials by partner
    Given There are credentials created by multiple partner users
    And The user is logged in as a 'Vijilan' user
    When The user selects a specific 'Partner' from the dropdown filter
    And The user applies the filter
    Then Only credentials related to the selected 'Partner' are listed

  @regression @happy_flow
  Scenario: MSP user filters credentials by partner
    Given There are partners associated to the 'MSP' account
    And There are credentials created by those partner users
    And The user is logged in as an 'MSP' user
    When The user selects a specific 'Partner' from the dropdown filter
    And The user applies the filter
    Then Only credentials related to the selected 'Partner' are listed

  @regression @happy_flow
  Scenario Outline: Credentials filtered by expiration date range returns matching results
    Given There are credentials with various expiration dates
    And The user is logged in as '<user_type>'
    When The user selects an expiration date range that contains existing credentials
    And The user applies the filter
    Then Only credentials with expiration dates within the selected range are listed
    Examples:
      | user_type |
      | Vijilan   |
      | MSP       |
      | Partner   |

  @regression @unhappy_flow
  Scenario Outline: Credentials filtered by expiration date range returns no results when no match
    Given There are credentials with various expiration dates
    And The user is logged in as '<user_type>'
    When The user selects an expiration date range that contains no credentials
    And The user applies the filter
    Then No credentials are listed
    Examples:
      | user_type |
      | Vijilan   |
      | MSP       |
      | Partner   |

# ===========================================================================
# SECTION 10 - ROLE-BASED ACCESS CONTROL FOR CREDENTIALS MANAGEMENT
# ===========================================================================

  @regression @happy_flow
  Scenario Outline: Partner role users can access the credentials management area
    Given The user is logged in with role '<partner_role>'
    And The user has a valid partnerID in session
    When The user navigates to the 'Credentials' management area
    Then Access is granted and the credentials listing is displayed
    Examples:
      | partner_role       |
      | partner_master     |
      | partner_operations |
      | partner_sales      |

  @regression @unhappy_flow
  Scenario: Demo partner user cannot save credentials (server-side enforcement)
    Given The user is logged in with role 'partner_demo'
    And The credentials form is displayed in read-only mode
    When The user attempts to submit a credential form (bypassing the disabled UI button)
    Then The server returns a form error: 'You cannot perform this action in the demo environment!'
    And No credential data is saved

  @regression @unhappy_flow
  Scenario: Demo partner user sees the save button disabled in credentials form
    Given The user is logged in with role 'partner_demo'
    When The user opens the credentials creation or edit form
    Then The 'Save' button is displayed as disabled with a 'cursor-not-allowed' style
    And A tooltip indicates the action is not available in the demo environment

  @regression @edge_case
  Scenario: Partner user without partnerID in session cannot access partner-contextual credentials UI
    Given The user is logged in with a partner role
    But The user's session does not contain a partnerID
    When The user navigates to the credentials management area
    Then The partner-contextual credentials section is not rendered

  @regression @unhappy_flow
  Scenario: Partner user in 'waiting_validation' stage cannot reset credentials access password
    Given A partner user whose partner_stage is 'waiting_validation'
    When The user requests a password reset via '/user/password'
    Then The password reset is blocked
    And A generic message is displayed
    And The user is redirected to the login page

# ===========================================================================
# SECTION 11 - SSL AND TIMEOUT THRESHOLDS FOR CREDENTIAL VALIDATION CALLS
# ===========================================================================

  @regression @unhappy_flow
  Scenario: Keycloak token exchange timeout blocks credential access login
    Given The Keycloak server is unresponsive
    When The portal waits more than 30 seconds for the token exchange response
    Then An HTTP exception is thrown
    And The SSO login fails
    And The credentials management area is not accessible

  @regression @unhappy_flow
  Scenario: Backend sync call timeout does not block login but leaves Keycloak out of sync
    Given The backend sync webhook at '/api/v1/webhook/keycloak-sync' is slow or unresponsive
    When The SSO login succeeds and the post-login sync call is made
    And The sync call exceeds 10 seconds
    Then The sync failure is silently caught
    And The Drupal login continues
    And No user-facing error is shown
    And The Keycloak account may be stale

  @regression @edge_case
  Scenario: SSL verification is disabled by default on Keycloak token exchange (security risk)
    Given The 'keycloak_auth_verify_ssl' configuration variable is not explicitly set to TRUE
    When A token exchange request is made to Keycloak
    Then SSL certificate verification is skipped
    And The token exchange proceeds without certificate validation

  @regression @edge_case
  Scenario: SSL verification disabled on password sync webhook exposes plaintext passwords
    Given A partner user changes their password
    When The password sync webhook at '/api/v1/webhook/keycloak-password-sync' is called
    Then The call is made with SSL verification hardcoded as FALSE
    And The plaintext password is transmitted without TLS certificate validation

# ===========================================================================
# SECTION 12 - CREDENTIAL AUDIT AND SERVER-SIDE LOGGING
# ===========================================================================

  @regression @integration
  Scenario: Successful credential creation is logged server-side
    Given The user is logged in as a 'partner_master' user
    When The user successfully creates a credential
    Then The success event is logged on the server
    And The 'pp_device_credentials' table contains a record with the title matching the frontend input
    And The respective 'pp_device_credential_audit' record is set to 'validated'

  @regression @integration
  Scenario: Keycloak sync status reflects correct badge in admin session view
    Given The admin is viewing the Keycloak Sessions management page
    When The user list is rendered
    Then Users with an active session display an 'Active Session' badge
    And Users with a keycloak_id but no active session display a 'Synced' badge
    And Users without a keycloak_id display a 'Not synced' badge

  @regression @unit
  Scenario: Admin Sessions management page is only accessible to users with the 'admin' role
    Given A user without the 'admin' role attempts to access the Keycloak Sessions page
    When The access check runs
    Then Access is denied to the sessions management page and all related AJAX endpoints

  @regression @happy_flow
  Scenario: Admin user can access the Keycloak Sessions management page
    Given A user with the 'admin' role is logged in
    When The user navigates to the Keycloak Sessions management page
    Then Access is granted and the session user list is displayed
