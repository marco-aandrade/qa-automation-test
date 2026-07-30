# New Portal — Playwright E2E suite

Page objects: `pages/NewPortal/**`. Specs: `playwright/ui/NewPortal/**.spec.js`.
Auth fixtures: `fixtures/new-portal-fixtures.js`. TOTP helper: `services/totp-service.js`.

Scaffolded against the `new-portal` source (`../new-portal`, a TanStack Start +
Supabase app) and the Gherkin scenarios in `docs/features/ui/NewPortal/`, with
**no live portal access yet** — every page object and locator is grounded in
the actual route/component source, not guessed, but nothing here has been run
against a real running instance. Treat this as a first pass to refine once
production/staging access is available (see task from the user: "Later on,
I'll provide access to the production portal, so you can refine the scripts
and page objects").

## Running

1. Copy the `NEWPORTAL_*` block from `.env.dist` into `.env` and fill in what
   you have.
2. `npx playwright test playwright/ui/NewPortal`

Most specs need `NEWPORTAL_BASE_URL` at minimum. Persona-authenticated specs
additionally need `NEWPORTAL_QUICK_LOGIN_ENABLED=true` (only true for a build
with `VITE_DEV_LOGIN` / `VITE_DEMO_LOGIN` set — a plain production build never
exposes the one-click persona login and there is no other headless path past
the MFA gate for a seeded account). Everything else in `.env.dist`'s New
Portal section is optional, data-dependent fixture config — specs that need
it call `test.skip()` with a specific reason when it's unset, rather than
failing.

## Why so many tests are `test.skip()`

Three different reasons, and the skip reason string always says which:

- **Needs fixture data that doesn't exist yet** (a specific client/quote/
  partner name or id). Fill in the matching `.env` var to unskip.
- **Needs a real third-party credential/token** (Turnstile, DocuSign, Entra
  SSO, Twilio's real auth token, a live TOTP secret) that can't be obtained
  headlessly. These stay skipped by design.
- **Mutates shared data** (approving/rejecting a real partner, starting a
  real DocuSign envelope). Gated behind `NEWPORTAL_ALLOW_MUTATING_TESTS=true`
  so a routine run against shared seed data can't accidentally corrupt it.

A handful of scenarios from the Gherkin docs don't correspond to anything in
the current `new-portal` source (Networks/Applications inventory, PSM
scorecard, a dedicated case-study/compose admin screen) — those are recorded
as `test.skip()` with a note rather than guessed at, so they're easy to find
and un-skip once the feature actually ships.

## Refining once you have real access

1. Run the suite headed (`--headed --debug`) against a real environment and
   fix up any locator that doesn't match — the app has zero `data-testid`
   hooks anywhere, so locators lean on visible text/roles/ids, which is the
   most likely thing to drift.
2. Fill in the optional `NEWPORTAL_TEST_*` env vars with real fixture data to
   unskip the data-dependent scenarios.
3. Decide, per mutating scenario, whether it's safe to run against your
   environment before setting `NEWPORTAL_ALLOW_MUTATING_TESTS=true`.
