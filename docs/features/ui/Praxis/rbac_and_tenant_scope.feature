Feature: RBAC and Tenant Scope
  As the Praxis platform
  I must enforce multi-tenant isolation and role-based access
  So that users only see and modify data within their authorized scope

  # ---------------------------------------------------------------------------
  # Tier classification (userTier.ts mirrors PraxisTenantScope PHP trait)
  # ---------------------------------------------------------------------------

  Scenario Outline: User tier is classified from vijilan_roles
    Given a user with vijilan_roles <roles>
    When classifyTier() is called on the frontend
    Then the returned tier is "<expected_tier>"

    Examples:
      | roles                          | expected_tier |
      | ["vijilan_analyst"]            | vijilan       |
      | ["msp_admin"]                  | vijilan       |
      | ["admin"]                      | vijilan       |
      | ["partner_admin"]              | partner       |
      | ["organization_manager"]       | partner       |
      | ["customer_analyst"]           | customer      |
      | ["subscriber_viewer"]          | customer      |
      | ["unknown_role"]               | none          |
      | []                             | none          |

  Scenario: Praxis-only platform admin without Portal roles is classified as tier "none"
    Given a user with "is_platform_admin=true" and "vijilan_roles=[]"
    When classifyTier() is called on the frontend
    Then the returned tier is "none"
    And the user cannot access Portal-bridge routes

  # ---------------------------------------------------------------------------
  # Portal bridge access (require_vijilan_user)
  # ---------------------------------------------------------------------------

  Scenario: Vijilan user can access portal-bridge routes
    Given a user with "vijilan_user_id" set and role "vijilan_analyst"
    When they request "GET /api/v1/portal/tickets"
    Then the response status is 200

  Scenario: Praxis-only platform admin is denied portal-bridge routes
    Given a user with "is_platform_admin=true" but no "vijilan_user_id"
    When they request "GET /api/v1/portal/tickets"
    Then the response status is 403
    And the response body says "Vijilan Portal identity required"

  Scenario: User with tier "none" (unknown role) is denied portal-bridge routes
    Given a user with vijilan_roles ["unknown_role"] and no vijilan_user_id
    When they request "GET /api/v1/portal/assets"
    Then the response status is 403

  # ---------------------------------------------------------------------------
  # Tenant scope filtering (Portal side)
  # ---------------------------------------------------------------------------

  Scenario: Vijilan-tier user retrieves tickets across all tenants
    Given a user with role "vijilan_analyst" and tier "vijilan"
    When they request "GET /api/v1/portal/tickets"
    Then the Portal returns tickets for all partners without a partner_id filter

  Scenario: Partner-tier user retrieves only their partner's tickets
    Given a user with role "partner_admin" scoped to partner_id 42
    When they request "GET /api/v1/portal/tickets"
    Then the Portal applies "WHERE partner_id = 42" automatically via TenantScoped trait
    And tickets from other partners are not returned

  Scenario: Customer-tier user retrieves only their company's tickets
    Given a user with role "customer_analyst" scoped to partner_id 42 and company_id 99
    When they request "GET /api/v1/portal/tickets"
    Then the Portal applies "WHERE partner_id = 42 AND company_id = 99"
    And tickets from other companies are not returned

  Scenario: Users with tier "none" are denied all data (fail-closed)
    Given a user whose roles produce tier "none"
    When the Portal evaluates their tenant scope
    Then the effective filter is "WHERE 1=0" (returns zero rows)

  # ---------------------------------------------------------------------------
  # Praxis native RBAC (role-permission-binding)
  # ---------------------------------------------------------------------------

  Scenario: Platform admin bypasses all Praxis permission checks
    Given a user with "is_platform_admin=true"
    When they access any Praxis-native endpoint
    Then the RBAC check is bypassed and access is granted

  Scenario: Vijilan-global user is auto-promoted to platform admin on first use
    Given a user whose roles satisfy is_vijilan_global_user()
    When get_current_user() resolves their identity
    Then "is_platform_admin" is set to true on their session

  Scenario: Role permission with "deny" effect overrides any "allow" binding
    Given a user has an "allow" binding for permission "cases:read"
    And the same user has a "deny" binding for permission "cases:read" in a different role
    When the RBAC check runs for "cases:read"
    Then access is DENIED (deny takes precedence)

  Scenario: Expired role binding is not honored
    Given a user has a role binding that expired yesterday
    When the RBAC check runs for that permission
    Then the binding is treated as if it does not exist

  Scenario: User inherits permissions from ancestor tenant node
    Given a tenant hierarchy: /platform/partner1/customer1
    And a user has a role bound at /platform/partner1
    When that user acts within /platform/partner1/customer1
    Then the permission is inherited via path traversal

  Scenario: User cannot access sibling tenant node data
    Given a user has a role bound at /platform/partner1
    And another tenant /platform/partner2 exists
    When that user requests data scoped to /platform/partner2
    Then access is denied

  # ---------------------------------------------------------------------------
  # require_platform_admin dependency guard
  # ---------------------------------------------------------------------------

  Scenario: Non-platform-admin cannot access admin-only endpoints
    Given an authenticated user who is not a platform admin
    When they request "GET /api/v1/admin/iam" or any /admin/* endpoint
    Then the response status is 403

  Scenario: Platform admin can access all admin endpoints
    Given an authenticated platform admin
    When they request "GET /api/v1/admin/iam"
    Then the response status is 200

  # ---------------------------------------------------------------------------
  # User JWT forwarding to Portal (bridge identity)
  # ---------------------------------------------------------------------------

  Scenario: Bridge call includes both user_jwt and acting_vijilan_user_id headers
    Given an authenticated user with a cached Portal JWT in Redis
    When Praxis makes any portal bridge call on behalf of that user
    Then the HTTP request to devmsp-backend includes the "Authorization: Bearer <portal_jwt>" header
    And the "X-Praxis-Acting-Vijilan-User-Id" header is set to the user's vijilan_user_id

  Scenario: Bridge call fails if Portal JWT is not cached
    Given a user whose Portal JWT has expired from Redis
    When Praxis attempts a portal bridge call
    Then a re-authentication error is returned prompting the user to log in again
