// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object for the DUC edit screen (/duc-library/duc/:id).
 *
 * Confirmed live: clicking the "edit" row action on DUC Library no longer
 * opens an in-place modal (which is what DucModal.js was originally written
 * against) -- it navigates to this dedicated routed page instead, carrying
 * the same field set (Enabled switch, Name, Description, Objective,
 * Instructions, Category, Triage Team, Severity, Priority, Aggregation
 * Level, Lifespan) plus Save/Cancel buttons and a top-right "Back" button.
 * Cancel navigates back to /duc-library without persisting any changes.
 */
class DucEditPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.container = page.locator('main');

    this.nameInput = this._field('Name').locator('input');
    this.saveBtn = this.container.getByRole('button', { name: 'Save', exact: true });
    this.cancelBtn = this.container.getByRole('button', { name: 'Cancel', exact: true });
    this.backBtn = this.container.getByRole('button', { name: /Back/i });
  }

  /** @param {string} label */
  _field(label) {
    return this.container
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: label }) });
  }

  async waitForOpen() {
    await this.page.waitForURL(/\/duc-library\/duc\//, { timeout: 10_000 });
    await expect(this.nameInput).toBeVisible();
  }

  async cancel() {
    await this.cancelBtn.click();
  }

  async waitForClose() {
    await this.page.waitForURL((url) => url.pathname === '/duc-library', { timeout: 10_000 });
  }
}

module.exports = { DucEditPage };
