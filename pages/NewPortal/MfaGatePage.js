// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for the client-side MFA gate
 * (new-portal/src/components/auth/mfa-gate.tsx) that wraps every
 * authenticated route in `__root.tsx`.
 *
 * States (`Phase`): "loading" | "enroll" | "challenge" | "ok" | "error".
 * No `data-testid` anywhere — every locator here keys off headings/labels.
 * Quick-login personas (isTestAccount) and Entra SSO sessions bypass this
 * gate entirely and land straight in "ok"; see mfa.feature's "Exemptions"
 * rule and NewPortalFixtures for the persona-based login path that skips
 * this screen on purpose.
 */
export class MfaGatePage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    // Enroll
    this.enrollHeading = page.getByRole('heading', { name: 'Set up two-factor authentication' });
    this.qrCodeImage = page.getByAltText('TOTP QR code');
    this.manualSecretLabel = page.getByText("Can't scan? Enter this secret manually:");
    this.manualSecretValue = page.locator('.font-mono').first();
    this.enrollSubmitButton = page.getByRole('button', { name: 'Verify & enable' });
    // Challenge
    this.challengeHeading = page.getByRole('heading', { name: 'Two-factor authentication' });
    this.challengeSubmitButton = page.getByRole('button', { name: 'Verify' });
    // Shared
    this.codeInput = page.getByPlaceholder('123456');
    this.errorAlert = page.getByRole('alert');
    this.signOutButton = page.getByRole('button', { name: 'Sign out' });
    // Error state
    this.setupErrorHeading = page.getByRole('heading', { name: "Couldn't set up two-factor auth" });
    this.retryButton = page.getByRole('button', { name: 'Try again' });
  }

  async expectEnrollScreen() {
    await expect(this.enrollHeading).toBeVisible({ timeout: 10_000 });
  }

  async expectChallengeScreen() {
    await expect(this.challengeHeading).toBeVisible({ timeout: 10_000 });
  }

  /** Reads the manually-enterable secret shown next to the enrollment QR code — the same base32 string generateTotp() (services/totp-service.js) needs to compute a valid code. */
  async readManualSecret() {
    const text = await this.manualSecretValue.textContent();
    return (text ?? '').trim().replace(/\s+/g, '');
  }

  /** True once the gate has cleared and protected content is reachable — i.e. neither enroll nor challenge heading renders. */
  async expectGateCleared() {
    await expect(this.enrollHeading).not.toBeVisible();
    await expect(this.challengeHeading).not.toBeVisible();
  }

  /** @param {string} code */
  async submitEnrollCode(code) {
    await this.codeInput.fill(code);
    await this.enrollSubmitButton.click();
  }

  /** @param {string} code */
  async submitChallengeCode(code) {
    await this.codeInput.fill(code);
    await this.challengeSubmitButton.click();
  }

  async expectInvalidCodeError() {
    await expect(this.errorAlert).toBeVisible({ timeout: 10_000 });
  }
}
