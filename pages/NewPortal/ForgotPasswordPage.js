// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for /forgot-password (new-portal/src/routes/forgot-password.tsx).
 *
 * Always shows the same neutral confirmation regardless of whether the
 * email exists (security_findings.md: no account-enumeration leak) — there
 * is deliberately no "email not found" state to assert against.
 */
export class ForgotPasswordPage extends BasePage {
  static URL = '/forgot-password';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.emailInput = page.getByPlaceholder('you@company.com');
    this.submitButton = page.getByRole('button', { name: 'Send reset link' });
    this.confirmationMessage = page.getByText('If an account exists for that email, a reset link is on its way.');
    this.backToSignInLink = page.getByRole('link', { name: /Back to sign in/ });
    this.useDifferentEmailButton = page.getByRole('button', { name: 'Use a different email' });
  }

  /** @param {string} [prefilledEmail] */
  async goto(prefilledEmail) {
    const query = prefilledEmail ? `?email=${encodeURIComponent(prefilledEmail)}` : '';
    await this.page.goto(`${ForgotPasswordPage.URL}${query}`);
    await expect(this.emailInput.or(this.confirmationMessage)).toBeVisible();
  }

  /** @param {string} email */
  async requestReset(email) {
    await this.emailInput.fill(email);
    await this.submitButton.click();
  }

  async expectConfirmation() {
    await expect(this.confirmationMessage).toBeVisible({ timeout: 10_000 });
  }

  async expectPrefilledEmail(email) {
    await expect(this.emailInput).toHaveValue(email);
  }
}
