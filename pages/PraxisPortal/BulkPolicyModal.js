// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the DUC Library "Bulk Policy…" modal
 * (components/duc-library/BulkPolicyModal.tsx), title "Bulk policy change".
 *
 * Operates on the currently multi-selected detections (nested-table
 * checkboxes) × chosen subscriber companies. An Action Select offers
 * Add/Remove/Update; choosing Update reveals Severity, Priority,
 * "Notify every (min)", and Triage team fields. Unlike the legacy Partner
 * Portal docs' "Bulk Edit" (Triage Team/Category/Severity/Priority, with
 * conditional single-vs-multi-field prompts), this real implementation has
 * no such prompt logic — it's a single confirm-and-apply flow.
 */
class BulkPolicyModal {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.modal = page.locator('.ant-modal').filter({ hasText: /Bulk policy change/i });
    this.title = this.modal.locator('.ant-modal-title');
    this.okBtn = this.modal.locator('.ant-modal-footer .ant-btn-primary');
    this.cancelBtn = this.modal.locator('.ant-modal-footer .ant-btn:not(.ant-btn-primary)');

    this.actionSelect = this._field('Action').locator('.ant-select');
    this.severityInput = this._field('Severity').locator('input');
    this.priorityInput = this._field('Priority').locator('input');
    this.notifyEveryInput = this._field('Notify every').locator('input');
    this.triageTeamInput = this._field('Triage team').locator('input');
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

  /** @param {'Add'|'Remove'|'Update'} action */
  async selectAction(action) {
    await this.actionSelect.click();
    await this.page.locator('.ant-select-dropdown:visible').getByTitle(action).click();
  }

  async submit() {
    await this.okBtn.click();
  }

  async cancel() {
    await this.cancelBtn.click();
  }
}

module.exports = { BulkPolicyModal };
