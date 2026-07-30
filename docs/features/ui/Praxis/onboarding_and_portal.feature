Feature: Onboarding and Customer Portal
  As a new Vijilan partner or customer
  I need to complete onboarding and access the portal
  So that I can start using the Praxis platform immediately

  # ---------------------------------------------------------------------------
  # Partner onboarding
  # ---------------------------------------------------------------------------

  Background:
    Given the Praxis platform is running

  Scenario: New partner completes onboarding wizard
    Given a Vijilan admin has provisioned a new partner tenant
    When the partner admin navigates to "/onboarding/partner"
    Then the wizard guides them through: branding, integrations, SLA policy, and user invitations
    And a PartnerProfile is created on completion

  Scenario: Partner onboarding wizard step: branding
    Given the partner admin is on the branding step
    When they upload a logo and set a primary color
    Then a TenantBranding record is created for their tenant

  Scenario: Partner onboarding wizard step: first integration
    Given the partner admin is on the integration step
    When they configure a CrowdStrike integration with valid API credentials
    Then an IntegrationAccount is created and health check runs within 30 seconds

  Scenario: Partner onboarding wizard step: invite team members
    Given the partner admin is on the invitations step
    When they enter email addresses for their analysts
    Then UserInvitation records are created and invitation emails are sent

  # ---------------------------------------------------------------------------
  # Customer onboarding
  # ---------------------------------------------------------------------------

  Scenario: New customer completes onboarding wizard
    Given a partner admin has created a new customer company
    When the customer admin navigates to "/onboarding/customer"
    Then the wizard guides them through: asset import, connector setup, and user invitations
    And a CustomerProfile is created on completion

  Scenario: Customer onboarding skips steps they already completed
    Given the customer has already imported assets
    When they return to "/onboarding/customer"
    Then the asset import step is marked as completed and skipped

  # ---------------------------------------------------------------------------
  # Public customer portal (token-gated)
  # ---------------------------------------------------------------------------

  Scenario: Customer accesses the portal with a valid token
    Given a valid portal access token "abc123" has been issued to customer "acme-corp"
    When they navigate to "/portal/abc123"
    Then the page renders with ACME Corp's branding
    And they can view their detections and tickets

  Scenario: Portal with an invalid or expired token shows an error
    Given token "expired-token" is no longer valid
    When they navigate to "/portal/expired-token"
    Then the page shows a "Session expired or invalid link" message
    And no data is displayed

  Scenario: Portal access is read-only for customers
    Given a customer user is on the portal at "/portal/abc123"
    When they attempt to perform a write action (acknowledge detection, escalate)
    Then the action is blocked with a "Read-only access" message

  # ---------------------------------------------------------------------------
  # Accept invite flow
  # ---------------------------------------------------------------------------

  Scenario: New user accepts an invitation and sets their password
    Given a UserInvitation with token "invite-xyz" exists for "analyst@newpartner.com"
    When they navigate to "/accept-invite?token=invite-xyz" and submit a new password
    Then their Praxis account is activated
    And they are redirected to the login page with a success message

  Scenario: Invite acceptance form validates password strength
    When the user submits a password "weak"
    Then the form shows a validation error: "Password must be at least 12 characters"

  # ---------------------------------------------------------------------------
  # Companies management (Portal bridge)
  # ---------------------------------------------------------------------------

  Scenario: Vijilan admin lists all managed companies
    Given the user has role "vijilan_analyst"
    When they GET "/api/v1/portal/companies"
    Then the response returns all company records across all partners

  Scenario: Partner admin lists their partner's companies only
    Given the user has role "partner_admin" for partner 42
    When they GET "/api/v1/portal/companies"
    Then only companies belonging to partner 42 are returned

  Scenario: Partner admin creates a new customer company
    When they POST to "/api/v1/portal/companies" with company details
    Then the response status is 201
    And the new company is available for connector and asset setup

  # ---------------------------------------------------------------------------
  # API settings (Portal bridge)
  # ---------------------------------------------------------------------------

  Scenario: Vijilan admin views portal API settings
    When they GET "/api/v1/portal/api-settings"
    Then the response returns the current Portal API configuration

  Scenario: Admin updates Portal API settings
    When they PUT "/api/v1/portal/api-settings" with updated rate limits
    Then the response status is 200
    And the new settings take effect in the Portal

  # ---------------------------------------------------------------------------
  # Todo lists (Portal bridge)
  # ---------------------------------------------------------------------------

  Scenario: Analyst views their todo list
    When they GET "/api/v1/portal/todolists"
    Then the response returns todo items scoped to the current user's tenant

  Scenario: Analyst adds an item to the todo list
    When they POST to "/api/v1/portal/todolists" with {"title": "Review detection rule #8"}
    Then the response status is 201
    And the item appears in the todo list

  # ---------------------------------------------------------------------------
  # Communication plan (Portal bridge)
  # ---------------------------------------------------------------------------

  Scenario: Analyst views communication plan templates
    When they GET "/api/v1/portal/communication-plan"
    Then the response lists communication plan templates for incident notifications

  Scenario: Analyst uses a communication plan during an escalation
    Given communication plan template #2 exists
    When they escalate a case using template #2
    Then the escalation notification is formatted using the template's content

  # ---------------------------------------------------------------------------
  # Billing (Portal bridge)
  # ---------------------------------------------------------------------------

  Scenario: Partner admin views billing information
    Given the user has role "partner_admin" for partner 42
    When they GET "/api/v1/portal/billing"
    Then the response returns subscription and usage data for partner 42

  Scenario: Customer-tier user cannot access billing
    Given the user has role "customer_analyst"
    When they attempt to GET "/api/v1/portal/billing"
    Then the response status is 403

  Scenario: Billing response does not include internal cost or margin data
    When they GET "/api/v1/portal/billing"
    Then the response contains only list/subscription pricing fields
    And no internal cost or margin figures are present
