Feature: Vijilan internal admin console
  As Vijilan internal staff
  I want a gated admin console
  So that I can operate partner approvals, PSM scorecards, marketing, and integrations

  Background:
    Given the "/admin/*" area is marked "noindex,nofollow"

  Rule: Access control

    Scenario: Staff member with admin role can access the admin console
      Given I am signed in as Vijilan staff with an admin role recognized by checkIsAdmin()
      When I navigate to "/admin"
      Then I see the admin dashboard

    Scenario: Regular partner user is denied admin access
      Given I am signed in as a regular partner user (not Vijilan staff)
      When I navigate to "/admin"
      Then I am redirected away or shown a forbidden state
      And a direct call to an admin server function is also rejected server-side (not just hidden in the UI)

    Scenario: Vijilan staff without admin privileges (e.g. onboarding/support role) has scoped access
      Given I am signed in as Vijilan staff with a non-admin support/onboarding role
      When I navigate to admin sub-areas requiring full admin
      Then access to those specific actions is denied while general staff views remain visible

  Rule: Partner approvals ("/admin/partners")

    Scenario: List pending partner applications
      Given multiple partner organizations are in "pending" status
      When I open "/admin/partners"
      Then I see all pending applications with their submitted details

    Scenario: View a single partner's detail
      Given a partner "Acme MSP" exists
      When I open "/admin/partners/$id" for "Acme MSP"
      Then I see its full profile, users, and status history

  Rule: PSM scorecard

    Scenario: View PSM (Partner Success Manager) scorecard
      Given I am signed in as a PSM-role staff member
      When I open the PSM scorecard view
      Then I see partner health/engagement metrics scoped to my assigned partners

  Rule: Case studies, templates, and compose

    Scenario: Publish a case study
      Given I am signed in as admin
      When I create and publish a case study for "Acme MSP"
      Then it becomes visible in partner-facing marketing hub content

    Scenario: Manage marketing/legal templates
      Given I am signed in as admin
      When I edit a contract or marketing template
      Then the change is versioned and applied to future document generation

    Scenario: Compose outbound communication
      Given I am signed in as admin
      When I compose and send an announcement to a segment of partners
      Then the message is queued/sent and logged in message_log

  Rule: Integrations configuration

    Scenario: Configure a partner-facing integration
      Given I am signed in as admin
      When I configure Microsoft Entra directory sync for "Acme MSP" per the Entra runbook
      Then the integration credentials are stored server-side only
      And a successful test sync is confirmed before enabling it in production

  Rule: Bootstrap super admin

    Scenario: Bootstrap super admin is auto-granted via DB trigger
      Given the designated bootstrap super admin email signs up or is provisioned
      Then a database trigger automatically grants the platform_owner role
      # This is a one-time bootstrap mechanism; verify no other account can trigger the same grant.

    @security
    Scenario: Only the exact bootstrap email triggers super-admin auto-grant
      Given an account is created with an email similar to (but not exactly matching) the bootstrap super admin email
      Then the auto-grant trigger does NOT fire
      And the account receives standard default role only
