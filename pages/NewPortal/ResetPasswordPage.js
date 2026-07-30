// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for /reset-password (new-portal/src/routes/reset-password.tsx).
 *
 * Three states (`linkState`): "checking" (spinner), "invalid" (expired/used
 * link), "ready" (the actual new-password form). The route supports both
 * Supabase reset-link shapes transparently (PKCE `?code=` and
 * `?token_hash=`) — the page itself decides which to use, so the POM only
 * needs `gotoWithCode()` / `gotoWithTokenHash()` to land here the same way a
 * real email link would.
 */
export class ResetPasswordPage extends BasePage {
  static URL = '/reset-password';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.newPasswordInput = page.getByPlaceholder('At least 8 characters');
    this.confirmPasswordInput = page.getByPlaceholder('Repeat password');
    this.submitButton = page.getByRole('button', { name: 'Update password' });
    this.invalidLinkMessage = page.getByText(/invalid or expired/);
    this.requestNewLinkButton = page.getByRole('link', { name: 'Request a new link' });
    this.backToSignInLink = page.getByRole('link', { name: 'Back to sign in' });
    this.checkingMessage = page.getByText('Verifying reset link…');
  }

  /** @param {string} code */
  async gotoWithCode(code) {
    await this.page.goto(`${ResetPasswordPage.URL}?code=${encodeURIComponent(code)}`);
  }

  /** @param {string} tokenHash */
  async gotoWithTokenHash(tokenHash) {
    await this.page.goto(`${ResetPasswordPage.URL}?token_hash=${encodeURIComponent(tokenHash)}&type=recovery`);
  }

  async expectFormReady() {
    await expect(this.newPasswordInput).toBeVisible({ timeout: 10_000 });
  }

  async expectInvalidLink() {
    await expect(this.invalidLinkMessage).toBeVisible({ timeout: 10_000 });
  }

  /** @param {string} password */
  async setNewPassword(password) {
    await this.newPasswordInput.fill(password);
    await this.confirmPasswordInput.fill(password);
    await this.submitButton.click();
  }

  /** Asserts the URL's one-time code/token was stripped after use (security_findings.md hygiene note). */
  async expectCodeStrippedFromUrl() {
    await expect(this.page).toHaveURL(ResetPasswordPage.URL);
  }
}
