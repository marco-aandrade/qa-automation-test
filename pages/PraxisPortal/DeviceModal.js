// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Devices "New Device" / edit modal.
 *
 * Confirmed fields (backend names, from crawling the frontend source):
 * device_configuration_name, ip, alternative ip, type, vendor, model,
 * serial, mac, os_type, status (Select), source type (Select), partner_id
 * (InputNumber, create-only), Collector switch, Performance Monitoring
 * switch, Notes (TextArea). Their exact rendered *label* text wasn't
 * confirmed, so no field gets a dedicated method with an assumed label —
 * fillField()/selectFieldOption() take the label as a parameter, same
 * generic pattern as CredentialModal, so a caller (or a future update once
 * labels are confirmed live) supplies the confirmed text rather than this
 * POM guessing it.
 */
class DeviceModal {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.modal = page.locator('.ant-modal').filter({ hasText: /Device/i });
    this.title = this.modal.locator('.ant-modal-title');
    this.okBtn = this.modal.locator('.ant-modal-footer .ant-btn-primary');
    this.cancelBtn = this.modal.locator('.ant-modal-footer .ant-btn:not(.ant-btn-primary)');
  }

  async waitForOpen() {
    await expect(this.modal).toBeVisible();
  }

  async waitForClose() {
    await expect(this.modal).not.toBeVisible({ timeout: 10_000 });
  }

  /**
   * Fills a form field by its visible label text.
   * @param {string} label
   * @param {string} value
   */
  async fillField(label, value) {
    const item = this.modal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: label }) });
    await item.locator('input:not([type="hidden"]), textarea').first().fill(value);
  }

  /**
   * Selects an option from a Select field by its visible label text.
   * @param {string} label
   * @param {string} optionTitle
   */
  async selectFieldOption(label, optionTitle) {
    const item = this.modal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: label }) });
    await item.locator('.ant-select-selector').click();
    await this.page.locator('.ant-select-dropdown:visible').getByTitle(optionTitle).click();
  }

  /**
   * Toggles a switch field by its visible label text.
   * @param {string} label
   */
  async toggleSwitch(label) {
    const item = this.modal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: label }) });
    await item.locator('.ant-switch').click();
  }

  async submit() {
    await this.okBtn.click();
  }

  async cancel() {
    await this.cancelBtn.click();
  }

  async expectFormValidationErrors() {
    await expect(
      this.modal.locator('.ant-form-item-explain-error').first(),
    ).toBeVisible();
  }
}

module.exports = { DeviceModal };
