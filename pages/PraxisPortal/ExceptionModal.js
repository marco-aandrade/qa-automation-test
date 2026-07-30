// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Exception create/edit modal
 * (components/exceptions/ExceptionModal.tsx).
 *
 * Confirmed fields: Detection (Select, required, create-only), Subscriber
 * (Select, `company_id`, required, create-only), Time interval (`period` —
 * an Ant `RangePicker`, required on create), a Conditions builder (attribute
 * Select + operator Select + value Input per row, "Add condition" dashed
 * button, per-row delete), and Note (TextArea, placeholder "Why this
 * exception exists"). Submit button reads "Create" (new) or "Save" (edit).
 *
 * There is NO "exception level" (Subscription vs Partner) selector — scope
 * is implicit via which Subscriber is picked (company_id === 0 = "Global")
 * — and NO Validate/Preview button, unlike the legacy Partner/Revamp Portal
 * docs' "Create new exception" form.
 */
class ExceptionModal {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.modal = page.locator('.ant-modal').filter({ hasText: /Exception/i });
    this.title = this.modal.locator('.ant-modal-title');
    this.okBtn = this.modal.locator('.ant-modal-footer .ant-btn-primary');
    this.cancelBtn = this.modal.locator('.ant-modal-footer .ant-btn:not(.ant-btn-primary)');

    this.detectionSelect  = this._field('Detection').locator('.ant-select');
    this.subscriberSelect = this._field('Subscriber').locator('.ant-select');
    this.timeIntervalPicker = this._field('Time interval').locator('.ant-picker');
    this.noteTextarea = this._field('Note').locator('textarea');

    this.addConditionBtn = this.modal.getByRole('button', { name: /Add condition/i });
    // UNCONFIRMED: the Conditions builder's row-level DOM structure wasn't
    // itemized during the crawl — only that each row has an attribute
    // Select, an operator Select, a value Input, and a per-row delete. This
    // locator is a best-effort guess; removeCondition() should be treated
    // as unverified until checked against the live app.
    this.conditionRows = this.modal.locator('[class*="condition"], .ant-row').filter({
      has: this.page.locator('.ant-select'),
    });
  }

  /** @param {string} label */
  _field(label) {
    return this.modal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: label }) });
  }

  /** @param {'create'|'edit'} [mode] */
  async waitForOpen(mode = 'create') {
    await expect(this.modal).toBeVisible();
    await expect(this.title).toHaveText(mode === 'create' ? 'New Exception' : 'Edit Exception');
  }

  async waitForClose() {
    await expect(this.modal).not.toBeVisible({ timeout: 10_000 });
  }

  /** @param {string} detectionName */
  async selectDetection(detectionName) {
    await this.detectionSelect.click();
    await this.page.locator('.ant-select-dropdown:visible').getByTitle(detectionName).click();
  }

  /**
   * Selects whichever Detection option is listed first — used where the
   * exact detection doesn't matter, only that one is selected (e.g. the
   * Conditions builder's "Add condition" button and Attribute select are
   * disabled until a Detection is chosen, since the available condition
   * attributes come from the selected detection's schema).
   */
  async selectFirstDetection() {
    await this.detectionSelect.click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    await dropdown.locator('.ant-select-item-option').first().click();
  }

  /** @param {string} subscriberName */
  async selectSubscriber(subscriberName) {
    await this.subscriberSelect.click();
    await this.subscriberSelect.locator('input').fill(subscriberName);
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    await expect(dropdown.getByTitle(subscriberName)).toBeVisible({ timeout: 10_000 });
    await dropdown.getByTitle(subscriberName).click();
  }

  async fillNote(note) {
    await this.noteTextarea.fill(note);
  }

  /** Adds a new (empty) condition row via the "Add condition" dashed button. */
  async addCondition() {
    await this.addConditionBtn.click();
  }

  /** @param {number} index */
  async removeCondition(index) {
    await this.conditionRows.nth(index).locator('button').filter({
      has: this.page.locator('[aria-label="delete"], [aria-label="minus-circle"]'),
    }).click();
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

  async expectDetectionFieldDisabled() {
    await expect(this.detectionSelect).toHaveClass(/ant-select-disabled/);
  }

  async expectSubscriberFieldDisabled() {
    await expect(this.subscriberSelect).toHaveClass(/ant-select-disabled/);
  }
}

module.exports = { ExceptionModal };
