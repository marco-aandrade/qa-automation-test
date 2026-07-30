Feature: Forgot password / reset password
  As a user who forgot their password
  I want to securely reset it
  So that I can regain access to my account

  Rule: Requesting a reset never reveals whether the email exists

    Scenario: Request reset for an existing account
      Given an account exists for "owner@example.com"
      When I submit "owner@example.com" on the forgot-password form
      Then I see a generic confirmation message
      And a reset email is sent via Resend using Vijilan's branded domain (not the raw Supabase action link)

    Scenario: Request reset for a non-existent account
      Given no account exists for "ghost@example.com"
      When I submit "ghost@example.com" on the forgot-password form
      Then I see the exact same generic confirmation message as for an existing account
      And no email is sent

    @security @known-gap
    Scenario: Repeated reset requests are not rate limited
      Given an account exists for "owner@example.com"
      When I submit the forgot-password form for "owner@example.com" 50 times in one minute
      Then the endpoint SHOULD throttle or reject excess requests
      # Current behavior: no rate limiting exists (security_findings.md #2); this scenario should
      # FAIL today and pass once throttling is added.

  Rule: The reset link carries the email forward into the reset form

    Scenario: Email carries over from login to forgot-password
      Given I typed "owner@example.com" into the login form
      When I click "Forgot password?"
      Then the forgot-password form is pre-filled with "owner@example.com"

  Rule: Both Supabase reset link formats are supported

    Scenario: Reset via PKCE code flow
      Given I received a reset email with a link containing "?code=..."
      When I open the link and it lands on "/reset-password"
      Then the app exchanges the code for a session
      And the code parameter is stripped from the URL after use

    Scenario: Reset via token_hash / verifyOtp flow
      Given I received a reset email with a link containing a "token_hash"
      When I open the link and it lands on "/reset-password"
      Then the app calls verifyOtp with the token_hash to establish a session
      And the token is stripped from the URL after use

    Scenario: Expired or already-used reset link
      Given I open a reset-password link that has already been used or has expired
      When the app attempts to exchange the code/token
      Then I see an error explaining the link is invalid or expired
      And I am offered a way to request a new reset link

  Rule: Setting a new password

    Scenario: Successful password reset
      Given I have a valid reset session established from a reset link
      When I submit a new password that meets the minimum length
      Then my password is updated
      And I am redirected to sign in with the new password

    Scenario: New password fails minimum requirements
      Given I have a valid reset session established from a reset link
      When I submit a new password shorter than the minimum length
      Then the submission is rejected client-side and server-side
