# NewPortal — Partner Onboarding: Full Requirements & Implementation Plan

**Status:** Draft for Jira breakdown
**Audience:** Frontend, backend, database engineers implementing/hardening the partner onboarding flow in `new-portal`
**Sources analyzed:**
- `docs/features/ui/NewPortal/*.feature` (BDD specs — intended behavior) and `security_findings.md` (internal security review, 2026-07-22)
- `new-portal` codebase (target implementation — Supabase + TanStack Start on Cloudflare Workers)
- `partner-portal` codebase (legacy Drupal 7 partner portal — current production system being replaced)
- `devmsp-backend` codebase (Laravel 11 backend — a second, parallel legacy system with its own partner/tenant model)

**Why three legacy sources matter:** `new-portal` is being built as the replacement for partner onboarding, but two *different* legacy systems (`partner-portal` and `devmsp-backend`) currently implement overlapping, non-identical versions of "partner onboarding." Neither legacy system is a clean source of truth — each has its own gaps and inconsistencies (documented below). This doc is written so engineers don't have to reverse-engineer three codebases to know what to build; it also flags every place where `new-portal`'s current code already diverges from the BDD spec, so those can be corrected before/during implementation rather than discovered in QA.

---

## 1. Business Rules (target behavior for new-portal)

### 1.1 Partner Signup / Application
- A prospective partner signs up with: email, password, company name, partner type (`msp | mssp | var | distributor | enterprise` — see §7.1 for a `vciso` naming gap), optional full name, and must check "accept terms" to submit.
- Signup is gated by a bot check (Cloudflare Turnstile) that **fails closed** — if the Turnstile secret isn't configured, signup must be refused, not silently allowed.
- Public signup can be globally toggled off via a server-authoritative flag (not just hidden in the UI).
- Internal Vijilan staff email domains must be rejected from self-service signup.
- On successful signup, the account exists in a **not-yet-active** state (DB enum value `prospect`) and cannot access partner functionality until approved.
- New-signup notifications: a welcome email to the applicant and a staff-notify email to Vijilan, both sent synchronously (must be awaited — see §6.5, Workers kill un-awaited work post-response).

### 1.2 Partner Approval Workflow
- Vijilan staff with the `approve_partners` capability review pending (`prospect`) partners in a dedicated queue and **Approve** or **Reject**.
- Staff without this capability must be rejected server-side (not just hidden in UI) when attempting the underlying approve/reject action directly.
- Approving a partner must, atomically as one business operation:
  1. Set status → `active`, stamp `approved_at`/`approved_by`.
  2. Unban all existing members of that partner org (see §7.2 — today this only happens on one of two code paths).
  3. Kick off the NDA/MSA agreement send (DocuSign) and notify the partner to sign.
  4. Write an audit log entry with the real staff actor.
- Rejecting a partner must set status → `rejected`, store a reason, and ban all members from signing in.
- Segment-scoped admins (e.g. channel PSM vs. enterprise account manager) may only approve/reject partners within their assigned segment.
- **There must be exactly one code path that performs approval/rejection**, so the side effects above can never be partially applied (see §7.2 for the current two-path defect).

### 1.3 Legal Acceptance (Terms / Privacy / Cookies)
- Terms, Privacy, and Cookies policies are versioned. A user must accept the *current* version of each before using the app.
- If a user previously accepted an older version and a newer one has since been published, they must be re-prompted and blocked until they accept.
- Acceptance must be a **durable, queryable, per-account record** (who accepted what version, when), not just a client-side flag — this is required so a server-side gate (middleware, RLS) can actually enforce it, and so compliance/audit can answer "did user X accept version Y" after the fact.
- Declining must end the session (not merely redirect while leaving an authenticated session alive client-side).

### 1.4 NDA & Master Service Agreement (MSA) Signing
- A partner must sign a Mutual NDA and MSA (combined into one e-signature envelope) as part of moving from approved → fully onboarded.
- This gate applies to actions with real business/legal weight (e.g., sending a quote to a client, activating billing) — it is **not** part of the initial signup wizard, it's a post-approval milestone.
- The enforcement decision must be explicit and documented: if the business wants a **hard** block on quoting/billing until signed, the implementation must not silently pass through on missing/declined/voided envelope states (see §7.6 — today's implementation is deliberately fail-open, which may be intentional-but-undocumented or may be a real gap; product needs to confirm the intended severity).
- Signature capture must record signer identity, timestamp, and (for legal defensibility) bind to a verified email channel rather than trusting client-submitted name/email at face value.

### 1.5 MFA Enrollment
- MFA (TOTP) enrollment is required as part of first login for every account, with an explicit, documented exemption list (e.g., SSO/Entra-federated sessions, internal quick-login test accounts).
- **MFA must be enforced at the server/API layer and the database layer (RLS), not only as a client-side UI gate.** A valid session token that has only completed password auth (`aal1`) must be rejected by protected server functions and by RLS policies for any account required to have MFA — see §6.4 for the exact list of endpoints/policies that need this fix.
- Legally significant actions (e.g., signing the NDA/MSA) should require `aal2` explicitly, independent of the general app-wide gate.

### 1.6 Team Invitations
- A partner owner/admin invites a teammate by email + role. An invite is a single-use, expiring, tokenized link.
- Accepting an invite requires the accepting user's signed-in email to exactly match the invited email (case-insensitive).
- An already-accepted or expired token must be rejected, and expiry must offer a genuine **self-service path to request a new invite** (owner/admin re-sends; there must be a UI action for this, not just an error message telling the user to "ask someone").
- Roles assignable via invite must match the org's actual role set exactly (owner/admin/technician/billing/viewer/sales/marketing) — an invited user must never be silently assigned a different/hardcoded role than what was specified at invite time.

### 1.7 Onboarding Wizard & Task Tracking
- A newly approved partner sees a first-login onboarding wizard/checklist covering: agreement signing, client setup, coverage/quote setup, team invites (contents vary by partner type).
- Wizard completion state should be tied to the **account** (server-side), not just the browser — a user switching devices should see accurate progress, not the wizard resetting.
- Progress should be computed from real underlying state (has the org signed the MSA? added a client? invited a teammate?) rather than an independently-maintained "done" flag that can drift from reality — this part of the current design is sound and should be preserved.
- This partner-onboarding wizard is conceptually distinct from the *client* onboarding checklist (an MSP's own process for onboarding **their** end customer) — the two must not be conflated in naming or data model (see §7.3).

### 1.8 Audit Logging
- Every admin action on a partner (approve, reject, status/field edits) must write to a durable audit log with real actor identity, regardless of which UI surface triggered it.
- Partner-initiated actions relevant to compliance (agreement signing, invite accept) should also be audit-logged.
- Audit logs must never contain credentials or password-derived material (see §7.7 — a legacy system currently logs a password hash on failed login; do not replicate this pattern).

---

## 2. Cross-Codebase Gap Analysis

| Capability | Legacy `partner-portal` (Drupal) | Legacy `devmsp-backend` (Laravel) | `new-portal` current state | Decision needed for new-portal |
|---|---|---|---|---|
| Self-service signup | Yes — company/name/email only, no password (one-time-login link) | Yes — `/v1/portal/signup`, creates partner + user | Yes — full field set incl. password, Turnstile | ✅ new-portal's version is the most complete; keep |
| Approval workflow | **Two divergent code paths** producing different stage values (`approved` vs `trial`), only one syncs to Zendesk/QBO | **Does not exist** — signup self-activates (`partner_status=1`), no approve/reject endpoint at all | **Two code paths** (`setPartnerApproval` dedicated flow vs. generic `updatePartner` status edit) — same class of bug as legacy Drupal | 🔴 Must consolidate to one path (§7.2) before this can be called "done" |
| Approval endpoint auth | **Unauthenticated** token-link approval exists (`vijilan/partner/moderate/%`, JWE token only) | N/A (no approval exists) | Capability-gated (`approve_partners`), segment-scoped — correct pattern | ✅ new-portal's model is right; don't regress to email-link-only approval |
| Legal/Terms acceptance | **Does not exist** (only MSA e-sign, no generic ToS/Privacy gate) | Schema field exists (`tenants.terms_conditions`) but **never set by any code path** — dead schema | Versioned content exists, but acceptance is **localStorage-only**, no server enforcement | 🔴 No legacy system solves this; new-portal must build real server-side acceptance tracking from scratch (§7.5) |
| NDA / MSA signing | Click-wrap MSA e-sign (IP + printed name), PDF generation is broken/commented out | Hardcoded `contract_terms_conditions = 1` at write time — not a real signature capture at all | DocuSign-based, envelope-driven, but enforcement is fail-open | 🟡 new-portal's mechanism is the most legitimate of the three; confirm intended severity (hard vs. soft gate) with product |
| Team invites | **No token-invite mechanism** — admin-direct creation with one-time-login link | Mixed: JWT-based invite link *and* a separate random-hex `login_token` scheme coexist inconsistently; role hardcoded to `enterprise_admin` regardless of intent | Tokenized, expiring, email-match-enforced invite — correct pattern, but **no resend-on-expiry UI** | 🟡 Keep new-portal's token design; add the missing "request new invite" action (§7.4) |
| Onboarding checklist | Three uncoordinated state trackers (`partner_stage`, `contract_stage`, `pp_todolist`), no unified view | Not implemented | Wizard steps hardcoded, computed live from real state (sound design) — but file naming collides with the *unrelated* client-onboarding checklist | 🟡 Fix naming/documentation, not the underlying mechanism |
| MFA enrollment | Optional for partners, **mandatory only for internal staff**; enforcement is genuinely server-side (`hook_init`) | Enforcement middleware exists but is **dead code** (early `return` before the check) — MFA is effectively unenforced despite the UI flow working | Enrollment flow works client-side; **server functions and RLS never check `aal`** | 🔴 All three systems have an MFA enforcement gap in one place or another — new-portal must be the one that actually closes it (§6.4) |
| Audit logging | `watchdog()` only for approvals; a separate structured history table exists but isn't used for approve/deny | `spatie/activitylog` used for legacy tenant/user actions, but **not called at all** for any Portal-side (partner) action | `audit_logs` table + RPC, called consistently from the approval path — correct pattern | ✅ Keep and extend to any newly-consolidated approval path |
| Rate limiting (signup/login/reset) | Not evaluated in this pass | Only applied to a few unrelated routes; auth-sensitive endpoints unprotected | **Not implemented anywhere** — Turnstile is the only anti-abuse control on signup | 🔴 Needs to be added (Cloudflare rate limiting rule is the natural fit given the Workers deployment) |

---

## 3. Implementation Requirements by Layer

### 3.1 Frontend (`new-portal`, React / TanStack Start)
- [ ] Signup form (`src/routes/signup.tsx`): keep current field set; add server-driven error surfacing for the Turnstile-fail-closed case (currently just refuses — confirm the UI shows an actionable message, not a generic failure).
- [ ] Approval queue UI: consolidate to a single admin surface. Recommend the dedicated `/admin/approvals` page becomes the **only** place status can transition to/from `active`/`rejected`; the generic `/admin/partners/$id` detail page should either remove the raw status `<Select>` or route through the same server function as the approvals queue (see §3.2).
- [ ] Legal acceptance interstitial (`src/components/portal/legal-acceptance.tsx`): replace localStorage-only tracking with a call to a new server function backed by a real acceptance table (§3.3); decline flow must call `supabase.auth.signOut()`.
- [ ] Team invite UI (`invite.$token.tsx`): add a "Request a new invite" action for the expired-token state, calling a (new or existing) owner/admin re-invite server function — not just static copy.
- [ ] `MfaGate` (`src/components/auth/mfa-gate.tsx`): no behavior change required client-side; this is already the correct UX. The gap is entirely server-side (§3.2/§3.4).
- [ ] Rename/clarify `onboarding-tasks.ts` and its associated hook/components so "partner onboarding wizard" and "client onboarding checklist" are unambiguously distinct in file names, route names, and any shared UI copy.
- [ ] `vciso` partner type: confirm how this UI-offered option is persisted given the DB enum currently only has 5 values without `vciso` (§7.1) — fix the enum or the UI, not both drifting independently.

### 3.2 Backend / Server Functions
- [ ] **Consolidate partner approval** into a single server function. `updatePartner` (`src/lib/admin.functions.ts`) must not be able to silently change `status` to `active`/`rejected` without triggering the same side effects (ban/unban, agreement send, audit log) as `setPartnerApproval` — either remove status-editing from `updatePartner` or have it delegate to `setPartnerApproval` internally.
- [ ] **Enforce `aal2` in `requireSupabaseAuth`** (`src/integrations/supabase/auth-middleware.ts`): reject requests where `claims.aal !== 'aal2'` for accounts required to have MFA (non-SSO-exempt sessions). This must cover, at minimum: all functions in `admin.functions.ts`, `admin-onboarding.functions.ts`, `team.functions.ts`, and `agreements.functions.ts` (full list in §6.4 of the security findings / new-portal research; do not treat this as optional/cosmetic).
- [ ] **Terms acceptance server function**: new endpoint to record `(user_id, document, version, accepted_at, ip_address)` and a corresponding read/check function used by the legal-acceptance gate. Must run on every protected route entry, not just be callable from the client.
- [ ] **Invite resend**: expose an owner/admin-only server function to re-issue an invite for an email with an expired/revoked token (can reuse `inviteTeammate` if it already tolerates re-inviting an email with a prior expired token — confirm the "duplicate active invite" check doesn't block this).
- [ ] Rate limiting: add throttling (Cloudflare Rate Limiting rule, given the Workers deployment) to signup, login, password-reset, and invite-accept endpoints.
- [ ] Password policy: enforce server-side minimum complexity / breached-password rejection at signup and reset (currently client-side cosmetic only).
- [ ] `signupAccount`: stop setting `email_confirm: true` without a real verification step, or explicitly document that `email_confirmed_at` must never be trusted as a verified-ownership signal downstream.
- [ ] NDA/MSA enforcement (`app.partner_agreements_signed`): confirm with product whether fail-open behavior on `none`/`declined`/`voided` states is intentional; if not, change to fail-closed for the specific actions (quote send, subscription activation) that are meant to require a signed agreement.

### 3.3 Database (Supabase / Postgres)
- [ ] **Terms/legal acceptance table** (new): `legal_acceptances(user_id, document_key, version, accepted_at, ip_address)` — server-writable only, RLS restricts read to the owning user + staff.
- [ ] **`legal_pages` content table** (new, replaces hardcoded `src/lib/legal-pages.ts`): version, effective date, body/reference per document — the code comment already anticipates this table; build it.
- [ ] `partners.partner_type` enum: add `vciso` if the UI is meant to support it (currently `msp | mssp | var | distributor | enterprise` only).
- [ ] Ensure the `aal2` check is enforced not just in the API middleware but also in shared SQL helper functions (`app.current_partner_role()`, `app.is_vijilan_staff()`, `staff_has_capability`, etc.) so RLS is not bypassable via direct PostgREST calls that skip the TanStack server-fn layer entirely.
- [ ] Audit log: extend `log_audit_event` calls to cover the consolidated approval path only once (avoid double-logging if `updatePartner` starts delegating to `setPartnerApproval`).
- [ ] Reconcile the `prospect` vs. "pending" terminology between DB enum and product/BDG language — pick one term and use it consistently in UI copy, code, and docs.

### 3.4 Security Requirements (must-fix, not optional hardening)
1. Server-side + RLS-level `aal2` enforcement for MFA-required accounts (highest priority — closes a gap present in *all three* systems reviewed).
2. Rate limiting on signup, password-reset, login, and invite-accept.
3. Server-side password strength/breach floor.
4. Fix `signupAccount` email-confirmation semantics.
5. Single, audited approval code path (no bypass via the generic partner-edit UI).
6. Durable, server-checkable terms/legal acceptance (replaces client-only localStorage).
7. Explicit decision + fix on NDA/MSA fail-open behavior.
8. Do not log password hashes or other password-derived material to any audit trail (an anti-pattern observed in `devmsp-backend`; do not reintroduce it in new-portal).

### 3.5 Integrations touched by onboarding
- **Resend** — welcome email, staff-notify email, invite email, agreement-signing notification. All sends on the signup path must be awaited (Workers terminate background work post-response).
- **Cloudflare Turnstile** — bot check on signup; must fail closed if misconfigured.
- **DocuSign** — combined NDA+MSA envelope, sent on approval; webhook (`src/routes/api/docusign/connect.ts`) is HMAC-verified and fails closed — keep this pattern for any new webhook consumers.
- **Cloudflare Workers config** (`wrangler.toml`) — `PUBLIC_SIGNUP_ENABLED` feature flag; `workers_dev` must remain `false` in production.

---

## 4. Open Questions for Product / Stakeholders
1. Is the NDA/MSA fail-open behavior (§1.4, §7.6) intentional (avoid permanently locking out partners on a DocuSign hiccup) or an oversight? If intentional, what's the actual compliance requirement — e.g., a background alert to staff when a partner is unblocked without a signed agreement?
2. Should `vciso` be a first-class `partner_type`, or is it meant to map to an existing value (e.g., `enterprise`)?
3. Confirm the intended terminology: "pending" (product/BDD language) vs. `prospect` (DB enum) — should the enum be renamed, or should UI copy/docs adopt `prospect`?
4. Does legal/compliance need IP address + user-agent captured at terms acceptance, or is timestamp + version sufficient?
5. Should MFA be mandatory for all partner roles at launch, or only for `owner`/`admin` (mirroring the legacy systems' looser stance on this)?

---

## 5. Acceptance Criteria (Definition of Done)
- [ ] A prospective partner can sign up, lands in `prospect` status, and cannot access partner functionality until approved.
- [ ] Exactly one approval code path exists; using it always bans/unbans members, sends the agreement, and writes an audit log entry — there is no way to change partner status without these side effects firing.
- [ ] A non-`approve_partners` staff user is rejected (403/forbidden) by the server when calling the approval function directly (not just hidden in the UI).
- [ ] A user cannot use the app past the legal-acceptance gate without a durable, server-recorded acceptance of the current Terms/Privacy/Cookies versions; re-prompting works when versions change.
- [ ] Any protected server function or RLS policy behind MFA-required functionality rejects an `aal1`-only session token, verified by a direct API call (not just through the SPA).
- [ ] An expired team invite offers a working "request new invite" action that results in a new valid token being sent.
- [ ] Rate limiting is verified in place on signup, login, password-reset, and invite-accept (e.g., via a scripted burst test).
- [ ] Audit log contains an entry with correct actor identity for every approve/reject action performed through either UI surface (because there should now only be one).

---

## Appendix A: File Reference Index

### `new-portal`
- Signup: `src/routes/signup.tsx`, `src/lib/signup.functions.ts`
- Partner/approval data model: `supabase/migrations/20260614193636_0002_core_tables.sql`, `.../0015_*`, `.../0016_*`, `.../0020_partner_admin_fields.sql`
- Approval logic: `src/lib/admin.functions.ts` (`setPartnerApproval`, `updatePartner`, `listPendingPartners`), `src/routes/admin.approvals.tsx`, `src/routes/admin.partners.$id.tsx`
- Onboarding wizard: `src/lib/onboarding.ts`, `src/components/portal/onboarding-wizard.tsx`, `src/components/portal/pending-banner.tsx`
- Client onboarding checklist (distinct feature): `src/lib/onboarding-tasks.ts`, `supabase/migrations/20260714160000_0060_client_onboarding_checklist.sql`
- Team invites: `src/lib/team.functions.ts`, `src/routes/invite.$token.tsx`, `supabase/migrations/20260708105455_0021_partner_invitations.sql`
- Legal acceptance: `src/lib/legal-pages.ts`, `src/components/portal/legal-acceptance.tsx`
- MFA: `src/components/auth/mfa-gate.tsx`, `src/integrations/supabase/auth-middleware.ts`
- NDA/Agreements: `supabase/migrations/20260721170100_0101_docusign_agreements.sql`, `.../0102_agreements_failopen.sql`, `src/lib/agreements.functions.ts`, `src/components/portal/agreements-banner.tsx`, `src/routes/api/docusign/connect.ts`
- Audit log: `supabase/migrations/20260708111200_0025_audit_log_compat.sql`
- Edge config: `wrangler.toml`

### `partner-portal` (legacy Drupal)
- Signup: `sites/all/modules/custom/pp_sign_up/`
- Partner creation/approval: `sites/all/modules/custom/partner/` (`partner.module`, `inc/partner_moderate.inc`, `inc/partner_moderate_form.inc`, `partner_functions.inc`)
- MSA e-signature: `pp_sign_up_msa_signature_ajax_multistep_form.inc`, table `pp_msa_signature`
- User creation: `inc_partner/partner_user_create.inc`
- Onboarding checklist: `pp_todolist.install`, `pp_todolist_functions.inc`
- Trial restrictions: `pp_trial_restrictions.module`
- MFA: `pp_mfa.module`, `pp_mfa_functions.inc`

### `devmsp-backend` (Laravel)
- Partner/tenant models: `app/Models/Partner.php`, `app/Models/Tenant.php`, `app/Models/User.php`, `app/Models/UserStatus.php`
- Signup: `app/Http/Controllers/v1/PortalSignupController.php`
- Team management: `app/Http/Controllers/v1/UserTenantController.php`, `app/Repositories/UserRepository.php`, `app/Repositories/TenantRepository.php`
- MFA (currently non-enforcing — see §7): `app/Http/Middleware/TwoFactor.php`
- Tenancy bridge: `app/Http/Middleware/InitializePortalTenancy.php`
- Routes: `routes/api/v1/quotes.php`, `onboarding.php`, `users.php`, `admin.php`

---

## Appendix B: Detailed Findings Referenced by Section Numbers Above (§7.x)
> Kept here as supporting evidence for the "Decision needed" column in §2 and the requirements in §3 — not itself a requirement, but the reasoning trail a developer can check against the code.

- **§7.1** — `vciso` is offered in the `new-portal` signup UI's `partnerType` field but the underlying `partner_type` Postgres enum only defines `msp | mssp | var | distributor | enterprise` (no `vciso`). Needs a fix in either the UI options list or the enum migration.
- **§7.2** — `new-portal` has two ways to change a partner's status: `setPartnerApproval` (full side effects: ban/unban, DocuSign send, audit log) and `updatePartner` (used by the generic partner-detail page; only sets status + `approved_at`/`approved_by`, no ban/unban, no agreement send). This exact class of bug — two divergent approval paths — also exists independently in legacy `partner-portal` (Drupal), where it additionally produces different `partner_stage` values (`approved` vs `trial`) depending on which path was used.
- **§7.3** — `src/lib/onboarding-tasks.ts` implements the **client** (MSP's own customer) onboarding checklist, not the partner-approval wizard. The partner wizard's actual step list lives in `src/lib/onboarding.ts`. The BDD spec (`partner_onboarding_and_team.feature`) incorrectly implies `onboarding-tasks.ts` drives the partner wizard — correct the spec or rename the files so this doesn't cause confusion during implementation/QA.
- **§7.4** — Team invite acceptance (`invite.$token.tsx`) shows a static "ask your owner/admin" message on an expired token with no actual resend action wired up, despite the BDD spec asserting "the user is offered a way to request a new invite."
- **§7.5** — Legal acceptance in `new-portal` is recorded in two places, neither durable/server-checkable: a one-time `user_metadata.terms_accepted` snapshot at signup (never updated on re-acceptance) and a `localStorage` key checked purely client-side. No legacy system (`partner-portal`, `devmsp-backend`) has a working generic ToS/Privacy acceptance mechanism either — this must be built new, it can't be ported from an existing system.
- **§7.6** — `app.partner_agreements_signed()` in `new-portal` was intentionally redefined to fail-open (states `none`/`declined`/`voided` all pass) to avoid permanently locking out partners whose envelope was never generated or was declined — flagged in §4 (Open Questions) since this changes the actual strength of the NDA/MSA gate from "hard requirement" to "best-effort".
- **§7.7** — `devmsp-backend`'s `AuthController::login` logs a `password_hash()` of the submitted password into the activity/audit log on failed login. Not plaintext, but still password-derived material in an audit trail — do not replicate this pattern in `new-portal`'s `audit_logs`.
- **§7.8** — Separately from onboarding: `partner-portal`'s `test-soap.php` at the repo root appears to contain a hardcoded plaintext credential in a SOAP request to an external ConnectWise endpoint. Flagged for immediate remediation (remove file / rotate credential) — out of scope for the onboarding Jira ticket itself but should be tracked as its own security ticket.
