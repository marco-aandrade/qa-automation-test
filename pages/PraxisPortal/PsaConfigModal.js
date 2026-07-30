// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the PSA Connect/Configure wizard modal
 * (components/psa-integrations/PsaConfigModal.tsx).
 *
 * 3-step wizard (Ant `Steps`): Credentials -> Configure -> Review.
 * Title: "Connect {label}" when adding a new PSA, "Configure {label}" when
 * editing an already-connected one. Final-step submit button reads
 * "Connect" (new) or "Save configuration" (edit).
 */
class PsaConfigModal {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.modal = page.locator('.ant-modal').filter({ has: page.locator('.ant-steps') });
    this.title = this.modal.locator('.ant-modal-title');
    this.steps = this.modal.locator('.ant-steps-item');

    this.cancelBtn = this.modal.getByRole('button', { name: 'Cancel' });
    this.backBtn   = this.modal.getByRole('button', { name: 'Back' });
    this.nextBtn   = this.modal.getByRole('button', { name: 'Next' });
    this.connectBtn = this.modal.getByRole('button', { name: 'Connect' });
    this.saveConfigBtn = this.modal.getByRole('button', { name: 'Save configuration' });

    this.testConnectionBtn = this.modal.getByRole('button', { name: 'Test connection' });
    this.testResultTag = this.modal.locator('.ant-tag');
  }

  // ── Open / close ────────────────────────────────────────────────────────

  /**
   * @param {'connect'|'configure'} [mode]
   * @param {string} [label] PSA label, e.g. 'HaloPSA'
   */
  async waitForOpen(mode = 'connect', label = '') {
    await expect(this.modal).toBeVisible();
    if (label) {
      const expectedTitle = mode === 'connect' ? `Connect ${label}` : `Configure ${label}`;
      await expect(this.title).toHaveText(expectedTitle);
    }
  }

  async waitForClose() {
    await expect(this.modal).not.toBeVisible({ timeout: 10_000 });
  }

  // ── Steps ───────────────────────────────────────────────────────────────

  get currentStepTitle() {
    return this.modal.locator('.ant-steps-item-process .ant-steps-item-title');
  }

  /** @param {'Credentials'|'Configure'|'Review'} stepName */
  async expectOnStep(stepName) {
    await expect(this.currentStepTitle).toHaveText(stepName);
  }

  async next() {
    await this.nextBtn.click();
  }

  async back() {
    await this.backBtn.click();
  }

  async cancel() {
    await this.cancelBtn.click();
  }

  // ── Credentials step ────────────────────────────────────────────────────

  /**
   * Generic label-based field lookup — credential fields differ per PSA
   * (e.g. HaloPSA: tenant_id/client_id/client_secret/base_url) and aren't
   * hardcoded here.
   * @param {string} fieldLabel
   */
  credentialField(fieldLabel) {
    return this.modal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: fieldLabel }) })
      .locator('input');
  }

  /** @param {string} fieldLabel @param {string} value */
  async fillCredentialField(fieldLabel, value) {
    await this.credentialField(fieldLabel).fill(value);
  }

  async testConnection() {
    await this.testConnectionBtn.click();
  }

  async expectCredentialsValidated() {
    await expect(this.testResultTag).toContainText('Credentials validated');
  }

  async expectValidationFailed() {
    await expect(this.testResultTag).toContainText(/Validation failed/);
  }

  async expectFormValidationErrors() {
    await expect(
      this.modal.locator('.ant-form-item-explain-error').first(),
    ).toBeVisible();
  }

  // ── Configure step ──────────────────────────────────────────────────────

  /** Multiselect config fields (mode="multiple" Select) rendered on this step. */
  get multiselectFields() {
    return this.modal.locator('.ant-select-multiple');
  }

  /** @param {string} fieldLabel */
  multiselectField(fieldLabel) {
    return this.modal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: fieldLabel }) })
      .locator('.ant-select-multiple');
  }

  /** @param {string} fieldLabel @param {string[]} optionLabels */
  async selectMultiselectOptions(fieldLabel, optionLabels) {
    const field = this.multiselectField(fieldLabel);
    await field.click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    for (const label of optionLabels) {
      await dropdown.getByTitle(label).click();
    }
    await this.page.keyboard.press('Escape');
  }

  // ── Submit ──────────────────────────────────────────────────────────────

  async submitConnect() {
    await this.connectBtn.click();
  }

  async submitSaveConfiguration() {
    await this.saveConfigBtn.click();
  }
}

module.exports = { PsaConfigModal };
