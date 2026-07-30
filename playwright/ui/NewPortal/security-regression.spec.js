// @ts-check
import fs from 'fs';
import path from 'path';
import { test, expect } from '@playwright/test';
import { ClientDetailPage } from '../../../pages/NewPortal/ClientDetailPage.js';
import { LoginPage } from '../../../pages/NewPortal/LoginPage.js';
import { createPersonaTest, NEWPORTAL_PERSONAS, QUICK_LOGIN_ENABLED, BASE_URL } from '../../../fixtures/new-portal-fixtures.js';

// Maps docs/features/ui/NewPortal/security_regression.feature — the
// cross-cutting regression list distilled from security_findings.md.
// Per-feature RLS/cross-tenant checks live alongside their own feature spec
// (clients: inventory-clients-devices.spec.js, quotes/contracts:
// solution-builder-and-quoting.spec.js / contracts-and-agreements.spec.js);
// this file covers only the scenarios that don't belong to one specific
// feature area.

test.use({ baseURL: BASE_URL });

const msspOwnerTest = createPersonaTest(NEWPORTAL_PERSONAS.msspOwner);

test.describe('Multi-tenant data isolation (RLS) — cross-references', () => {
  msspOwnerTest("a user from one partner cannot read another partner's client record (RLS-scoped, not a leaky 403)", async ({ context }) => {
    test.skip(!process.env.NEWPORTAL_TEST_CLIENT_ID_OUT_OF_SCOPE, 'Set NEWPORTAL_TEST_CLIENT_ID_OUT_OF_SCOPE — see inventory-clients-devices.spec.js for the canonical version of this check');
    const page = await context.newPage();
    const detail = new ClientDetailPage(page);
    await detail.goto(/** @type {string} */ (process.env.NEWPORTAL_TEST_CLIENT_ID_OUT_OF_SCOPE));
    await detail.expectDeniedOrNotFound();
    // Specifically: zero rows / not-found, not a 403 whose body echoes the
    // other partner's data — this test only asserts the UI never renders
    // that record's content, which is the observable half of the guarantee.
  });

  test('quotes / contracts / devices / invoices / signed_documents cross-tenant isolation', async () => {
    test.skip(true, 'Covered per-feature: solution-builder-and-quoting.spec.js (quotes), contracts-and-agreements.spec.js (contracts/signed_documents), inventory-clients-devices.spec.js (clients/devices). Invoices has no confirmed per-record deep link yet (see billing-and-subscriptions.spec.js).');
  });

  test('a user cannot write to another partner\'s records (FORCE ROW LEVEL SECURITY)', async () => {
    test.skip(true, 'Needs a specific cross-partner record id to attempt a write against — wire up once fixture data is designated; the read-side of this guarantee is covered above.');
  });
});

test.describe('Service-role key never reaches the browser', () => {
  test('the service-role key / supabaseAdmin module is absent from every browser-shipped chunk', async ({ page, request }) => {
    const response = await page.goto('/login');
    const html = (await response?.text()) ?? (await page.content());
    const scriptSrcs = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]);
    expect(scriptSrcs.length).toBeGreaterThan(0);

    for (const src of scriptSrcs) {
      const url = src.startsWith('http') ? src : new URL(src, BASE_URL).toString();
      const bundleResponse = await request.get(url);
      if (!bundleResponse.ok()) continue; // some srcs may be third-party/font/analytics, not our bundle
      const body = await bundleResponse.text();
      expect(body, `service-role marker found in ${src}`).not.toMatch(/service_role/i);
      expect(body, `supabaseAdmin marker found in ${src}`).not.toMatch(/supabaseAdmin/);
    }
  });
});

test.describe('MFA assurance level (cross-reference)', () => {
  test('server-side aal2 enforcement gap', async () => {
    test.skip(true, 'See mfa.spec.js "MFA — server-side enforcement (security regression, known-gap)" for the specific (currently out-of-scope-for-UI-E2E) test cases.');
  });
});

test.describe('Rate limiting on sensitive unauthenticated endpoints', () => {
  test('forgot-password / login / signup / quote-sign endpoints throttle excess requests', async () => {
    test.skip(true, 'Known gap per security_findings.md — deliberately not exercised by flooding a shared environment with requests; see password-reset.spec.js for the same rationale on the forgot-password case specifically.');
  });
});

test.describe('Secret comparison must be constant-time', () => {
  test('escalate-due scheduler secret comparison uses timingSafeEqual', async () => {
    test.skip(true, 'Timing-safety is a code-level property (security_findings.md #5), not something a functional E2E request can measure reliably — see integrations-and-webhooks.spec.js for the functional "wrong secret is rejected" check, which passes today even with the "!==" comparison.');
  });
});

test.describe('Demo/dev login must never be reachable in production', () => {
  test('the quick-login persona panel is absent unless this build explicitly enables it', async ({ page }) => {
    test.skip(QUICK_LOGIN_ENABLED, 'NEWPORTAL_QUICK_LOGIN_ENABLED=true means this run is deliberately targeting a demo/dev build — this check only makes sense against a production-like build.');
    const login = new LoginPage(page);
    await login.goto();
    await expect(login.quickLoginPanel).not.toBeVisible();
    for (const persona of Object.values(NEWPORTAL_PERSONAS)) {
      await expect(page.locator(`button[title="${persona.email}"]`)).toHaveCount(0);
    }
  });

  test('wrangler.toml has workers_dev disabled', async () => {
    const wranglerPath = path.join(process.cwd(), '..', 'new-portal', 'wrangler.toml');
    test.skip(!fs.existsSync(wranglerPath), `new-portal source not found at ${wranglerPath} in this checkout — this is a static-config check, not a live app check`);
    const contents = fs.readFileSync(wranglerPath, 'utf-8');
    expect(contents).toMatch(/workers_dev\s*=\s*false/);
  });
});

test.describe('Injection, dynamic SQL, and CORS (static source review)', () => {
  test('no unsanitized dangerouslySetInnerHTML with user-controlled data', async () => {
    test.skip(true, 'Whether a given dangerouslySetInnerHTML usage renders developer-authored content vs. raw user input requires reading each call site in context — a manual code-review judgment call, not something a grep or E2E test can safely assert either way.');
  });

  test('no dynamic SQL in migrations built from user input', async () => {
    test.skip(true, 'Same rationale as above — "operates over a static, hardcoded list of identifiers" requires reading each execute format(...) call site, not a pattern grep.');
  });

  test('no wildcard CORS on authenticated API routes', async () => {
    const apiDir = path.join(process.cwd(), '..', 'new-portal', 'src', 'routes', 'api');
    test.skip(!fs.existsSync(apiDir), `new-portal source not found at ${apiDir} in this checkout — this is a static-source check, not a live app check`);
    const offenders = [];
    const walk = (dir) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.isFile() && /\.(ts|tsx|js)$/.test(entry.name)) {
          const contents = fs.readFileSync(full, 'utf-8');
          if (/Access-Control-Allow-Origin['"]?\s*[:,]\s*['"]\*['"]/.test(contents)) offenders.push(full);
        }
      }
    };
    walk(apiDir);
    expect(offenders, `wildcard CORS found in: ${offenders.join(', ')}`).toEqual([]);
  });
});
