// @ts-check
import { BasePage } from './BasePage.js';

/**
 * ProfilePage — /profile
 *
 * Cross-checked against frontend/app/profile/page.tsx (2026-07-24) — the
 * previous version of this file was written speculatively (display-name
 * editing, avatar upload, theme select, an MFA "toggle switch") and none of
 * that exists in the real build. The page currently has exactly three
 * sections, all rendered unconditionally (no auth_provider-based gating of
 * any kind — MeResponse doesn't even include auth_provider):
 *   1. Account Info — read-only email + full name.
 *   2. Change Password — a plain antd Form (current/new/confirm) with a
 *      client-side "passwords do not match" short-circuit BEFORE the
 *      change-password API call is ever made (mirrors AcceptInviteForm's
 *      convention already covered in admin-iam-and-tenant.spec.js).
 *   3. Two-Factor Authentication — "Enable MFA" (idle) → shows a real
 *      otpauth:// URI + manual secret + a 6-digit setup-code input
 *      ("Confirm & Enable" / "Cancel"), or "Disable MFA" (already enabled)
 *      opening a confirm Modal with its own 6-digit code input.
 */
export class ProfilePage extends BasePage {
  static URL = '/profile';

  constructor(page) {
    super(page);
  }

  // ── Page heading / account info ─────────────────────────────────────────

  // Real <h2>Profile &amp; Security</h2> — unlike the Login page, this one
  // genuinely is a semantic heading.
  get pageHeading()  { return this.page.getByRole('heading', { name: /profile.*security/i }); }

  // ── Change Password ──────────────────────────────────────────────────────

  get passwordCard()         { return this.page.locator('.ant-card').filter({ hasText: 'Change Password' }); }
  get currentPasswordInput() { return this.passwordCard.getByLabel(/current password/i); }
  get newPasswordInput()     { return this.passwordCard.getByLabel('New password', { exact: true }); }
  get confirmPasswordInput() { return this.passwordCard.getByLabel(/confirm new password/i); }
  get savePasswordButton()   { return this.passwordCard.getByRole('button', { name: /update password/i }); }

  async fillChangePasswordForm(currentPassword, newPassword, confirmPassword = newPassword) {
    await this.currentPasswordInput.fill(currentPassword);
    await this.newPasswordInput.fill(newPassword);
    await this.confirmPasswordInput.fill(confirmPassword);
  }

  async submitChangePassword() {
    await this.savePasswordButton.click();
  }

  // ── MFA ──────────────────────────────────────────────────────────────────

  get mfaCard()               { return this.page.locator('.ant-card').filter({ hasText: 'Two-Factor Authentication' }); }
  get enableMfaButton()        { return this.mfaCard.getByRole('button', { name: 'Enable MFA' }); }
  get disableMfaButton()       { return this.mfaCard.getByRole('button', { name: 'Disable MFA' }); }
  get mfaActiveLabel()         { return this.mfaCard.getByText('MFA Active'); }
  get totpUriText()            { return this.mfaCard.getByText(/scan with your authenticator/i); }
  get manualSecretLabel()      { return this.mfaCard.getByText(/manual entry key/i); }
  // The setup 6-digit code input — scoped to the MFA card so it never
  // collides with the Disable-MFA modal's own code input (a separate DOM
  // subtree rendered via antd's Modal portal).
  get setupCodeInput()         { return this.mfaCard.locator('input[inputmode="numeric"]'); }
  get confirmEnableMfaButton() { return this.mfaCard.getByRole('button', { name: /confirm.*enable/i }); }
  get cancelMfaSetupButton()   { return this.mfaCard.getByRole('button', { name: 'Cancel' }); }

  get disableMfaModal()          { return this.page.locator('.ant-modal-content').filter({ hasText: 'Disable Two-Factor Authentication' }); }
  get disableCodeInput()         { return this.disableMfaModal.locator('input[inputmode="numeric"]'); }
  get disableMfaConfirmButton()  { return this.disableMfaModal.getByRole('button', { name: /disable mfa/i }); }
  get disableMfaCancelButton()   { return this.disableMfaModal.getByRole('button', { name: 'Cancel' }); }

  async startMfaSetup() {
    await this.enableMfaButton.click();
    await this.setupCodeInput.waitFor({ state: 'visible' });
  }

  async cancelMfaSetup() {
    await this.cancelMfaSetupButton.click();
  }

  async openDisableMfaModal() {
    await this.disableMfaButton.click();
    await this.disableMfaModal.waitFor({ state: 'visible' });
  }

  async cancelDisableMfa() {
    await this.disableMfaCancelButton.click();
    await this.disableMfaModal.waitFor({ state: 'hidden' });
  }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(ProfilePage.URL);
    await this.waitForPageLoad();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectProfilePageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  /** True when the account currently has MFA enabled. */
  async isMfaEnabled() {
    return this.mfaActiveLabel.isVisible().catch(() => false);
  }
}
