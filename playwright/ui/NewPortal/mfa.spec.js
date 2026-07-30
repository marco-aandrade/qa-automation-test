// @ts-check
import { test, expect } from '@playwright/test';
import { LoginPage } from '../../../pages/NewPortal/LoginPage.js';
import { MfaGatePage } from '../../../pages/NewPortal/MfaGatePage.js';
import { AppShellPage } from '../../../pages/NewPortal/AppShellPage.js';
import { createPersonaTest, NEWPORTAL_PERSONAS } from '../../../fixtures/new-portal-fixtures.js';
import { generateTotp } from '../../../services/totp-service.js';

// Plain (non-persona) tests below use the default `page` fixture, which
// needs a baseURL to resolve relative goto() calls — persona tests build
// their own context via createPersonaTest and are unaffected.
test.use({ baseURL: process.env.NEWPORTAL_BASE_URL });

// Maps docs/features/ui/NewPortal/mfa.feature. Enrollment/challenge
// scenarios need NEWPORTAL_PARTNER_EMAIL/PASSWORD (a real, non-quick-login
// account — quick-login personas bypass this gate on purpose, see the
// "Exemptions" describe block below) and use services/totp-service.js to
// compute real 6-digit codes headlessly, the same way an authenticator app
// would from the secret the enrollment screen displays.

const PARTNER_EMAIL = process.env.NEWPORTAL_PARTNER_EMAIL;
const PARTNER_PASSWORD = process.env.NEWPORTAL_PARTNER_PASSWORD;
const PARTNER_TOTP_SECRET = process.env.NEWPORTAL_PARTNER_TOTP_SECRET;

test.describe('MFA — enrollment', () => {
  test('first-time user is forced into enrollment and a valid code elevates the session', async ({ page }) => {
    test.skip(!PARTNER_EMAIL || !PARTNER_PASSWORD, 'Set NEWPORTAL_PARTNER_EMAIL/PASSWORD to a not-yet-MFA-enrolled account to exercise this');
    const login = new LoginPage(page);
    const gate = new MfaGatePage(page);
    await login.goto();
    await login.login(/** @type {string} */ (PARTNER_EMAIL), /** @type {string} */ (PARTNER_PASSWORD));
    await gate.expectEnrollScreen();
    const secret = await gate.readManualSecret();
    await gate.submitEnrollCode(generateTotp(secret));
    await gate.expectGateCleared();
  });

  test('enrollment fails and remains blocked with an incorrect code', async ({ page }) => {
    test.skip(!PARTNER_EMAIL || !PARTNER_PASSWORD, 'Set NEWPORTAL_PARTNER_EMAIL/PASSWORD to a not-yet-MFA-enrolled account to exercise this');
    const login = new LoginPage(page);
    const gate = new MfaGatePage(page);
    await login.goto();
    await login.login(/** @type {string} */ (PARTNER_EMAIL), /** @type {string} */ (PARTNER_PASSWORD));
    await gate.expectEnrollScreen();
    await gate.submitEnrollCode('000000');
    await gate.expectInvalidCodeError();
    await gate.expectEnrollScreen();
  });
});

test.describe('MFA — challenge (returning verified user)', () => {
  test('a valid code elevates an aal1 session to aal2', async ({ page }) => {
    test.skip(!PARTNER_EMAIL || !PARTNER_PASSWORD || !PARTNER_TOTP_SECRET, 'Set NEWPORTAL_PARTNER_TOTP_SECRET for an already-MFA-enrolled account to exercise this');
    const login = new LoginPage(page);
    const gate = new MfaGatePage(page);
    await login.goto();
    await login.login(/** @type {string} */ (PARTNER_EMAIL), /** @type {string} */ (PARTNER_PASSWORD));
    await gate.expectChallengeScreen();
    await gate.submitChallengeCode(generateTotp(/** @type {string} */ (PARTNER_TOTP_SECRET)));
    await gate.expectGateCleared();
  });

  test('an incorrect code keeps the session at aal1', async ({ page }) => {
    test.skip(!PARTNER_EMAIL || !PARTNER_PASSWORD || !PARTNER_TOTP_SECRET, 'Set NEWPORTAL_PARTNER_TOTP_SECRET for an already-MFA-enrolled account to exercise this');
    const login = new LoginPage(page);
    const gate = new MfaGatePage(page);
    await login.goto();
    await login.login(/** @type {string} */ (PARTNER_EMAIL), /** @type {string} */ (PARTNER_PASSWORD));
    await gate.expectChallengeScreen();
    await gate.submitChallengeCode('000000');
    await gate.expectChallengeScreen();
  });

  test('repeated failed attempts apply a lockout or backoff', async () => {
    test.skip(true, 'Deliberately not run by default — hammering the challenge endpoint with 5-10 bad codes risks tripping a real account lockout on a shared test account. Opt in manually against a disposable account if verifying this.');
  });
});

test.describe('MFA — exemptions', () => {
  const mspOwnerTest = createPersonaTest(NEWPORTAL_PERSONAS.mspOwner);
  mspOwnerTest('quick-login test personas bypass the MFA gate entirely', async ({ context }) => {
    const page = await context.newPage();
    const shell = new AppShellPage(page);
    const gate = new MfaGatePage(page);
    await shell.goto();
    await gate.expectGateCleared();
  });

  test('Entra SSO sessions bypass the TOTP gate', async () => {
    test.skip(true, 'Requires a live Entra SSO-configured session — not reproducible without a registered IdP and real Microsoft credentials.');
  });
});

test.describe('MFA — server-side enforcement (security regression, known-gap)', () => {
  test('an aal1-only token is rejected by protected server functions', async () => {
    test.skip(true, 'API-level regression test per security_findings.md #1 — needs a raw aal1 bearer token replayed directly against a server fn, out of scope for browser-driven UI E2E. Track alongside the fix.');
  });

  test('an aal1-only token does not satisfy RLS policies for MFA-required data', async () => {
    test.skip(true, 'Requires querying the Supabase REST API directly with a raw aal1 token — out of scope for browser-driven UI E2E.');
  });
});
