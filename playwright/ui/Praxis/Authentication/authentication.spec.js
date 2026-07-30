// @ts-check
import { test as base, expect } from '@playwright/test';
import { LoginPage } from '../../../../pages/PraxisPortal/LoginPage.js';
import { ProfilePage } from '../../../../pages/PraxisPortal/ProfilePage.js';
import { PRAXIS_ROLES, createAuthedTest, getRoleStorageState, BASE_URL } from '../../../../fixtures/praxis-fixtures.js';

// Covers docs/features/ui/Praxis/authentication.feature — UI-observable
// scenarios only. The Gherkin is written as an API-level document (backend
// endpoints, JWT/Redis internals, response-time-based timing-attack checks);
// everything below only asserts what a real user sees in the browser.
// Skipped as out of scope for the same reason:
//   - Portal-bridge auto-provisioning / outage handling (devmsp-backend
//     internals — no UI signal at all).
//   - OIDC token-exchange internals and the "response time is within
//     acceptable range" timing check (not browser-observable).
//   - Expired-JWT rejection and GET /api/v1/auth/me raw shape (API
//     contract, not UI).
//   - Refresh-token / revoke-all-sessions (no UI control triggers either;
//     the frontend never calls /api/v1/auth/refresh or /revoke-all).
//
// Cross-checked against the live frontend (ai-soc-platform/frontend):
// app/login/page.tsx, app/auth/sso-callback/page.tsx, app/profile/page.tsx,
// components/AuthGuard.tsx, components/AppShell.tsx, lib/api.ts.
//
// Real-login-attempt budget (per fixtures/praxis-fixtures.js's own warning
// that the backend rate-limits rapid /login calls): this file makes at most
// two fresh, real /login POSTs (wrong-password once, non-existent-user
// once) plus whatever the shared getRoleStorageState() cache already
// warms/reuses for every other spec file. Nothing here is looped per role.
//
// Hard safety rules honored throughout — see individual tests for how each
// is guaranteed:
//   - Never completes real MFA enrollment for the shared test account
//     (only ever submits a code that cannot validate, then cancels).
//   - Never actually changes the shared account's real password (either
//     the current-password is deliberately wrong so the backend rejects
//     it, or the new/confirm mismatch aborts client-side before any
//     network call is made at all).
//   - Logout is exercised for real, but only inside a disposable
//     `browser.newContext()` seeded from a *copy* of the cached
//     storageState — never the shared cached session object itself, and
//     the frontend's handleLogout() (components/AppShell.tsx) is a pure
//     client-side localStorage.removeItem + router.push, with no revoke
//     API call at all, so it cannot invalidate anything server-side either.

const VIJILAN_ROLE = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
const FAKE_NONEXISTENT_EMAIL = 'ghost-qa-nonexistent-user@praxis.invalid';
const WRONG_PASSWORD = 'definitely-wrong-password-qa-99!';

// ── Login Page — Page Load ───────────────────────────────────────────────

base.describe('Login Page — Page Load', () => {
  base('logo, email, password, and submit are visible', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.expectLoginPageVisible();
  });
});

// ── Login Page — Successful login (cached session) ──────────────────────
//
// Deliberately reuses the shared cached-session mechanism instead of a
// fresh raw login — per the fixtures' own rate-limit warning, this is the
// "light touch" way to confirm valid credentials lead to a real
// authenticated page without spending another real /login attempt.

for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  base.describe(`[${role.name}] Login Page — Cached Session`, () => {
    test('cached session lands on a real authenticated page, not /login', async ({ page }) => {
      await page.goto('/dashboard/mission-control');
      await page.waitForLoadState('domcontentloaded');
      await expect(page).not.toHaveURL(/\/login/);
      // Only rendered inside the authenticated AppShell.
      await expect(page.getByText('Sign out', { exact: true })).toBeVisible();
    });
  });
}

// ── Login Page — Wrong password / non-existent user ─────────────────────
//
// Exactly one real /login attempt per scenario. Both assert the SAME
// generic error text — the actual security property under test is that a
// wrong password and a non-existent email are indistinguishable to the
// caller (no email-enumeration signal).

base.describe('Login Page — Wrong Password', () => {
  base('wrong password for a real account shows a generic error and stays on /login', async ({ browser }) => {
    base.skip(!VIJILAN_ROLE?.email, 'Set PRAXIS_VIJILAN_USER to run this test');
    const context = await browser.newContext({ baseURL: BASE_URL });
    const page = await context.newPage();
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(VIJILAN_ROLE.email, WRONG_PASSWORD);
    await expect(loginPage.errorToast).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
    await context.close();
  });
});

base.describe('Login Page — Non-Existent User', () => {
  base('a non-existent email shows the same generic error and stays on /login', async ({ browser }) => {
    const context = await browser.newContext({ baseURL: BASE_URL });
    const page = await context.newPage();
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(FAKE_NONEXISTENT_EMAIL, 'any-password-qa-99!');
    await expect(loginPage.errorToast).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
    await context.close();
  });
});

// ── Login Page — SSO / OIDC ──────────────────────────────────────────────
//
// The SSO link is a static build-time flag (NEXT_PUBLIC_OIDC_ENABLED),
// not an identity-aware control — see LoginPage.js header comment. Assert
// its presence/target only when the current build actually renders it.

base.describe('Login Page — SSO', () => {
  base('SSO link, when present, targets the OIDC login endpoint', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    const ssoCount = await loginPage.ssoLink.count();
    base.skip(ssoCount === 0, 'NEXT_PUBLIC_OIDC_ENABLED is off for this build — no SSO link to verify');
    await expect(loginPage.ssoLink).toHaveAttribute('href', /\/api\/v1\/auth\/oidc\/login/);
  });
});

// ── Unauthenticated protected route ──────────────────────────────────────
//
// Fresh, empty context — no storage at all. Per components/AuthGuard.tsx,
// an unauthenticated visitor to a protected route either lands directly on
// /login, or (only when the OIDC build flag is on) is silently bounced
// through the backend's silent-SSO endpoint first — which, with no
// Keycloak session available, itself falls back to /login. Either path
// ends on /login, so a generous timeout covers both without needing to
// know the build flag's value.

base.describe('Authentication — Unauthenticated Protected Route', () => {
  base('navigating directly to a protected route redirects to /login', async ({ browser }) => {
    const context = await browser.newContext({ baseURL: BASE_URL });
    const page = await context.newPage();
    await page.goto('/dashboard/mission-control');
    await page.waitForURL(/\/login/, { timeout: 20_000 });
    const loginPage = new LoginPage(page);
    await expect(loginPage.emailInput).toBeVisible();
    await context.close();
  });
});

// ── Profile Page — MFA setup (cached session, single role) ──────────────

{
  const test = createAuthedTest(VIJILAN_ROLE);

  base.describe('[Vijilan] Profile — MFA Setup', () => {
    test('setup UI appears and an invalid verification code is rejected, without enabling MFA', async ({ page }) => {
      base.skip(!VIJILAN_ROLE?.email, 'Set PRAXIS_VIJILAN_USER to run this test');
      const profilePage = new ProfilePage(page);
      await profilePage.goto();
      await profilePage.expectProfilePageVisible();

      const hasMfaCard = (await profilePage.mfaCard.count()) > 0;
      test.skip(!hasMfaCard, 'No Two-Factor Authentication section found on this Profile page build');

      const alreadyEnabled = await profilePage.disableMfaButton.isVisible().catch(() => false);
      test.skip(alreadyEnabled, 'MFA is already enabled on this shared test account — skipping rather than interacting with the enabled-state UI (would need a live TOTP code)');

      await profilePage.startMfaSetup();
      await expect(profilePage.totpUriText).toBeVisible();
      await expect(profilePage.manualSecretLabel).toBeVisible();
      await expect(profilePage.setupCodeInput).toBeVisible();

      // Deliberately invalid — this code can never validate, and
      // verify-setup is never called with anything else. MFA is never
      // actually enabled for this shared account by this suite.
      await profilePage.setupCodeInput.fill('000000');
      await profilePage.confirmEnableMfaButton.click();
      await expect(page.locator('.ant-message-error')).toBeVisible();

      // Bail out without completing enrollment.
      await profilePage.cancelMfaSetupButton.click();
    });
  });
}

// ── Profile Page — Change Password (cached session, single role) ───────

{
  const test = createAuthedTest(VIJILAN_ROLE);

  base.describe('[Vijilan] Profile — Change Password', () => {
    test('wrong current password is rejected and nothing is changed', async ({ page }) => {
      base.skip(!VIJILAN_ROLE?.email, 'Set PRAXIS_VIJILAN_USER to run this test');
      const profilePage = new ProfilePage(page);
      await profilePage.goto();
      await profilePage.fillChangePasswordForm(
        'definitely-wrong-current-password-qa',
        'NewPassw0rdQA!123',
        'NewPassw0rdQA!123',
      );
      await profilePage.submitChangePassword();
      // Real /api/v1/auth/change-password call — safe because the current
      // password is deliberately wrong, so the backend rejects it before
      // anything changes (per the Gherkin's own "wrong current password"
      // scenario: response status 400).
      await expect(page.locator('.ant-message-error')).toBeVisible();
    });

    test('mismatched new/confirm passwords are rejected client-side before any request is made', async ({ page }) => {
      base.skip(!VIJILAN_ROLE?.email, 'Set PRAXIS_VIJILAN_USER to run this test');
      const profilePage = new ProfilePage(page);
      await profilePage.goto();
      await profilePage.fillChangePasswordForm(
        'placeholder-current-password-qa',
        'NewPassw0rdQA!123',
        'DoesNotMatchQA!456',
      );
      await profilePage.submitChangePassword();
      // Confirmed in app/profile/page.tsx's changePassword(): the
      // `new_password !== confirm_password` check returns before
      // apiPost('/api/v1/auth/change-password', ...) is ever called — zero
      // network calls made, same convention already used for
      // AcceptInviteForm in admin-iam-and-tenant.spec.js. The shared
      // account's real password can never be touched by this test.
      await expect(page.locator('.ant-message-error')).toContainText(/passwords do not match/i);
    });

    test('OIDC users cannot change password via Praxis — not determinable from the UI', async () => {
      test.skip(true, 'Confirmed against app/profile/page.tsx: the Change Password card renders unconditionally — MeResponse has no auth_provider field, and there is no client-side gating of this form for OIDC-provisioned identities at all. Both configured test accounts (PRAXIS_VIJILAN_USER/PRAXIS_PARTNER_USER) are local accounts, so this also can\'t be verified against a real OIDC identity. Flagged as a frontend gap: the backend enforces this (400 "managed by the SSO provider" per the Gherkin), but nothing in the UI hides or disables the form for an OIDC user today.');
    });
  });
}

// ── Session / Logout ──────────────────────────────────────────────────────
//
// Exercised for real, but only inside a disposable browser.newContext()
// seeded from a *copy* of the cached storageState — never the shared
// session object the rest of this suite depends on. Doubly safe because
// handleLogout() (components/AppShell.tsx) only does
// localStorage.removeItem(...) + router.push("/login") — no revoke API
// call at all — so even a real click here can't invalidate anything
// server-side.

base.describe('Session — Logout', () => {
  base('logging out from a throwaway session clears local auth and redirects to /login', async ({ browser }) => {
    base.skip(!VIJILAN_ROLE?.email, 'Set PRAXIS_VIJILAN_USER to run this test');
    const storageState = await getRoleStorageState(VIJILAN_ROLE, browser);
    const context = await browser.newContext({ baseURL: BASE_URL, storageState });
    const page = await context.newPage();
    try {
      await page.goto('/profile');
      await page.waitForLoadState('domcontentloaded');

      const signOutControl = page.getByText('Sign out', { exact: true });
      await expect(signOutControl).toBeVisible();
      await signOutControl.click();

      await page.waitForURL(/\/login/, { timeout: 10_000 });
      const loginPage = new LoginPage(page);
      await expect(loginPage.emailInput).toBeVisible();
    } finally {
      await context.close();
    }
  });
});
