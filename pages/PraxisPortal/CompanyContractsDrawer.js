// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the "View contracts" drawer opened from a Companies
 * row (width 820, ProfileOutlined tooltip "View contracts"). Backed by
 * GET /api/v1/portal/companies/{id}/products — the one part of the richer
 * legacy company/contract concept (docs/features/backend/
 * companiesEndpoint.feature) that survived into this Praxis frontend;
 * assets, request-cancel, switch-to-auto-renew, and add-product-term did
 * NOT carry over anywhere in this app.
 *
 * Contract table columns: Term, Auto-renew (Yes/No Tag), Price, Expires.
 * Read-only — no edit/cancel/renew actions exist here.
 */
class CompanyContractsDrawer {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.drawer = page.locator('.ant-drawer-content');
    this.table  = this.drawer.locator('.ant-table-wrapper');
    this.closeBtn = this.drawer.locator('.ant-drawer-close');
  }

  async waitForOpen() {
    await expect(this.drawer).toBeVisible();
  }

  async waitForClose() {
    await expect(this.drawer).not.toBeVisible({ timeout: 10_000 });
  }

  async getContractCount() {
    return this.drawer.locator('.ant-table-tbody .ant-table-row').count();
  }

  async close() {
    await this.closeBtn.click();
  }
}

module.exports = { CompanyContractsDrawer };
