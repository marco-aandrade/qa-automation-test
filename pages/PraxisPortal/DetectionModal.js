// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Detection create/view/edit modal
 * (components/duc-library/DetectionModal.tsx) — used for both "View" and
 * "Edit" row actions on a Detection (there is no separate "info" popup, per
 * the legacy Partner Portal docs' distinction).
 *
 * Confirmed fields: Name, Query, Raw log query, Time window (min), Notify
 * every (min), Status, Grouping criteria (plain text Input, placeholder
 * "JSON or field list" — NOT tied to any "Query Validation" checkbox, which
 * doesn't exist), Exclusion attributes (JSON textarea), Asset item (JSON
 * textarea), Subscriber scope (JSON Input).
 */
class DetectionModal {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.modal = page.locator('.ant-modal').filter({ hasText: /Detection/i });
    this.title = this.modal.locator('.ant-modal-title');
    this.okBtn = this.modal.locator('.ant-modal-footer .ant-btn-primary');
    this.cancelBtn = this.modal.locator('.ant-modal-footer .ant-btn:not(.ant-btn-primary)');

    this.nameInput           = this._field('Name').locator('input');
    this.queryInput          = this._field(/^Query$/).locator('textarea, input');
    this.rawLogQueryInput    = this._field('Raw log query').locator('textarea, input');
    this.timeWindowInput     = this._field('Time window').locator('input');
    this.notifyEveryInput    = this._field('Notify every').locator('input');
    this.statusSelect        = this._field('Status').locator('.ant-select');
    this.groupingCriteriaInput = this._field('Grouping criteria').locator('input, textarea');
    this.exclusionAttributesInput = this._field('Exclusion attributes').locator('textarea');
    this.assetItemInput      = this._field('Asset item').locator('textarea');
    this.subscriberScopeInput = this._field('Subscriber scope').locator('input, textarea');
  }

  /** @param {string | RegExp} label */
  _field(label) {
    return this.modal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: label }) });
  }

  async waitForOpen() {
    await expect(this.modal).toBeVisible();
  }

  async waitForClose() {
    await expect(this.modal).not.toBeVisible({ timeout: 10_000 });
  }

  /** @param {string} label @param {string} optionTitle */
  async selectFieldOption(label, optionTitle) {
    const select = this._field(label).locator('.ant-select');
    await select.click();
    await this.page.locator('.ant-select-dropdown:visible').getByTitle(optionTitle).click();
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

  /** True when the form fields are disabled — used to distinguish a "View" open from an "Edit" open, if this app makes that distinction. */
  async isReadOnly() {
    return this.nameInput.isDisabled();
  }
}

module.exports = { DetectionModal };
