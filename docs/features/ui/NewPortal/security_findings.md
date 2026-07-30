# Vijilan Portal — Internal Security Review

**Type:** Static, first-party, defensive code review (authorized — repo owner request)
**Scope:** Authentication, authorization/RLS, webhooks, secrets handling, public endpoints,
injection surface, CSRF/CORS. Committed source only; no dynamic/penetration testing performed, no
live Supabase project queried.
**Date:** 2026-07-22

Findings are ordered by severity. "Looks safe" notes are included per area so this isn't one-sided.

---

## Findings

### 1. [HIGH] MFA (aal2) is enforced client-side only
**Where:** `src/integrations/supabase/auth-middleware.ts` (`requireSupabaseAuth`); grepped across
all `*.functions.ts` server functions and all RLS policies in `supabase/migrations/`.
**Issue:** `requireSupabaseAuth` validates the bearer JWT and extracts `claims.sub`, but never
checks the authenticator assurance level (`aal`). `MfaGate` (`src/components/auth/mfa-gate.tsx`)
enforces enrollment/challenge purely as a React rendering gate around the app shell.
**Exploit scenario:** Any client that holds a valid Supabase session token — including one that has
only completed password auth (`aal1`) and never completed a TOTP challenge — can call any server
function or hit the Supabase REST API directly with that token and it will be treated identically
to a fully MFA'd (`aal2`) session, at both the server-fn and RLS layers. The React gate can be
bypassed by any direct API call (e.g. `curl` with a captured/stolen `aal1` token, or a modified
client), since there is nothing enforcing `aal2` once you're past the browser.
**Recommendation:** Add an `aal2` check inside `requireSupabaseAuth` (reject if
`claims.aal !== 'aal2'` for accounts required to have MFA), and/or enforce it in RLS via
`auth.jwt() ->> 'aal'` so the database layer doesn't trust the API layer alone.

### 2. [MEDIUM] No rate limiting on password-reset request
**Where:** `src/lib/password.functions.ts` (`requestPasswordReset`).
**Issue:** The endpoint correctly returns a neutral `{ok:true}` regardless of whether the email
exists (no enumeration leak), but there is no rate limiting / throttling on repeated calls.
**Exploit scenario:** An attacker can flood the endpoint to spam a target's inbox with reset
emails, or use timing/volume as a secondary enumeration side-channel, or exhaust Resend send
quota/reputation.
**Recommendation:** Add per-IP and per-email rate limiting (Cloudflare rate limiting rule at the
edge is the simplest fit here, given the Worker deployment).

### 3. [MEDIUM] Password policy has no server-side complexity/breach enforcement
**Where:** signup/reset password flows (`src/lib/signup.functions.ts`,
`src/lib/password.functions.ts`, client-side strength meter in the reset/signup forms).
**Issue:** Minimum length appears to be 8 characters; the strength meter is client-side cosmetic
only, with no server-side rejection of common/breached passwords (e.g. HaveIBeenPwned range
lookup) or complexity floor.
**Exploit scenario:** Weak, easily-guessed, or previously-breached passwords are accepted for
partner-owner accounts guarding real client/tenant data.
**Recommendation:** Enforce a minimum server-side (Supabase Auth supports a configurable password
strength check / can be paired with an edge function); consider a breached-password check.

### 4. [MEDIUM] `signupAccount` sets `email_confirm: true` without verifying the email
**Where:** `src/lib/signup.functions.ts` (`signupAccount`).
**Issue:** The account is created with `email_confirm: true` at signup time rather than requiring
an actual confirmation click, even though new partner orgs land in a pending-approval state.
**Exploit scenario:** Anyone can create an account using an email address they don't own (subject
to Turnstile bot-check, which mitigates automation but not manual abuse); combined with the pending
approval gate this is lower impact than it would be for immediate access, but it does mean the
platform records "confirmed" emails that were never actually verified as owned by the signer,
which can undermine any future workflow that trusts `email_confirmed_at`.
**Recommendation:** Either send a genuine confirmation email before flipping `email_confirm`, or
rename/document the field usage so downstream code never treats it as a verified-ownership signal.

### 5. [LOW] Non-constant-time secret comparison in the escalation cron endpoint
**Where:** `src/routes/api/ir/escalate-due.ts` (scheduler-secret check uses `!==`).
**Issue:** Every other secret/signature comparison in the codebase (Twilio HMAC, DocuSign Connect,
OAuth state signer) correctly uses `timingSafeEqual`; this one compares the shared scheduler secret
with a plain `!==`.
**Exploit scenario:** In theory a timing side-channel could let an attacker incrementally guess the
secret; in practice this is a low-value, hard-to-exploit target (network jitter dominates,
endpoint likely only reachable via a Cloudflare Cron Trigger / internal caller), so treat this as a
consistency/hygiene fix rather than an urgent one.
**Recommendation:** Switch to the same `timingSafeEqual` helper used elsewhere for parity.

### 6. [LOW] Unverified name/email accepted on public quote signing
**Where:** `src/routes/api/public/quotes.$slug.sign.ts`.
**Issue:** The signer's name/email on the public accept-quote POST is taken at face value and not
cross-checked against anything (e.g. the email the quote was sent to).
**Exploit scenario:** Anyone with the (high-entropy, non-guessable) hosted quote link can "sign" as
an arbitrary name/email — since the underlying link itself is the actual access control, this is
more of an audit-trail integrity issue than an access-control bypass, but it means the recorded
signer identity on an accepted quote cannot be trusted as strongly as a verified e-signature
would be.
**Recommendation:** If this quote-acceptance flow is meant to carry legal weight, consider binding
the signer identity to a verified channel (e.g. echo back the intended-recipient email from the
quote record and flag/require confirmation on mismatch) — this is likely already superseded by the
DocuSign-based agreement flow for anything requiring an enforceable signature.

### 7. [INFORMATIONAL] Demo/dev login is a client/build-flag control with no server-side backstop
**Where:** `src/lib/dev-logins.ts`, `wrangler.toml` (`workers_dev = false` + accompanying comment),
`.github/workflows/deploy.yml` (does not set `VITE_DEMO_LOGIN`/`VITE_DEV_LOGIN_PASSWORD` today).
**Issue:** Current production configuration is correct — the flag that would enable a
no-password/no-MFA quick-login is not set in the deploy workflow, and `workers_dev` is disabled so
the app is only reachable through the Cloudflare-Access-gated custom domain. However, the control
depends entirely on (a) CI never setting `VITE_DEMO_LOGIN` in a build that reaches production, and
(b) the Cloudflare Access gate and `workers_dev = false` setting never being changed — there's no
independent server-side check that would catch a misconfiguration in either.
**Recommendation:** No change required today; worth a periodic manual check (or a CI assertion)
that `VITE_DEMO_LOGIN` is absent/false in the production build job and that `workers_dev` remains
`false`, given how much this single flag combination is trusted to gate a real bypass.

---

## Areas reviewed and found solid

- **Authorization / RLS**: all 100+ migrations reviewed. Every table has `ENABLE ROW LEVEL
  SECURITY` and `FORCE ROW LEVEL SECURITY`; no missing-RLS tables found. The only `USING (true)`
  policies found are `SELECT`-only on genuinely global reference/catalog tables (pricing, service
  catalog) — no permissive write policies found. Role/permission logic is centralized in
  `SECURITY DEFINER` helper functions under a private `app` schema rather than duplicated across
  policies.
- **Admin gating**: `admin.functions.ts`, `admin-catalog.functions.ts`,
  `admin-onboarding.functions.ts`, `admin-integrations.functions.ts` consistently call an
  `assertAdmin`/`assertStaff`/`assertCan`/`assertOwner` guard as the first line of every handler
  before touching the service-role client, including role-scoped checks for PSM/enterprise-AM
  roles, and return "not found" rather than "forbidden" to avoid existence leaks.
- **Impersonation**: SECURITY DEFINER RPCs gated to `platform_owner`/`platform_admin` only, an
  explicit `v_role is null` guard called out in-code as load-bearing, 30-minute auto-expiry, and
  every start/switch/stop audit-logged with the real staff actor. No non-admin trigger path found.
- **Webhook verification**: Twilio inbound, DocuSign Connect, and the OAuth state signer all verify
  HMAC signatures using `timingSafeEqual` and fail closed (reject) on missing config, missing
  signature, or mismatch — the one exception is Finding #5 above.
- **Secrets handling**: no live-looking credentials found anywhere in the repo (checked common key
  patterns for cloud/API keys, tokens, private-key blocks); `.env.example` contains placeholders
  only. CI sources all sensitive values via GitHub Actions `secrets.*`. The service-role
  (`supabaseAdmin`) client is never statically imported into any `.tsx`/browser-reachable file —
  every usage found is a dynamic `import()` inside a server handler.
- **Public endpoints / IDOR**: hosted quote slugs are full random UUIDs (not sequential or
  otherwise guessable); public quote/PDF/DOCX endpoints gate on quote status and pass data through
  a sanitizing projection that strips cost/margin before it reaches the response. Invite acceptance
  (`invite.$token.tsx`) requires the signed-in session's email to match the invited email.
- **Injection surface**: no `eval`/`new Function`; the only `dangerouslySetInnerHTML` usage is in
  the generic shadcn `chart.tsx` component injecting a developer-authored color config, not user
  data; all dynamic SQL (`execute format(...)`) in migrations iterates a static, hardcoded list of
  function names for grant/revoke — no user input reaches SQL construction.
- **CSRF/CORS**: no `Access-Control-Allow-Origin` header set anywhere in `src/routes/api/*` or
  `server.ts` (no wildcard CORS misconfiguration); the API surface is Bearer-token authenticated
  rather than ambient-cookie authenticated, which structurally limits classic CSRF exposure.

---

## Suggested priority order

1. Add a server-side/RLS-level `aal2` check (Finding #1) — this is the one gap that undermines the
   MFA control the product is designed around.
2. Rate-limit `forgot-password` (Finding #2).
3. Server-side password strength floor (Finding #3).
4. Fix `signupAccount` email-confirmation semantics (Finding #4).
5. Swap `!==` for `timingSafeEqual` in `escalate-due.ts` (Finding #5) — trivial, low risk either way.
6. Decide whether `quotes.$slug.sign.ts` needs stronger signer-identity binding, or confirm it's
   fully superseded by the DocuSign flow for anything requiring legal enforceability (Finding #6).
