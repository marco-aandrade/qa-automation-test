// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the DUC create/edit modal
 * (components/duc-library/DucModal.tsx).
 *
 * Confirmed fields: Enabled (Switch), Name, Description, Objective,
 * Instructions, Category (Select), Triage Team (free text Input, NOT a
 * Select), Severity (1-10), Priority (1-10), Aggregation Level (Select:
 * duc/host/user/none), Lifespan (hours).
 */
class DucModal {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.modal = page.locator('.ant-modal').filter({ hasText: /Detection Use Case|DUC/i });
    this.title = this.modal.locator('.ant-modal-title');
    this.okBtn = this.modal.locator('.ant-modal-footer .ant-btn-primary');
    this.cancelBtn = this.modal.locator('.ant-modal-footer .ant-btn:not(.ant-btn-primary)');

    this.enabledSwitch = this._field('Enabled').locator('.ant-switch');
    this.nameInput        = this._field('Name').locator('input');
    this.descriptionInput = this._field('Description').locator('textarea, input');
    this.objectiveInput   = this._field('Objective').locator('textarea, input');
    this.instructionsInput = this._field('Instructions').locator('textarea, input');
    this.categorySelect    = this._field('Category').locator('.ant-select');
    this.triageTeamInput   = this._field('Triage Team').locator('input');
    this.severityInput     = this._field('Severity').locator('input');
    this.priorityInput     = this._field('Priority').locator('input');
    this.aggregationLevelSelect = this._field('Aggregation Level').locator('.ant-select');
    this.lifespanInput     = this._field('Lifespan').locator('input');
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
  async fillName(name) {
    await this.nameInput.fill(name);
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
}

module.exports = { DucModal };
