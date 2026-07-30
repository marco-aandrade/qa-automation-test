// @ts-check
import { test, expect } from '@playwright/test';
import { LoginPage } from '../../../pages/NewPortal/LoginPage.js';
import { ForgotPasswordPage } from '../../../pages/NewPortal/ForgotPasswordPage.js';
import { ResetPasswordPage } from '../../../pages/NewPortal/ResetPasswordPage.js';

test.use({ baseURL: process.env.NEWPORTAL_BASE_URL });

// Maps docs/features/ui/NewPortal/password_reset.feature. Reset links are
// single-use and Resend-delivered, so the "successful reset" scenarios need
// a real code/token_hash captured immediately before the run (see
// NEWPORTAL_RESET_PASSWORD_CODE / _TOKEN_HASH in .env.dist) and skip
// themselves otherwise; the "invalid/expired link" scenario needs no such
// setup since any malformed code reaches the same error branch.

test.describe('Forgot password — request', () => {
  test('requesting a reset always shows the same generic confirmation', async ({ page }) => {
    const forgotPassword = new ForgotPasswordPage(page);
    await forgotPassword.goto();
    await forgotPassword.requestReset(`ghost-${Date.now()}@example.com`);
    await forgotPassword.expectConfirmation();
  });

  test('requesting a reset for a known account shows the identical confirmation', async ({ page }) => {
    test.skip(!process.env.NEWPORTAL_PARTNER_EMAIL, 'Set NEWPORTAL_PARTNER_EMAIL to exercise this with a real account');
    const forgotPassword = new ForgotPasswordPage(page);
    await forgotPassword.goto();
    await forgotPassword.requestReset(/** @type {string} */ (process.env.NEWPORTAL_PARTNER_EMAIL));
    await forgotPassword.expectConfirmation();
  });

  test('repeated reset requests are rate limited (known-gap)', async () => {
    test.skip(true, 'Known gap per security_findings.md #2 — no rate limiting exists today; flooding a shared environment with 50 requests/minute to prove the gap is not worth the abuse risk in an automated suite. Flip to a real assertion once throttling ships.');
  });

  test('email carries over from the login form', async ({ page }) => {
    const login = new LoginPage(page);
    await login.goto();
    await login.emailInput.fill('owner@example.com');
    await login.clickForgotPassword();
    const forgotPassword = new ForgotPasswordPage(page);
    await forgotPassword.expectPrefilledEmail('owner@example.com');
  });
});

test.describe('Reset password — link handling', () => {
  test('an invalid or garbage code shows the expired/invalid-link error', async ({ page }) => {
    const resetPassword = new ResetPasswordPage(page);
    await resetPassword.gotoWithCode('not-a-real-pkce-code');
    await resetPassword.expectInvalidLink();
    await expect(resetPassword.requestNewLinkButton).toBeVisible();
  });

  test('an invalid or garbage token_hash shows the expired/invalid-link error', async ({ page }) => {
    const resetPassword = new ResetPasswordPage(page);
    await resetPassword.gotoWithTokenHash('not-a-real-token-hash');
    await resetPassword.expectInvalidLink();
  });

  test('a valid PKCE code reaches the new-password form', async ({ page }) => {
    test.skip(!process.env.NEWPORTAL_RESET_PASSWORD_CODE, 'Capture a fresh ?code= from a just-requested reset email into NEWPORTAL_RESET_PASSWORD_CODE to exercise this — single-use, cannot be pre-generated');
    const resetPassword = new ResetPasswordPage(page);
    await resetPassword.gotoWithCode(/** @type {string} */ (process.env.NEWPORTAL_RESET_PASSWORD_CODE));
    await resetPassword.expectFormReady();
    await resetPassword.expectCodeStrippedFromUrl();
  });

  test('a valid token_hash reaches the new-password form', async ({ page }) => {
    test.skip(!process.env.NEWPORTAL_RESET_PASSWORD_TOKEN_HASH, 'Capture a fresh token_hash from a just-requested reset email into NEWPORTAL_RESET_PASSWORD_TOKEN_HASH to exercise this — single-use, cannot be pre-generated');
    const resetPassword = new ResetPasswordPage(page);
    await resetPassword.gotoWithTokenHash(/** @type {string} */ (process.env.NEWPORTAL_RESET_PASSWORD_TOKEN_HASH));
    await resetPassword.expectFormReady();
  });
});

test.describe('Reset password — setting a new password', () => {
  test('a password shorter than the minimum is rejected client-side', async ({ page }) => {
    test.skip(!process.env.NEWPORTAL_RESET_PASSWORD_CODE, 'Needs a live reset session — see NEWPORTAL_RESET_PASSWORD_CODE above');
    const resetPassword = new ResetPasswordPage(page);
    await resetPassword.gotoWithCode(/** @type {string} */ (process.env.NEWPORTAL_RESET_PASSWORD_CODE));
    await resetPassword.expectFormReady();
    await resetPassword.newPasswordInput.fill('short1');
    await resetPassword.confirmPasswordInput.fill('short1');
    await expect(resetPassword.submitButton).toBeDisabled();
  });

  test('a valid new password is accepted and redirects to the app', async ({ page }) => {
    test.skip(!process.env.NEWPORTAL_RESET_PASSWORD_CODE, 'Needs a live reset session — see NEWPORTAL_RESET_PASSWORD_CODE above');
    const resetPassword = new ResetPasswordPage(page);
    await resetPassword.gotoWithCode(/** @type {string} */ (process.env.NEWPORTAL_RESET_PASSWORD_CODE));
    await resetPassword.expectFormReady();
    await resetPassword.setNewPassword('Correct$Horse99');
    await page.waitForURL('/');
  });
});
