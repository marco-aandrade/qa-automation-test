# new-portal (Vijilan Portal)

## 1. What It Is

**Vijilan Portal** (deployed as `portal.vijilan.io`) is the multi-tenant **MSSP partner console** —
the operator-grade web app MSP/MSSP/VAR/Distributor partners use to sell, provision, operate, bill,
and report on Vijilan's managed security services for their own downstream (end-customer) clients.
Vijilan is channel-only: it never sells or supports end customers directly, so every partner-facing
surface in this app must stay free of anything an end client or a partner shouldn't see (internal
cost/margin, other partners' data, PSM identities, etc.).

Core products surfaced in the portal's Solution Builder / quoting flows: **ThreatRespond** (24/7
MDR), **ThreatDefend** (managed EDR on CrowdStrike Falcon), **NextDefend** (next-gen
endpoint/network defense), **ThreatAssess** (posture assessments), **Vijilan Guard** (self-serve
tier), and an **Academy** certification track (VCP-Master/VCP-DE/VCP-Sales) for partner staff. The
AI/SOC engine partner incidents get escalated from/to is **Praxis** (`ai-soc-platform`), bridged via
`src/routes/api/ir/praxis.ts`.

Personas:
1. **MSP partner users** (primary) — owners/sales/engineers at a partner org; manage their own
   clients, devices, quotes, contracts, billing, and incident response inside the portal.
2. **End clients of a partner** (limited surface) — receive co-branded hosted quotes (`/c/$slug`)
   and, via the incident-response module, escalation contact/ack flows; they never log into the
   partner console itself.
3. **Vijilan internal staff** (`/admin/*`) — approve partner applications, manage the staff roster
   and capability matrix, configure integrations/catalog, review the audit trail, and impersonate a
   partner for support. Role state lives in `user_roles`/`vijilan_users` + a `has_role()`/
   `current_staff_role()` SECURITY DEFINER helper, not on `profiles` (display-only staff flags
   there). One bootstrap **platform_owner** is auto-granted by a DB trigger keyed to an exact,
   specific email match (not a domain match) — see Finding-style note in §9.

No `README.md` at repo root; `CLAUDE.md` (repo root) and `.lovable/plan.md` are the primary internal
architecture/product references this file draws from, reconciled here against the actual `src/routes`
tree, `supabase/migrations/`, and `docs/*.md` runbooks — several of which describe features shipped
*after* `.lovable/plan.md` was last updated (see §7).

## 2. Tech Stack

| Layer | Choice |
|---|---|
| Framework | TanStack Start v1 (React 19 + Vite 7), file-based routing, SSR-capable |
| Hosting | Cloudflare Workers (`wrangler`), custom domain `portal.vijilan.io` behind Cloudflare Access |
| Styling | Tailwind CSS v4 + shadcn/ui (`src/components/ui/*`) — semantic design tokens, no hardcoded colors/hex |
| Backend | Supabase (Postgres + Auth + Storage), branded internally as "Lovable Cloud" |
| Data fetching | TanStack Query, `QueryClient` in router context; loaders use `ensureQueryData`, components use `useSuspenseQuery` |
| Email / SMS | Resend / Twilio (E.164 validation, STOP/START opt-in webhook) |
| E-signature | DocuSign (agreements, Connect webhook) |
| AI (server-side) | Anthropic Messages API — Report Compiler only (Sonnet for extraction, Opus for rendering); dormant until `ANTHROPIC_API_KEY` is set |
| Bot protection | Cloudflare Turnstile on signup |
| Package manager | npm (CI source of truth, `npm ci`) with a secondary `bun.lock`/`bunfig.toml` for local use (24h supply-chain minimum-release-age guard) |
| Testing | Vitest only (unit + API/integration) — **no Playwright/Cypress/E2E suite lives in this repo**; UI-level BDD coverage for this app is maintained externally in `qa-use-case` (see §11) |

## 3. Directory Structure

```
new-portal/
├── src/
│   ├── routes/                    # file-based routes, flat dot-separated names (see src/routes/README.md)
│   │   ├── __root.tsx             # app shell: QueryClientProvider, MfaGate, ImpersonationBanner,
│   │   │                          #   PendingApprovalBanner, OnboardingWizard, isPublicPath() allowlist
│   │   ├── index.tsx              # partner dashboard (sci-fi coverage-mesh hero, see §7)
│   │   ├── login.tsx / signup.tsx / forgot-password.tsx / reset-password.tsx / invite.$token.tsx
│   │   ├── legal.{terms,privacy,cookies}.tsx
│   │   ├── clients.index.tsx / clients.$id.tsx / devices.tsx / audit-log.tsx
│   │   ├── solutions.tsx / solutions.index.tsx / solutions.enterprise.tsx
│   │   ├── quotes.tsx / contracts.tsx / documents.tsx
│   │   ├── billing.tsx / subscriptions.tsx
│   │   ├── guard.tsx / threat-assess.tsx / reports.tsx
│   │   ├── marketing-hub.tsx / sales-hub.tsx / academy.tsx / team.tsx / settings.tsx / integrations.tsx
│   │   ├── c.$slug.tsx            # public hosted quote page
│   │   ├── admin.tsx / admin.index.tsx / admin.partners.{index,$id}.tsx / admin.approvals.tsx /
│   │   │   admin.users.tsx / admin.catalog.tsx / admin.integrations.tsx / admin.onboarding.tsx /
│   │   │   admin.activity.tsx / admin.audit.tsx
│   │   └── api/                   # standalone route handlers (server.handlers.<METHOD>), not server fns
│   │       ├── health.ts, quotes.ts, quotes.preview.ts        # GHL Quote API front door
│   │       ├── docusign/connect.ts, integrations/callback.ts
│   │       ├── ir/{praxis,escalate-due,ack.$token}.ts
│   │       └── public/{quotes.$slug,quotes.$slug.sign,quotes.$slug.pdf,quotes.$slug.docx,twilio.inbound}.ts
│   ├── components/
│   │   ├── auth/mfa-gate.tsx      # client-side TOTP aal2 gate
│   │   ├── portal/                # sidebar, top bar, banners, dialogs, footer, stat-strip
│   │   │   └── scifi/             # dependency-free interaction kit (see §7) — animated-number,
│   │   │                          #   soc-beam-map, drill-down-sheet, border-beam, spotlight,
│   │   │                          #   radar-sweep, expandable-row, pulse-dot, scan-reveal, hover-peek
│   │   ├── devices/, clients/, solutions/   # feature-scoped dialogs
│   │   └── ui/                    # shadcn primitives
│   ├── integrations/supabase/     # generated client.ts / client.server.ts (Proxy-wrapped singletons,
│   │                              #   both marked do-not-hand-edit), auth-attacher.ts, auth-middleware.ts
│   └── lib/                       # ~45 modules; two suffix conventions matter:
│       ├── *.functions.ts         # createServerFn RPC modules, client-import-safe (partner, admin,
│       │                          #   admin-catalog, admin-integrations, admin-onboarding, agreements,
│       │                          #   team, signup, password, ir, notifications, quotes-send,
│       │                          #   quotes-public, report, staff-directory, partner-integrations, outlook)
│       ├── *.server.ts            # server-only, never bundled to the browser (docusign, quote-pdf,
│       │                          #   quote-doc, quote-api, report-ai, ir-crypto, entra-sync,
│       │                          #   signed-documents, integrations-oauth, config, devmsp/client)
│       ├── email/, sms/, messaging/   # Resend + Twilio senders, templates.ts
│       └── devmsp/                # bridge to devmsp-backend (Laravel "Core") — see §12
├── supabase/migrations/           # 110 timestamp+NNNN-prefixed SQL files, 0001 → 0103 (gaps are
│                                  #   intentional — see §6); FORCE ROW LEVEL SECURITY everywhere
├── tests/                         # Vitest only — unit/ (mirrors src/lib/**), api/ (route handlers),
│                                  #   plus project_briefing.md / security_findings.md / README.md
│                                  #   (this repo's own internal architecture+security review, not the
│                                  #   qa-use-case BDD catalog — see §11)
├── docs/                          # ops runbooks + as-built feature specs (see §7, §8, §12)
├── scripts/                       # build-contract-pdfs.mjs, seed-test-accounts.mjs (one-off, not dev-loop)
├── .lovable/plan.md               # product/persona master description (partially superseded — see §7)
├── CLAUDE.md                      # architecture reference for Claude Code in this repo
├── wrangler.toml, Dockerfile, docker-compose.yml, appspec.yml   # Cloudflare Worker + container/CodeDeploy config
└── bitbucket-pipelines.yml, buildspec.yml, .github/workflows/deploy.yml   # see §10 (Bitbucket is authoritative)
```

## 4. Running It Locally

```bash
npm install
npm run dev            # vite dev
```

- `npm run build` / `npm run build:dev` — production / development-mode build.
- `npm run deploy` — `vite build && wrangler deploy --config wrangler.toml`. **Always** pass
  `--config` explicitly: Nitro's Cloudflare preset also emits its own `.output/server/wrangler.json`,
  and `wrangler` silently prefers that file (wrong worker name, missing `account_id`) if omitted.
- `npm run lint` / `npm run format` — ESLint (flat config; Prettier violations surface as lint
  errors) / `prettier --write .`.
- Env vars, three tiers (see `src/lib/config.server.ts`): `VITE_*` (build-time, inlined into the
  client bundle), `wrangler.toml [vars]` (public, Worker-runtime, version-controlled — publishable
  Supabase key + `PUBLIC_SIGNUP_ENABLED`), and Cloudflare Worker secrets (private, set outside the
  repo, read via `process.env` only inside request handlers — Workers bind env per-request, never
  at module/startup scope).
- `wrangler.toml` deliberately sets `workers_dev = false` so the only public entry point is the
  Cloudflare-Access-gated custom domain — required so the demo/dev quick-login panel
  (`src/lib/dev-logins.ts`) can never be reached on the open internet even if a build flag were
  mis-set (see §9).
- **Dormant-until-configured features** (render fine, functionality gated behind a "not configured"
  notice rather than failing) if their secrets are unset: Report Compiler (`ANTHROPIC_API_KEY`),
  Entra directory sync (`ENTRA_TENANT_ID` / `ENTRA_GRAPH_CLIENT_ID` / `ENTRA_GRAPH_CLIENT_SECRET`),
  Entra ID / M365 client-log-source Connect buttons (`INTEGRATIONS_ENTRA_ID_CLIENT_ID` /
  `INTEGRATIONS_MICROSOFT_365_CLIENT_ID` / `INTEGRATIONS_STATE_SECRET`), IR auto-escalation cron
  (`IR_SCHEDULER_SECRET`, prod-only — no staging cron wiring).

## 5. Testing Setup

**Vitest only** — `vitest.config.ts` is a deliberately separate file from `vite.config.ts` (that
file's `defineConfig()` comes from `@lovable.dev/vite-tanstack-config`, accepts no pass-through
`test` key, and its header comment warns against hand-editing it; Vitest auto-discovers
`vitest.config.ts` instead). Environment is `node` — no jsdom/React Testing Library, nothing here
mounts components.

- `tests/unit/` mirrors `src/lib/**` path-for-path (e.g. `tests/unit/lib/quotes-data.test.ts` ↔
  `src/lib/quotes-data.ts`). Covers pure/deterministic logic: pricing/margin math, formatters,
  coverage scoring/simulations, recommendations, email/SMS template rendering, Twilio guard clauses
  — plus two security-sensitive chokepoints tested in depth: `toPublicQuote()`'s cost/margin/
  internal-id allow-list, and the GHL Quote API's fail-closed constant-time bearer-auth check
  (`isAuthorizedApiRequest`).
- `tests/api/` tests `src/routes/api/**` file-route handlers directly (`Route.options.server!.
  handlers.<METHOD>!({ request, params })` — the same call shape TanStack Start's own server uses),
  with `tests/api/support/fake-supabase-admin.ts` providing a scriptable fake for the service-role
  client (records every `.from()`/`.rpc()` call for assertions) and `support/http.ts` building
  `Request` objects. Webhook routes with HMAC verification (DocuSign Connect, IR/Praxis, Twilio
  inbound) are tested with a genuinely correct computed signature, not a stubbed check.
- **Not covered**: the `use*` React Query hooks that import the browser Supabase client as a
  module-level singleton (`coverage-data.ts`, `clients.ts`, `guard.ts`, `fleet-data.ts`, etc.) — would
  need a live/staging Supabase project or `vi.mock`-based hook-mocking infrastructure that doesn't
  exist yet; and any real DocuSign/Twilio/Resend network call (mocked at the module boundary
  instead). See `tests/README.md` for the full breakdown.
- Run: `npm run test` (whole suite once), `npm run test:watch`, or the CI-mirroring
  `npm run test:unit` / `npm run test:api` (each writes its own JUnit XML under `test-results/`).
  `npx vitest run <path>` / `-t "<name filter>"` for scoped runs.

**Relationship to this (`qa-use-case`) repo**: this app has no Playwright/E2E suite of its own —
UI-level BDD scenario coverage for the portal lives here instead, under
`docs/features/ui/NewPortal/*.feature` (see §11 for coverage and known drift against the current
`src/routes` tree).

## 6. Architecture Highlights

- **Routing**: flat, dot-separated file names in `src/routes/` (e.g. `admin.partners.$id.tsx`,
  `legal.privacy.tsx`, `invite.$token.tsx`) — see `src/routes/README.md` for the `$id`/`{-$category}`/
  `$.tsx` splat/`_layout.tsx` conventions. `routeTree.gen.ts` is auto-generated, never hand-edited.
  `__root.tsx` wraps every route in `MfaGate`, `ImpersonationBanner`, `PendingApprovalBanner`,
  `OnboardingWizard`, and defines the public-route allowlist (`/login`, `/signup`,
  `/forgot-password`, `/reset-password`, `/legal*`, `/c/*`, `/blog*`).
- **Server functions**: `createServerFn` from `@tanstack/react-start`, one handler per export,
  across ~20 `*.functions.ts` files. Standalone webhook/public endpoints instead live under
  `src/routes/api/**` as file routes with a `server.handlers.<METHOD>` export.
- **Auth plumbing** (two cooperating middlewares — losing either breaks auth):
  `src/integrations/supabase/auth-attacher.ts` (client-side, attaches the browser Supabase session
  as a Bearer header on outgoing server-fn calls, wired once globally in `src/start.ts`) and
  `src/integrations/supabase/auth-middleware.ts`'s `requireSupabaseAuth` (server-side, verifies that
  header via `supabase.auth.getClaims`, injects `{ supabase, userId, claims }`). **This middleware
  validates the JWT only — it does not check `aal` (MFA assurance level)**; see §9.
- **Three Supabase clients**: browser publishable (`client.ts`), auth-attached server client (RLS
  applies as the calling user), and `supabaseAdmin` (service-role, `client.server.ts`) — reserved for
  verified webhooks/admin tasks, always reached via a dynamic `import("@/integrations/supabase/
  client.server")` inside a handler body, never statically imported into any `.tsx` file.
  `client.server.ts` also refuses to run locally if `VITE_SUPABASE_URL`/`SUPABASE_URL` point at
  different Supabase projects (split-brain guard).
- **Database / authorization**: every table has both `ENABLE ROW LEVEL SECURITY` and
  `FORCE ROW LEVEL SECURITY`. Role/permission checks are centralized in `SECURITY DEFINER` helper
  functions in a private `app` schema (`app.is_vijilan_staff()`, `app.is_vijilan_admin()`,
  `app.current_partner_id()`, `app.current_partner_role()` — impersonation-aware, migration 0081 —
  `public.current_staff_role()` + the staff capability-matrix helpers from migrations 0083–0086),
  rather than inlined role logic in policies. Several core nouns were renamed mid-project
  (`msps`→`partners`, `msp_users`→`partner_users`, `vijilan_role` values
  `super_admin/sales/csm`→`platform_owner/platform_admin/platform_user`) — always grep migrations
  for the current name rather than trusting an older doc/comment.
- **Impersonation** (`src/lib/impersonation.ts`, migration 0081): staff "view/act as partner",
  RPC-driven (not server-fn, so it survives hard reloads), gated to `platform_owner`/
  `platform_admin` in the RPCs themselves, every start/switch/stop audit-logged, 30-minute
  auto-expiry.
- **Dev/demo login** (`src/lib/dev-logins.ts`): persona quick-login gated by two independent
  build-time flags (`DEV_LOGIN_ENABLED` only under `import.meta.env.DEV`; `DEMO_LOGIN_ENABLED` only
  if `VITE_DEMO_LOGIN` is set) — CI does not set the enabling flag today.
- **Path alias**: `@/*` → `./src/*`, resolved via `vite-tsconfig-paths`; `tsconfig.json`'s `include`
  was extended to cover `tests/**/*.ts` specifically so the alias resolves in test files too.
- **Messaging**: Resend (email) + Twilio (SMS) both logged to `message_log` with dedupe keys. The
  Twilio inbound webhook verifies HMAC signature before trusting payload — the fail-closed pattern
  to follow for any new inbound webhook.

## 7. Major Feature Areas

Ground-truthed against the current `src/routes` tree and `supabase/migrations/` (some differ from
what `.lovable/plan.md` describes, since that file predates several later migrations/routes —
notably it still lists `/admin/psm-scorecard`, `/admin/case-studies`, `/admin/templates`,
`/admin/compose` as admin sub-areas and `/networks`/`/users`/`/applications` as inventory routes;
none of those exist as routes today — the closest current equivalents are `admin.catalog.tsx`,
`admin.integrations.tsx`, `admin.onboarding.tsx`, `admin.activity.tsx`, `admin.audit.tsx`, and a
single `clients`/`devices` inventory pair):

1. **Auth, onboarding & access control** — signup/signin, mandatory TOTP MFA (`MfaGate`), forgot/
   reset-password (handles both PKCE `?code=` and implicit `#access_token=` Supabase flows), partner
   application + `PendingApprovalBanner`, team invites (`/invite/$token`), legal acceptance gates.
2. **Solution Builder & Quoting** (`/solutions`, `/solutions/enterprise`, `/quotes`) — interactive
   configurator, DB-backed quotes with line items/branding/status workflow, hosted public quote
   (`/c/$slug`) + PDF/DOCX endpoints. A separate **GHL Quote API** (`src/routes/api/quotes*.ts`,
   migration 0091) lets GoHighLevel originate a quote via bearer-auth webhook — the portal prices
   server-side and never trusts a caller-supplied price/partner/client id (see §12).
3. **Contracts & Documents** (`/contracts`, `/documents`) — DocuSign-integrated agreements (Connect
   webhook, migrations 0100–0103) and signed-document storage.
4. **Inventory** — `/clients` + `/clients/$id` (end-customer accounts, incl. status/decommissioning,
   migrations 0093–0094) and `/devices` (endpoint inventory with bulk CSV import/export). `/audit-log`
   is a partner-facing, append-only activity feed (distinct from staff-facing `admin.audit.tsx`).
5. **Billing & Subscriptions** (`/billing`, `/subscriptions`) — invoice/subscription views; Stripe
   sync is planned, not yet wired.
6. **Security posture** (`/guard`, `/threat-assess`) — findings UI incl. connector scan ingestion
   (e.g. Wiz via `connector_security_scan`).
7. **Incident Response** (no dedicated top-level route yet — surfaced via `src/lib/ir.ts`/
   `ir.functions.ts` and `src/routes/api/ir/**`; migrations 0072–0075, 0079) — org-unit escalation
   chains, contact verification, tabletop/readiness exercises, and two webhooks: `api/ir/praxis`
   (Praxis-originated incident declaration, shared-secret auth, fail-closed) and
   `api/ir/escalate-due` (per-minute cron-driven auto-escalation, prod-only — see §8).
8. **Report Compiler** (`/reports`, migration 0076) — Anthropic-API-backed: extracts cited facts
   from uploaded PDFs (Citations API + a `record_facts` tool for structured output, capped at 100
   pages/request), then renders an audience-shaped draft from those facts in a second, separate
   call. Dormant until `ANTHROPIC_API_KEY` is set; a human approves every draft, nothing auto-sends.
   **Zero Data Retention with Anthropic must be in place before real client documents are sent** —
   until then, treat as internal/testing only.
9. **Marketing & Sales enablement** (`/marketing-hub`, `/sales-hub`, `/academy`).
10. **Admin console** (`/admin/*`, `noindex,nofollow`) — `partners` (approvals), `users` (staff
    roster + capability matrix), `catalog`, `integrations`, `onboarding`, `activity`, `audit`. Gated
    by `checkIsAdmin()`; every admin server fn follows an
    `assertAdmin`/`assertStaff`/`assertCan`/`assertOwner`-first-line pattern.
11. **Unified messaging/notifications** — `message_log` audit table, per-user
    `notification_preferences` (`/settings`), Resend/Twilio senders.
12. **Integrations** (`/integrations`) — Microsoft Outlook OAuth, Entra directory sync (staff-side
    user import, dormant until Graph credentials set), client-side log-source Connect buttons
    (Entra ID/M365, Google Workspace, Okta/AWS/Azure/GCP secret-paste into Supabase Vault,
    ThreatSensor on-prem download link) — see §8 runbooks. The portal only records the
    connect/consent state (`integrations` table); a separate ingestion pipeline (not in this repo)
    does the actual log collection.
13. **Sci-fi interaction UI kit** (`src/components/portal/scifi/`) — **shipped**, not a spec: a
    dependency-free (CSS keyframes/SVG/rAF) set of primitives (animated-number, soc-beam-map,
    drill-down-sheet, border-beam, spotlight, radar-sweep, expandable-row, pulse-dot, scan-reveal,
    hover-peek) rolled out page-by-page per `docs/scifi-interaction-rollout-spec.md`. Rules worth
    knowing when touching these pages: presentation-only (no data/RLS/route-contract changes),
    `prefers-reduced-motion` must fully disable animation, one ambient effect per screen max, and
    Quotes/Billing/Reports/legal/admin stay calm (no ambient effects) by design.
14. **VPX: ThreatAssess partner opt-in & PSM console** — **spec only, not yet built**
    (`docs/vpx-threatassess-optin-spec.md`): no `partner_optin_*` migrations and no
    `src/routes/go.$token.tsx` / `admin.vpx.tsx` exist in the current tree. When picking this up,
    treat the doc as the design brief, not a changelog of work already done.

## 8. Ops Runbooks (`docs/*.md`)

These are as-built/how-to-enable docs for features that are code-complete but gated behind external
config, not aspirational specs (except the two called out in §7.13–7.14):
- `entra-directory-sync-runbook.md` — staff-side Entra user import into `/admin/users`; separate
  from SSO (needs an Entra **Graph application**, client-credentials, `User.Read.All`).
- `integrations-entra-app-runbook.md` — client log-source Entra ID/M365 Connect buttons; app-only
  Graph consent captured by the portal, actual log ingestion done by a separate pipeline.
- `sso-entra-runbook.md` — **planned fast-follow**, not yet built: Entra ID SSO for Vijilan internal
  staff via Supabase's SAML SSO add-on. Explicitly scoped to internal staff only — partner/end-
  customer auth stays email+password+TOTP unless a partner separately requests SSO.
- `ir-escalation-cron-runbook.md` — prod-only Supabase `pg_cron` → `/api/ir/escalate-due` wiring
  (idempotent, fail-closed on bad `x-vijilan-signature`); notes A2P 10DLC campaign registration is
  needed before SMS escalation delivers at volume.
- `report-compiler-anthropic-runbook.md` — `ANTHROPIC_API_KEY` setup + the ZDR requirement from §7.8.
- `scifi-interaction-rollout-spec.md`, `vpx-threatassess-optin-spec.md` — see §7.13–7.14.

## 9. Security Posture

Summarized from `tests/security_findings.md` (this repo's own internal static review, 2026-07-22;
static/code-only, no dynamic pentest, no live Supabase project queried) — verify against current
code before treating as ground truth, since the codebase has moved since that pass.

**Solid, by design:**
- RLS + `FORCE ROW LEVEL SECURITY` on every table across 100+ migrations; the only `USING (true)`
  policies are `SELECT`-only on genuinely global reference/catalog tables.
- Admin/staff server fns consistently gate via `assertAdmin`/`assertStaff`/`assertCan`/`assertOwner`
  as the first line, returning "not found" rather than "forbidden" to avoid existence leaks.
- Webhook signature verification (Twilio, DocuSign Connect, OAuth state, IR/Praxis) uses
  `timingSafeEqual` and fails closed on missing config/signature/mismatch.
- No SQL injection / `eval` / unsafe `dangerouslySetInnerHTML`; no CORS wildcard; Bearer-token API
  auth structurally limits CSRF; hosted quote slugs are full random UUIDs with a sanitizing
  cost/margin-stripping projection before anything reaches an unauthenticated visitor.
- The production demo-login risk (§4/§6) is currently mitigated correctly, though it is an
  architecturally client/build-flag-only control with no independent server-side backstop.

**Open gaps** (see `tests/security_findings.md` for full detail/severity):
1. **[HIGH]** MFA (`aal2`) is enforced **client-side only** (`MfaGate`) — `requireSupabaseAuth`
   validates the JWT but never checks assurance level, so a captured/stolen `aal1` token is treated
   identically to a fully-MFA'd session at the server-fn/RLS layer. No server-side or RLS-level
   `aal2` check exists anywhere in the codebase as of the last review.
2. **[MEDIUM]** No rate limiting on `requestPasswordReset` (no email-enumeration leak, but no
   throttling either).
3. **[MEDIUM]** Password policy is an 8-character minimum with no server-side complexity/breach
   check.
4. **[MEDIUM]** `signupAccount` sets `email_confirm: true` without an actual verification step.
5. **[LOW]** `escalate-due.ts`'s scheduler-secret comparison uses `!==` instead of the
   `timingSafeEqual` used everywhere else.
6. **[LOW]** `quotes.$slug.sign.ts` accepts unverified signer name/email on the public quote-sign
   POST (likely superseded by the DocuSign flow for anything needing legal enforceability).

Suggested priority order (per the review): #1 first (undermines the product's core MFA guarantee),
then #2–#4, then the trivial #5, then decide on #6.

## 10. CI/CD

`bitbucket-pipelines.yml` is authoritative (remote is Bitbucket, not GitHub) — despite a retired
`.github/workflows/deploy.yml` still existing in the tree. Two steps: `build-deploy` (push to
`master` only — `npm ci && npm run build && wrangler deploy`) and `unit-tests` (`npm ci && npm run
test`, on pushes to `main`/`develop` and every pull request; in practice run as the two separate
`test:unit`/`test:api` scripts with their own JUnit output). Branch-name split is intentional:
`master` deploys, `main`/`develop` only run tests. Neither CI path runs `lint` as a gate.

## 11. QA / BDD Coverage (this repo — `qa-use-case`)

This app has no first-party UI test automation; Gherkin BDD scenarios describing its UI behavior
live under `docs/features/ui/NewPortal/`:

`authentication.feature`, `mfa.feature`, `password_reset.feature`, `partner_onboarding_and_team.feature`,
`impersonation.feature`, `inventory_clients_devices.feature`, `solution_builder_and_quoting.feature`,
`contracts_and_agreements.feature`, `billing_and_subscriptions.feature`,
`messaging_and_notifications.feature`, `integrations_and_webhooks.feature`, `admin_console.feature`,
`security_regression.feature`. `security_findings.md` in the same folder is an exact copy of this
app's own `tests/security_findings.md` (§9) kept alongside the scenarios for convenience.

**Known drift** (feature files describe some surface that isn't in the current `src/routes` tree —
likely written against an earlier or aspirational version of `.lovable/plan.md`; confirm against
source before writing new automation, don't assume the doc is current):
- `inventory_clients_devices.feature` exercises `/networks` and `/applications` as their own routes.
  Neither exists today — only `clients.index.tsx`/`clients.$id.tsx` and `devices.tsx` do.
- `admin_console.feature` covers a PSM scorecard view, case-study publishing, and a
  marketing/legal-template + compose console. None of those have a corresponding route in
  `src/routes/admin.*` today (current admin routes are `partners`, `users`, `catalog`,
  `integrations`, `onboarding`, `activity`, `audit`, `approvals`).
- The same feature file's bootstrap-super-admin scenario (exact-email-match trigger, no domain
  match) matches the current implementation and is a good regression scenario to keep/automate as-is.

When generating or refreshing scenarios for this app (`bdd-generator` agent), prefer walking
`src/routes/*.tsx` + the relevant `*.functions.ts`/RLS migration over trusting `.lovable/plan.md` or
older feature-file text, given the drift above.

## 12. Integration with Other Vijilan Projects

- **ai-soc-platform (Praxis)**: `src/routes/api/ir/praxis.ts` is a one-way inbound webhook — Praxis
  POSTs a validated case, the portal declares an IR incident and dispatches the primary escalation
  tier. Shared-secret (`IR_PRAXIS_WEBHOOK_SECRET`) auth, fail-closed. This is the only direct
  code-level link to Praxis found in this repo.
- **devmsp-backend (Laravel "Core")**: `src/lib/devmsp/{client.server.ts, core.functions.ts}` bridge
  the portal to Core. Division of responsibility, per that file's own header comment: the portal
  (Supabase) stays authoritative for commercial/self-service state (clients, onboarding checklist,
  quotes, branding); Core owns operational reality (subscriber record, connectors, credentials, and
  therefore what actually shows up in Praxis). The join key is `clients.external_ref` /
  `partners.external_ref`, holding Core's `company_id`/`partner_id` (added in migration 0014,
  unused until this bridge was built). Gated by `isDevmspConfigured()` — dormant if Core connection
  details aren't set.
- **GoHighLevel (GHL)**: external CRM originates quotes through `src/routes/api/quotes*.ts` (the
  "Quote API", migration 0091) — bearer-secret authenticated, portal-priced server-side, never
  trusts a caller-supplied price or partner/client id.
- **cloud-connectors / partner integrations**: `integrations`/`partner_integrations` tables
  (migrations 0095–0097) record connect/consent state per client per provider; actual log ingestion
  happens in a separate pipeline this repo does not contain (see §8's integrations runbook —
  "confirm with the pipeline team" is called out explicitly as an open item there).
- **qa-use-case** (this repo): source of the BDD scenario catalog for this app's UI (§11); this app
  has no Playwright suite of its own to reciprocally reference.
