Feature: Cross-cutting security regression scenarios
  As the security-conscious owner of this codebase
  I want a consolidated set of regression scenarios covering the review's findings
  So that fixes can be verified and future changes don't reintroduce these gaps
  # Cross-reference: test/security_findings.md has full detail, severity, and file:line for each item below.

  Rule: Multi-tenant data isolation (RLS)

    Scenario Outline: A user from one partner cannot read another partner's records
      Given a "<table>" record belongs to partner "Acme MSP"
      When a signed-in user from partner "Beta VAR" queries "<table>" for that record's ID
      Then zero rows are returned (RLS-scoped), not a 403 with data leakage in the error

      Examples:
        | table          |
        | clients         |
        | quotes           |
        | contracts         |
        | devices            |
        | invoices            |
        | signed_documents     |

    Scenario: A user cannot write to another partner's records
      Given a "quotes" record belongs to partner "Acme MSP"
      When a signed-in user from partner "Beta VAR" attempts to update that quote
      Then the write is denied by RLS (FORCE ROW LEVEL SECURITY)

  Rule: Service-role key never reaches the browser

    @security
    Scenario: supabaseAdmin client is absent from the client bundle
      Given the production client bundle is built
      When the bundle is inspected for the service-role key or the supabaseAdmin client module
      Then neither is present in any browser-shipped chunk

  Rule: MFA assurance level (see mfa.feature for full detail)

    @security @known-gap
    Scenario: Reference to server-side aal2 enforcement gap
      Given security_findings.md Finding #1 describes MFA as client-side-only
      Then see mfa.feature "Security regression" scenarios for the specific test cases

  Rule: Rate limiting on sensitive unauthenticated endpoints

    @security @known-gap
    Scenario Outline: Sensitive public endpoints should be rate limited
      Given the "<endpoint>" endpoint is unauthenticated or lightly authenticated
      When it receives a high volume of requests from a single source in a short window
      Then it SHOULD throttle or reject excess requests
      # Currently only enforced for none of these except general Cloudflare edge protections.

      Examples:
        | endpoint                              |
        | forgot-password request                |
        | login attempt                            |
        | signup                                     |
        | /api/public/quotes/$slug.sign               |

  Rule: Secret comparison must be constant-time

    @security @known-gap
    Scenario: escalate-due scheduler secret comparison
      Given security_findings.md Finding #5
      Then "src/routes/api/ir/escalate-due.ts" should compare its secret using a constant-time
        comparison (matching the pattern already used for Twilio/DocuSign/OAuth state)

  Rule: Demo/dev login must never be reachable in production

    @security
    Scenario: Production build excludes dev-login personas
      Given a production build is created without VITE_DEMO_LOGIN or VITE_DEV_LOGIN_PASSWORD set
      Then DEV_PERSONAS resolves to an empty list
      And the quick-login persona picker panel does not render

    @security
    Scenario: workers_dev remains disabled
      Given wrangler.toml is inspected
      Then "workers_dev" is "false"
      And the only public route is the Cloudflare-Access-gated custom domain

  Rule: Injection and unsafe rendering surface

    Scenario: No unsanitized dangerouslySetInnerHTML with user-controlled data
      Given the codebase is scanned for dangerouslySetInnerHTML usage
      Then every usage renders developer-authored content only, never raw user input

    Scenario: No dynamic SQL built from user input
      Given supabase/migrations is scanned for "execute format(...)" and similar dynamic SQL
      Then all dynamic SQL operates over a static, hardcoded list of identifiers, never user input

  Rule: CORS

    Scenario: No wildcard CORS on authenticated API routes
      Given src/routes/api/* and server.ts are inspected
      Then no route sets "Access-Control-Allow-Origin: *" on an authenticated endpoint
