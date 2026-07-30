// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the "Run Now" modal (components/reports/
 * RunNowModal.tsx), opened from a Report Catalog row.
 *
 * Confirmed fields: a `RangePicker` time window, an "Allow extended
 * window" Switch, a "Subscriber" Select, a plain "Email result to" text
 * Input (a single email string — NOT a tags/multi-recipient input, despite
 * the Gherkin doc describing a `recipients` list), "Email subject", and
 * "Email message". OK button text: "Run Now".
 */
class RunNowModal {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.modal = page.locator('.ant-modal').filter({ hasText: /Run Now/i });
    this.title = this.modal.locator('.ant-modal-title');
    this.okBtn = this.modal.getByRole('button', { name: 'Run Now' });
    this.cancelBtn = this.modal.locator('.ant-modal-footer .ant-btn:not(.ant-btn-primary)');

    this.timeWindowPicker = this.modal.locator('.ant-picker-range');
    this.allowExtendedWindowSwitch = this._field('Allow extended window').locator('.ant-switch');
    this.subscriberSelect = this._field('Subscriber').locator('.ant-select');
    this.emailToInput = this._field('Email result to').locator('input');
    this.emailSubjectInput = this._field('Email subject').locator('input');
    this.emailMessageInput = this._field('Email message').locator('textarea, input');
  }

  /** @param {string} label */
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

  /** @param {string} name */
  async selectSubscriber(name) {
    await this.subscriberSelect.click();
    await this.page.locator('.ant-select-dropdown:visible').getByTitle(name).click();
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

module.exports = { RunNowModal };
