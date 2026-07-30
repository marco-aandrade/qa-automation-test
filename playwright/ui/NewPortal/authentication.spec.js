// @ts-check
import { test, expect } from '@playwright/test';
import { LoginPage } from '../../../pages/NewPortal/LoginPage.js';
import { SignupPage } from '../../../pages/NewPortal/SignupPage.js';
import { AppShellPage } from '../../../pages/NewPortal/AppShellPage.js';
import { createPersonaTest, NEWPORTAL_PERSONAS } from '../../../fixtures/new-portal-fixtures.js';

// Plain (non-persona) tests below use the default `page`/`request` fixtures,
// which need a baseURL to resolve relative goto()/request calls — persona
// tests build their own context via createPersonaTest and are unaffected.
test.use({ baseURL: process.env.NEWPORTAL_BASE_URL });

// Maps docs/features/ui/NewPortal/authentication.feature. Turnstile-gated
// signup submission and OAuth/SSO completion aren't reachable headlessly
// without real third-party tokens — those scenarios are test.fixme() with a
// reason rather than silently omitted.

test.describe('Authentication — signup', () => {
  test('signup form reflects this build\'s VITE_PUBLIC_SIGNUP setting', async ({ page }) => {
    const signup = new SignupPage(page);
    await signup.goto();
    const closed = await signup.registrationClosedHeading.isVisible().catch(() => false);
    if (closed) {
      await signup.expectClosed();
      await signup.goToSignInLink.click();
      await expect(page).toHaveURL(/\/login$/);
    } else {
      await signup.expectFormVisible();
    }
  });

  test('password strength meter reacts to input', async ({ page }) => {
    const signup = new SignupPage(page);
    await signup.goto();
    test.skip(await signup.registrationClosedHeading.isVisible().catch(() => false), 'Public signup is closed on this build');
    await signup.passwordInput.fill('1234567');
    await expect(signup.page.getByText(/too short|weak/i)).toBeVisible();
    await signup.passwordInput.fill('Correct$Horse99');
    await expect(signup.page.getByText(/strong/i)).toBeVisible();
  });

  test('internal (@vijilan.com-style) email is rejected client-side', async ({ page }) => {
    const signup = new SignupPage(page);
    await signup.goto();
    test.skip(await signup.registrationClosedHeading.isVisible().catch(() => false), 'Public signup is closed on this build');
    await signup.emailInput.fill('someone@vijilan.com');
    await expect(signup.page.getByText(/staff accounts/i)).toBeVisible();
  });

  test('duplicate email signup shows a generic error', async ({ page }) => {
    test.skip(!process.env.NEWPORTAL_PARTNER_EMAIL, 'Set NEWPORTAL_PARTNER_EMAIL to an existing account to exercise this');
    const signup = new SignupPage(page);
    await signup.goto();
    test.skip(await signup.registrationClosedHeading.isVisible().catch(() => false), 'Public signup is closed on this build');
    await signup.fillForm({
      email: /** @type {string} */ (process.env.NEWPORTAL_PARTNER_EMAIL),
      password: 'Correct$Horse99',
      company: 'Duplicate Co',
      accountType: 'msp',
    });
    await signup.submit();
    await expect(signup.page.getByText(/already|taken|exists/i)).toBeVisible({ timeout: 10_000 });
  });

  test('successful signup with a valid Turnstile token creates a pending-approval account', async () => {
    test.skip(true, 'Requires a real or bypassable Turnstile token — not obtainable headlessly without a Cloudflare test sitekey configured on the target build.');
  });
});

test.describe('Authentication — sign-in', () => {
  test('sign-in fails with an incorrect password shows a generic error', async ({ page }) => {
    test.skip(!process.env.NEWPORTAL_PARTNER_EMAIL, 'Set NEWPORTAL_PARTNER_EMAIL to exercise this');
    const login = new LoginPage(page);
    await login.goto();
    await login.login(/** @type {string} */ (process.env.NEWPORTAL_PARTNER_EMAIL), 'definitely-wrong-password');
    await expect(login.inlineError).toBeVisible({ timeout: 10_000 });
  });

  test('sign-in fails for a non-existent email with the same generic error', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(`nobody-${Date.now()}@example.com`, 'whatever-password-123');
    await expect(login.inlineError).toBeVisible({ timeout: 10_000 });
  });

  test('"Sign in with your organization" completes SSO or surfaces an inline error', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.orgSignInButton.click();
    // Whether SSO is actually registered varies by environment — either a
    // real redirect away from /login, or the inline "not enabled yet" alert.
    await Promise.race([
      page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 10_000 }),
      page.getByRole('alert').waitFor({ state: 'visible', timeout: 10_000 }),
    ]);
  });
});

test.describe('Authentication — public routes', () => {
  for (const route of ['/login', '/signup', '/forgot-password', '/legal/terms', '/legal/privacy', '/legal/cookies']) {
    test(`${route} is reachable without authentication`, async ({ page }) => {
      await page.goto(route);
      await expect(page).toHaveURL(new RegExp(`${route.replace(/\//g, '\\/')}$`));
    });
  }

  test('a hosted-quote path is public even for a bogus slug (never redirected to login)', async ({ page }) => {
    await page.goto('/c/00000000-0000-0000-0000-000000000000');
    await expect(page).not.toHaveURL(/\/login/);
  });

  test('unauthenticated users are redirected away from a protected route', async ({ page }) => {
    await page.goto('/clients');
    await page.waitForURL(/\/login/);
  });
});

const mspOwnerTest = createPersonaTest(NEWPORTAL_PERSONAS.mspOwner);
mspOwnerTest.describe('Authentication — sign-out', () => {
  mspOwnerTest('sign out clears the session and redirects to /login', async ({ context }) => {
    const page = await context.newPage();
    const shell = new AppShellPage(page);
    await shell.goto();
    await shell.logOut();
    await expect(page).toHaveURL(/\/login$/);
    // No stale cached session — re-hitting a protected route bounces back to /login.
    await page.goto('/clients');
    await page.waitForURL(/\/login/);
  });
});
