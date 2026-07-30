// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Report Catalog page (/reports/catalog) — this
 * IS the real "report template catalog" the Gherkin doc describes (GET
 * /api/v1/portal/reports, aliased through /api/v1/portal/reports/catalog).
 * Per the backend source's own comment, this is the same portal-bridge
 * concept the doc separately calls "Portal bridge reports" — one feature,
 * not two.
 *
 * Table columns (DOM order): Template(0, title + description) Source(1,
 * Tag: SIEM/Humio/logscale) Category(2) Max window(3) Retention(4)
 * Compliance(5) Actions(6, "Run Now").
 */
class ReportCatalogPage {
  static URL = '/reports/catalog';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.table = page.locator('.ant-table-wrapper');
    this.spinner = page.locator('.ant-spin-spinning');
  }

  async goto() {
    await this.page.goto(ReportCatalogPage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.table).toBeVisible();
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  async getRowCount() {
    return this.page.locator('.ant-table-tbody .ant-table-row').count();
  }

  /**
   * Returns the row whose text contains templateTitle.
   * @param {string} templateTitle
   * @returns {import('@playwright/test').Locator}
   */
  row(templateTitle) {
    return this.page
      .locator('.ant-table-tbody .ant-table-row')
      .filter({ hasText: templateTitle });
  }

  /** @param {string} templateTitle */
  runNowButton(templateTitle) {
    return this.row(templateTitle).getByRole('button', { name: /Run Now/i });
  }

  /** @param {string} templateTitle */
  async clickRunNow(templateTitle) {
    await this.runNowButton(templateTitle).click();
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }

  /** @param {string} templateTitle */
  async expectRowVisible(templateTitle) {
    await expect(this.row(templateTitle)).toBeVisible();
  }
}

module.exports = { ReportCatalogPage };
