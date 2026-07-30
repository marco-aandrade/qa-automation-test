Feature: Staff impersonation ("view/act as partner")
  As Vijilan platform staff
  I want to view or act as a partner for support purposes
  So that I can troubleshoot or assist without partners sharing credentials

  Rule: Only platform_owner/platform_admin can start impersonation

    Scenario: Platform admin starts impersonation in view mode
      Given I am signed in as a "platform_admin"
      When I start impersonation of partner "Acme MSP" in "view" mode
      Then I see Acme MSP's data as read-only
      And the "ImpersonationBanner" is displayed throughout the session
      And the action is recorded via app.log_impersonation with my real staff identity

    Scenario: Platform owner switches impersonation to act mode
      Given I am impersonating "Acme MSP" in "view" mode
      When I switch impersonation mode to "act"
      Then I can perform read-write actions as the partner owner
      And the mode switch is separately audit-logged

    Scenario: Non-privileged staff cannot start impersonation
      Given I am signed in as Vijilan staff without platform_owner/platform_admin role
      When I attempt to call the impersonation-start RPC directly
      Then the request is rejected
      # Confirms the "v_role is null" guard documented as load-bearing in security_findings.md.

    Scenario: Partner user cannot start impersonation
      Given I am signed in as a regular partner user
      When I attempt to call the impersonation-start RPC
      Then the request is rejected

  Rule: Impersonation auto-expires and is reversible

    Scenario: Impersonation session auto-expires after 30 minutes
      Given I started impersonating "Acme MSP" more than 30 minutes ago
      When the client polls current_impersonation (every 30s)
      Then the impersonation session is reported as expired
      And I revert to my own staff identity and view

    Scenario: Staff manually stops impersonation
      Given I am impersonating "Acme MSP"
      When I click "Stop impersonating"
      Then I immediately revert to my own staff identity
      And all cached tenant-scoped queries are cleared

  Rule: Data isolation during identity switches

    Scenario: Switching impersonation target clears stale cached data
      Given I was impersonating "Acme MSP" and viewed its client list
      When I stop impersonating and start impersonating "Beta VAR"
      Then I do not see any of Acme MSP's cached data
      And Beta VAR's data is freshly fetched
