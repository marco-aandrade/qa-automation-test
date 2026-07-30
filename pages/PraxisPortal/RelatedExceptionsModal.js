// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the "Related exceptions" modal opened from an
 * Exceptions row (BranchesOutlined icon) — shows other exceptions for the
 * same detection. Exact title/column structure wasn't itemized during the
 * crawl beyond its existence and purpose — kept intentionally light.
 */
class RelatedExceptionsModal {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.modal = page.locator('.ant-modal-content');
    this.table = this.modal.locator('.ant-table-wrapper');
    this.closeBtn = this.modal.locator('.ant-modal-close');
  }

  async waitForOpen() {
    await expect(this.modal).toBeVisible();
  }

  async waitForClose() {
    await expect(this.modal).not.toBeVisible({ timeout: 10_000 });
  }

  async close() {
    await this.closeBtn.click();
  }
}

module.exports = { RelatedExceptionsModal };
