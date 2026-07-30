Feature: Third-party integrations and inbound webhooks
  As the platform
  I want integrations and webhooks to authenticate correctly and fail closed
  So that inbound data cannot be spoofed and secrets never leak client-side

  Rule: Microsoft Outlook OAuth

    Scenario: Successful Outlook OAuth connection
      Given I am signed in as a partner user configuring email integration
      When I complete the OAuth flow at "/api/public/outlook.callback"
      Then the OAuth tokens are stored server-side only
      And my Outlook account is marked connected

    @security
    Scenario: OAuth callback rejects a tampered state parameter
      Given I initiated an Outlook OAuth flow with a signed state value
      When the callback receives a state parameter that fails signature verification
      Then the connection attempt is rejected
      And no tokens are stored

  Rule: Microsoft Entra directory sync

    Scenario: Scheduled Entra sync pulls user/group changes
      Given Entra directory sync is configured for a partner (per integrations-entra-app-runbook.md)
      When the scheduled sync job runs
      Then partner user/group state is reconciled with Entra
      And discrepancies are logged for admin review

    Scenario: SSO login via Entra
      Given SSO is configured for a partner per sso-entra-runbook.md
      When a partner user signs in via the Entra SSO button
      Then a Supabase session is established from the SSO provider
      And MfaGate recognizes it as an SSO session (per mfa.feature)

  Rule: Incident response (IR) escalation

    Scenario: IR acknowledgment via tokenized link
      Given an IR escalation was created and a notification with an ack link "/api/ir/ack/$token" was sent
      When the recipient opens the ack link
      Then the escalation is marked acknowledged
      And the token cannot be reused

    Scenario: Scheduled escalate-due job escalates overdue incidents
      Given an IR case has passed its response SLA without acknowledgment
      When the "/api/ir/escalate-due" scheduled endpoint runs with the correct scheduler secret
      Then the case is escalated to the next tier
      And a notification is sent to the next responder

    @security
    Scenario: escalate-due endpoint rejects an incorrect scheduler secret
      Given a request hits "/api/ir/escalate-due" with an incorrect secret
      Then the request is rejected
      And no escalation occurs
      # Note: current implementation compares the secret with "!==" rather than a constant-time
      # comparison (security_findings.md #5) — functionally still rejects wrong secrets, but the
      # comparison should be hardened to timingSafeEqual for defense in depth.

  Rule: Praxis (AI/SOC engine) IR endpoint

    Scenario: Praxis-generated report is ingested for a case
      Given the Praxis SOC engine produces an incident report
      When it posts to "/api/ir/praxis" with valid authentication
      Then the report is attached to the corresponding IR case

  Rule: Connector security scans (e.g. Wiz)

    Scenario: Ingest a connector security scan result
      Given a Wiz (or similar) connector scan completes for a client
      When its results are ingested via connector_security_scan
      Then findings appear in "/guard" or "/threat-assess" for the owning partner only

  Rule: DocuSign and Twilio webhooks (cross-referenced)

    Scenario: See contracts_and_agreements.feature for DocuSign Connect webhook scenarios
    Scenario: See messaging_and_notifications.feature for Twilio inbound webhook scenarios
