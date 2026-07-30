// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the DUC "History" modal, titled
 * `History — ${duc.name}`. Read-only audit list — columns When/Name/Status/
 * By. Unlike the legacy Partner Portal docs, there is no required "comment"
 * on create/edit/remove and no comment column here; this is a pure
 * status-transition audit trail.
 */
class DucHistoryModal {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.modal = page.locator('.ant-modal').filter({ hasText: /^History/ });
    this.title = this.modal.locator('.ant-modal-title');
    this.table = this.modal.locator('.ant-table-wrapper');
    this.closeBtn = this.modal.locator('.ant-modal-footer .ant-btn, .ant-modal-close');
  }

  /** @param {string} [ducName] */
  async waitForOpen(ducName) {
    await expect(this.modal).toBeVisible();
    if (ducName) {
      await expect(this.title).toContainText(`History — ${ducName}`);
    }
  }

  async waitForClose() {
    await expect(this.modal).not.toBeVisible({ timeout: 10_000 });
  }

  async getRowCount() {
    return this.modal.locator('.ant-table-tbody .ant-table-row').count();
  }

  async close() {
    await this.modal.locator('.ant-modal-close').click();
  }
}

module.exports = { DucHistoryModal };
