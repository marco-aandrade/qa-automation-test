Feature: Authentication
  As a user of the Praxis platform
  I need to authenticate securely
  So that I can access SOC features appropriate to my role

  Background:
    Given the Praxis platform is running
    And the Portal (devmsp-backend) is available at port 8000

  # ---------------------------------------------------------------------------
  # Local login
  # ---------------------------------------------------------------------------

  Scenario: Successful local login with valid credentials
    Given a local Praxis user "analyst@praxis.local" with a valid password
    When I POST to "/api/v1/auth/login" with email "analyst@praxis.local" and correct password
    Then the response status is 200
    And the response contains an "access_token" JWT
    And the response contains the user's "email" and "is_platform_admin" flag

  Scenario: Local login fails with wrong password
    Given a local Praxis user "analyst@praxis.local" with a valid password
    When I POST to "/api/v1/auth/login" with email "analyst@praxis.local" and an incorrect password
    Then the response status is 401
    And the response body contains "Invalid credentials"

  Scenario: Login fails for a non-existent user without revealing timing information
    When I POST to "/api/v1/auth/login" with email "ghost@praxis.local" and any password
    Then the response status is 401
    And the response time is within acceptable range of a failed login for a real user

  Scenario: Login fails for an inactive user
    Given a local user "suspended@praxis.local" whose account is inactive
    When I POST to "/api/v1/auth/login" with valid credentials for "suspended@praxis.local"
    Then the response status is 403
    And the response body contains "Account inactive"

  # ---------------------------------------------------------------------------
  # Portal bridge login
  # ---------------------------------------------------------------------------

  Scenario: Partner user logs in via Vijilan Portal bridge
    Given a Portal user "partner@vijilan.com" with roles ["partner_admin"] exists in devmsp-backend
    When I POST to "/api/v1/auth/login" with email "partner@vijilan.com" and the correct Portal password
    Then the Portal validates credentials and returns a signed JWT
    And the response status is 200
    And a Praxis user row is auto-provisioned with "auth_provider=vijilan_portal"
    And the user's "vijilan_user_id" and "vijilan_roles" are cached
    And the Portal JWT is stored in Redis under "praxis:portal_jwt:{user_id}"

  Scenario: Portal bridge auto-provisions user on first login
    Given "newpartner@vijilan.com" has no existing Praxis account
    And the Portal validates their credentials successfully
    When they log in via Praxis for the first time
    Then a new Praxis user is created with their Portal identity
    And the response includes a valid access_token

  Scenario: Portal bridge gracefully handles Portal outage
    Given the Portal (devmsp-backend) is unavailable
    And a local Praxis user "fallback@praxis.local" exists with auth_provider="local"
    When "fallback@praxis.local" submits login credentials
    Then the local authentication path is used
    And the response status is 200

  Scenario: Portal bridge login failure does not reveal Portal availability
    Given the Portal is unavailable
    When a Portal-only user "partner@vijilan.com" submits login credentials
    Then the response status is 401
    And the response body says "Invalid credentials" (not a Portal error)

  # ---------------------------------------------------------------------------
  # OIDC / Keycloak SSO
  # ---------------------------------------------------------------------------

  Scenario: Vijilan staff user is redirected for silent OIDC login
    Given a user with email "@vijilan.com" is not authenticated
    When they navigate to any protected page
    Then AuthGuard redirects them to "/api/v1/auth/oidc/login?silent=1"
    And sessionStorage["sso_attempted"] is set to prevent redirect loops

  Scenario: OIDC callback exchanges token and provisions user
    Given a valid Keycloak authorization code is received
    When the callback hits "GET /api/v1/auth/oidc/callback"
    Then Praxis exchanges the Keycloak token at Portal /exchange
    And the user is provisioned with "auth_provider=keycloak"
    And the response redirects to the originally requested page

  Scenario: OIDC silent login fails gracefully and falls back to password login
    Given the Keycloak session has expired
    And sessionStorage["sso_attempted"] is already set
    When the AuthGuard runs
    Then the user is sent to "/login" for password-based login
    And no redirect loop occurs

  # ---------------------------------------------------------------------------
  # MFA (TOTP)
  # ---------------------------------------------------------------------------

  Scenario: User with MFA enabled receives a temp token on correct password
    Given a local user with MFA enabled
    When they submit their password correctly
    Then the response status is 200
    And the response contains a "temp_token" instead of "access_token"
    And the response contains "mfa_required": true

  Scenario: MFA verify succeeds with valid TOTP code
    Given a user holds a valid "temp_token" after first-factor login
    When they POST to "/api/v1/auth/mfa/verify" with a correct TOTP code
    Then the response status is 200
    And the response contains a full "access_token" JWT

  Scenario: MFA verify fails with invalid TOTP code
    Given a user holds a valid "temp_token"
    When they POST to "/api/v1/auth/mfa/verify" with an incorrect TOTP code
    Then the response status is 401

  Scenario: User sets up MFA for the first time
    Given an authenticated user without MFA enabled
    When they POST to "/api/v1/auth/mfa/setup"
    Then the response contains a "qr_code" and "secret" for their authenticator app
    And MFA is not yet active until they verify with a valid TOTP

  Scenario: User completes MFA setup by verifying the TOTP
    Given a user has received the MFA setup QR code
    When they POST to "/api/v1/auth/mfa/verify-setup" with a valid TOTP code
    Then MFA is marked as enabled on their account

  Scenario: Platform admin can disable MFA for a user
    Given a platform admin is authenticated
    And a user has MFA enabled
    When the admin POSTs to "/api/v1/auth/mfa/disable" for that user
    Then MFA is disabled and the user can log in with password only

  # ---------------------------------------------------------------------------
  # Session management
  # ---------------------------------------------------------------------------

  Scenario: Refresh token extends an authenticated session
    Given an authenticated user with a valid session
    When they POST to "/api/v1/auth/refresh"
    Then the response status is 200
    And a new "access_token" is returned

  Scenario: Revoke current session
    Given an authenticated user
    When they POST to "/api/v1/auth/revoke"
    Then the session is invalidated
    And subsequent requests with the old token return 401

  Scenario: Revoke all sessions (global logout)
    Given a user with multiple active sessions
    When they POST to "/api/v1/auth/revoke-all"
    Then all their sessions are invalidated across all devices

  # ---------------------------------------------------------------------------
  # Password change
  # ---------------------------------------------------------------------------

  Scenario: User changes their own password successfully
    Given an authenticated local user
    When they POST to "/api/v1/auth/change-password" with their current and a new password
    Then the response status is 200
    And subsequent login with the new password succeeds

  Scenario: Password change fails with wrong current password
    Given an authenticated local user
    When they POST to "/api/v1/auth/change-password" with an incorrect current password
    Then the response status is 400

  Scenario: OIDC users cannot change password via Praxis
    Given an authenticated user with auth_provider "keycloak"
    When they attempt to POST to "/api/v1/auth/change-password"
    Then the response status is 400 with a message that password change is managed by the SSO provider

  # ---------------------------------------------------------------------------
  # Protected route access
  # ---------------------------------------------------------------------------

  Scenario: Unauthenticated request to a protected endpoint is rejected
    When an anonymous request is made to "GET /api/v1/cases"
    Then the response status is 401

  Scenario: Expired JWT is rejected
    Given a user has a JWT that has expired
    When they request "GET /api/v1/auth/me"
    Then the response status is 401

  Scenario: GET /api/v1/auth/me returns current user profile
    Given an authenticated user
    When they GET "/api/v1/auth/me"
    Then the response contains their "id", "email", "vijilan_roles", and "is_platform_admin" fields
