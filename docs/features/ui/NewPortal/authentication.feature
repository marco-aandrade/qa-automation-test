Feature: Authentication (sign up, sign in, sign out)
  As a partner user or Vijilan staff member
  I want to securely create an account and sign in
  So that I can access the tenant-scoped portal

  Background:
    Given the Vijilan Portal is reachable at "portal.vijilan.io"
    And Cloudflare Turnstile bot protection is enabled on signup

  Rule: New partner signup creates a pending-approval account

    Scenario: Successful signup with valid Turnstile token
      Given I am not signed in
      And I submit a valid Turnstile token
      When I sign up with a unique email, a company name, and a password
      Then a new partner organization is created in "pending approval" status
      And I am signed in and see the "PendingApprovalBanner"
      And I can explore Guard and ThreatAssess in a limited capacity while pending

    Scenario: Signup fails closed when Turnstile secret is misconfigured
      Given the server-side TURNSTILE_SECRET is unset or invalid
      When I submit the signup form with any Turnstile token
      Then the signup request is rejected
      And no account is created

    Scenario: Signup is rejected with an invalid or missing Turnstile token
      Given I submit no Turnstile token or an expired one
      When I submit the signup form
      Then the signup request is rejected with a validation error

    Scenario Outline: Password policy enforcement at signup
      Given I am on the signup form
      When I enter the password "<password>"
      Then the client-side strength meter shows "<meter_result>"
      And the server accepts the password only if it meets the minimum length

      Examples:
        | password     | meter_result |
        | 1234567      | too short    |
        | password1    | weak         |
        | Correct$Horse99 | strong    |

    Scenario: Duplicate email signup
      Given an account already exists for "owner@example.com"
      When I sign up again with "owner@example.com"
      Then I receive a generic error that does not confirm whether the account exists

  Rule: Sign-in requires valid credentials and does not leak account existence

    Scenario: Successful sign-in with valid credentials
      Given a confirmed account exists with a known password
      When I sign in with the correct email and password
      Then I receive a valid Supabase session
      And I am redirected to the authenticated app shell (subject to the MFA gate)

    Scenario: Sign-in fails with incorrect password
      Given a confirmed account exists
      When I sign in with the correct email and an incorrect password
      Then I see a generic "invalid credentials" error
      And no session is issued

    Scenario: Sign-in fails for a non-existent email
      Given no account exists for "nobody@example.com"
      When I sign in with "nobody@example.com" and any password
      Then I see the same generic "invalid credentials" error as a wrong password
      And the response does not reveal whether the email is registered

    Scenario: Google OAuth sign-in
      Given Google OAuth is configured
      When I choose "Continue with Google" and complete the OAuth consent screen
      Then a Supabase session is established from the OAuth provider
      And the MFA gate treats this as an SSO session per its provider-detection logic

  Rule: Public routes remain accessible without authentication

    Scenario Outline: Unauthenticated users can reach public routes
      Given I am not signed in
      When I navigate to "<public_route>"
      Then I am not redirected to the login page

      Examples:
        | public_route        |
        | /login               |
        | /signup               |
        | /forgot-password      |
        | /legal/terms           |
        | /legal/privacy          |
        | /legal/cookies           |
        | /c/some-hosted-quote-slug |

    Scenario: Unauthenticated users are redirected away from protected routes
      Given I am not signed in
      When I navigate to "/clients"
      Then I am redirected to "/login"

  Rule: Sign-out invalidates the client session

    Scenario: Sign out clears session and cached tenant data
      Given I am signed in with an active session
      When I sign out
      Then my Supabase session is cleared
      And all TanStack Query cached tenant-scoped data is invalidated
      And I am redirected to "/login"
