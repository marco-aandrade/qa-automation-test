// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object for the Detection view/edit screen (/duc-library/detection/:id).
 *
 * Confirmed live: both the "eye" (View) and "edit" (Edit) row actions on a
 * Detection now navigate to this same dedicated routed page (matching the
 * old DetectionModal's "View and Edit both open the same modal" behavior --
 * just page-based rather than modal-based now), rather than opening
 * DetectionModal.js's `.ant-modal`. Fields: Name, Query, Raw log query, Time
 * window (min), Notify every (min), Status, Grouping criteria, Exclusion
 * attributes, Asset items, plus "Save & stage sync" / Cancel buttons and a
 * top-right "Back" button. Cancel navigates back to /duc-library without
 * persisting any changes.
 */
class DetectionEditPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.container = page.locator('main');

    this.nameInput = this._field('Name').locator('input');
    this.saveBtn = this.container.getByRole('button', { name: /Save/i });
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
    await this.page.waitForURL(/\/duc-library\/detection\//, { timeout: 10_000 });
    await expect(this.nameInput).toBeVisible();
  }

  async cancel() {
    await this.cancelBtn.click();
  }

  async waitForClose() {
    await this.page.waitForURL((url) => url.pathname === '/duc-library', { timeout: 10_000 });
  }
}

module.exports = { DetectionEditPage };
