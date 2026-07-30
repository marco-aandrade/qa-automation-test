Feature: Multi-factor authentication (TOTP, aal2 gating)
  As the platform
  I want every authenticated session to reach MFA assurance level aal2
  So that partner and staff accounts are protected beyond a password alone

  Background:
    Given I have successfully signed in with a valid email and password (aal1 session)

  Rule: New sessions without a verified TOTP factor must enroll

    Scenario: First-time user is forced into MFA enrollment
      Given my account has no verified TOTP factor
      When the app shell renders under "MfaGate"
      Then I am shown a QR code and manual secret for TOTP enrollment
      And I cannot see any protected route content until enrollment completes

    Scenario: Successful TOTP enrollment
      Given I am on the MFA enrollment screen
      When I scan the QR code with an authenticator app and submit a valid 6-digit code
      Then my TOTP factor is marked verified
      And my session is elevated to aal2
      And I can now see the protected app shell

    Scenario: Enrollment fails with an invalid code
      Given I am on the MFA enrollment screen
      When I submit an incorrect 6-digit code
      Then enrollment is rejected
      And I remain blocked from the protected app shell

  Rule: Returning users with a verified factor must complete a challenge each aal1 session

    Scenario: Successful MFA challenge
      Given my account has a verified TOTP factor
      And my current session is aal1
      When I submit a valid 6-digit TOTP code at the challenge prompt
      Then my session is elevated to aal2
      And I see the protected app shell

    Scenario: Failed MFA challenge
      Given my account has a verified TOTP factor
      And my current session is aal1
      When I submit an incorrect 6-digit code
      Then I remain at aal1
      And I do not see protected app shell content

    Scenario Outline: Repeated failed challenge attempts
      Given my account has a verified TOTP factor
      When I submit "<attempts>" consecutive incorrect codes
      Then the app should apply a lockout or backoff before further attempts are accepted

      Examples:
        | attempts |
        | 5        |
        | 10       |

  Rule: Exemptions from the client-side MFA gate

    Scenario: Quick-login demo/test personas are exempt from MFA
      Given "DEMO_LOGIN_ENABLED" or "DEV_LOGIN_ENABLED" is true for this build
      And I sign in as a seeded test persona
      Then MfaGate recognizes the account as a test account
      And I bypass the enrollment/challenge screens

    Scenario: Entra SSO sessions are exempt from the TOTP gate
      Given I signed in via Microsoft Entra SSO
      And my session JWT's "amr" claim or app_metadata provider indicates SSO
      Then MfaGate treats this session as already sufficiently assured
      And I bypass the TOTP enrollment/challenge screens

  Rule: Security regression — server-side enforcement of aal2 (currently a gap, see security_findings.md #1)

    @security @known-gap
    Scenario: An aal1 token should not be accepted by protected server functions
      Given I hold a valid Supabase session token that has only reached aal1 (MFA not yet completed)
      When I call a protected server function directly (bypassing the browser UI), e.g. "getMyPartnerStatus"
      Then the request SHOULD be rejected for insufficient assurance level
      # Current behavior: requireSupabaseAuth only validates the JWT signature/claims and does not
      # check "aal", so this request currently SUCCEEDS. This scenario documents the expected
      # behavior once Finding #1 in security_findings.md is remediated, and should FAIL against the
      # current implementation — treat it as a regression test to turn green after the fix.

    @security @known-gap
    Scenario: An aal1 token should not satisfy RLS policies for MFA-required data
      Given I hold a valid Supabase session token at aal1
      When I query a table directly via the Supabase REST API using that token
      Then RLS SHOULD deny rows that require aal2
      # Current behavior: no RLS policy checks auth.jwt() ->> 'aal', so this currently succeeds.
