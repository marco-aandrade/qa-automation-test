// @ts-check
import { test, expect } from '@playwright/test';
import { IntegrationsPage } from '../../../pages/NewPortal/IntegrationsPage.js';
import { ClientDetailPage } from '../../../pages/NewPortal/ClientDetailPage.js';
import { createPersonaTest, NEWPORTAL_PERSONAS, BASE_URL } from '../../../fixtures/new-portal-fixtures.js';

// Maps docs/features/ui/NewPortal/integrations_and_webhooks.feature. OAuth
// providers (Microsoft 365 / Entra ID) are configured per-client, on the
// client detail page's Integrations tab — not on the partner-level
// /integrations screen (see ClientDetailPage.js `integrations` tab and
// IntegrationsPage.js's header comment).

test.use({ baseURL: BASE_URL });

const mspOwnerTest = createPersonaTest(NEWPORTAL_PERSONAS.mspOwner);
const TEST_CLIENT_NAME = process.env.NEWPORTAL_TEST_CLIENT_NAME;

test.describe('Microsoft Outlook / Entra OAuth', () => {
  mspOwnerTest('a client\'s Integrations tab offers Connect for Microsoft 365 / Entra ID', async ({ context }) => {
    test.skip(!TEST_CLIENT_NAME, 'Set NEWPORTAL_TEST_CLIENT_NAME to an existing client id/name');
    const page = await context.newPage();
    const clientDetail = new ClientDetailPage(page);
    await page.goto(`/clients`); // resolve id via search since we only have a name
    await page.getByText(/** @type {string} */ (TEST_CLIENT_NAME)).first().click();
    await page.waitForURL(/\/clients\/[^/]+/);
    await clientDetail.openTab('integrations');
    await expect(page.getByRole('button', { name: /Connect|Try again/ }).first()).toBeVisible({ timeout: 10_000 });
  });

  test('OAuth callback rejects a tampered/invalid state parameter', async ({ request }) => {
    // verifyState() is HMAC-based with no DB lookup — a garbage state value
    // fails signature verification regardless of the server's real secret,
    // so this is reliably testable without knowing it.
    const response = await request.get('/api/integrations/callback?state=not-a-real-signed-state');
    expect(response.ok()).toBeTruthy(); // the route always renders a 200 result page...
    const body = await response.text();
    expect(body).toMatch(/invalid or expired/i); // ...but the body reports the rejection
  });
});

test.describe('Microsoft Entra directory sync', () => {
  test('scheduled Entra sync reconciles partner user/group state', async () => {
    test.skip(true, 'Runs as a scheduled backend job against a real Entra tenant — not reproducible in browser-driven UI E2E without live Entra credentials.');
  });

  test('SSO login via Entra establishes a session MfaGate recognizes as SSO', async () => {
    test.skip(true, 'Requires a live Entra SSO-configured session — not reproducible without a registered IdP and real Microsoft credentials. See mfa.spec.js "MFA — exemptions" for the same gap.');
  });
});

test.describe('Incident response (IR) escalation', () => {
  test('an ack link with an unrecognized token shows an invalid-link message and changes no state', async ({ request }) => {
    const response = await request.get(`/api/ir/ack/${'x'.repeat(32)}`);
    expect(response.ok()).toBeTruthy();
    const body = await response.text();
    expect(body).toMatch(/invalid link/i);
  });

  test('escalate-due rejects an incorrect scheduler secret', async ({ request }) => {
    // Any wrong value we send will mismatch the real IR_SCHEDULER_SECRET
    // regardless of what it actually is — reliably testable without knowing it.
    const response = await request.post('/api/ir/escalate-due', {
      headers: { 'x-vijilan-signature': 'definitely-not-the-real-secret' },
    });
    expect(response.status()).toBe(401);
  });

  test('escalate-due escalates overdue incidents with the correct scheduler secret', async () => {
    test.skip(true, 'Requires the real IR_SCHEDULER_SECRET plus seeded overdue ir_incidents fixture rows — not available to this test suite by design.');
  });
});

test.describe('Praxis (AI/SOC engine) IR endpoint', () => {
  test('a Praxis-generated report is attached to its IR case', async () => {
    test.skip(true, 'Requires valid Praxis-side authentication and a real IR case to attach to — data/integration-level, out of scope for UI E2E.');
  });
});

test.describe('Connector security scans', () => {
  test('an ingested connector scan surfaces findings scoped to the owning partner', async () => {
    test.skip(true, 'Requires a real connector scan ingestion (e.g. Wiz) plus fixture data on /guard or /threat-assess — data-dependent, not wired to a generic env var yet.');
  });
});
