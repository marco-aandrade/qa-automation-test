// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Report Manager page (/reports/catalog/manager)
 * — template management, labeled "Manager (admin)" in the nav.
 *
 * Gating is unusual compared to other Vijilan-only Praxis screens (DUC
 * Templates, Asset Item): there is NO `tier === "vijilan"` check inside
 * this page's own component code, and no hardcoded client-side block —
 * the page always renders and calls the API; a non-vijilan caller gets a
 * 403 from the external Portal service (PraxisReportController::
 * assertVijilanOnly), which this component explicitly catches and renders
 * as a `forbidden` state: an Alert with message "Vijilan-admin only". Only
 * the sidebar nav ITEM is tier-gated client-side (tier === "vijilan" in
 * AppShell.tsx) — a Partner-tier user navigating here directly is expected
 * to see that confirmed forbidden Alert, not an empty/ambiguous state.
 *
 * Table columns (DOM order): Template(0) Source(1) Status(2, "enabled"/
 * "disabled" Tag) Max window(3) Retention(4) Updated(5) Actions(6, Edit +
 * Delete).
 */
class ReportManagerPage {
  static URL = '/reports/catalog/manager';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.newTemplateBtn = page.getByRole('button', { name: 'New Template' });
    this.table   = page.locator('.ant-table-wrapper');
    this.spinner = page.locator('.ant-spin-spinning');

    /** Rendered instead of the table when the Portal 403s a non-vijilan caller. */
    this.forbiddenAlert = page.locator('.ant-alert').filter({ hasText: 'Vijilan-admin only' });

    /** Sidebar nav link — may render as an anchor (Next Link) or plain text depending on the Menu implementation. */
    this.navLink = page.getByRole('link', { name: 'Manager (admin)' }).or(page.getByText('Manager (admin)', { exact: true }));
  }

  async goto() {
    await this.page.goto(ReportManagerPage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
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
  editButton(templateTitle) {
    return this.row(templateTitle)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="edit"]') });
  }

  /** @param {string} templateTitle */
  removeButton(templateTitle) {
    return this.row(templateTitle)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="delete"]') });
  }

  /** @param {string} templateTitle */
  async clickEdit(templateTitle) {
    await this.editButton(templateTitle).click();
  }

  /** @param {string} templateTitle */
  async clickRemove(templateTitle) {
    await this.removeButton(templateTitle).click();
  }

  /** Confirmed exact JSX: <Popconfirm title={`Delete template #${id}?`} description="This will hide it from all users. Existing results remain." okText="Delete" danger>. */
  get removePopconfirm() {
    return this.page.locator('.ant-popconfirm, .ant-popover').filter({ hasText: /Delete template #\d+\?/ });
  }

  async confirmRemove() {
    await this.removePopconfirm.getByRole('button', { name: 'Delete' }).click();
    await this.waitForLoad();
  }

  async cancelRemove() {
    await this.removePopconfirm.getByRole('button', { name: 'Cancel' }).click();
  }

  async clickNewTemplate() {
    await this.newTemplateBtn.click();
    await this.page.waitForURL(/\/manager\/new$/);
  }

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }

  /** @param {string} templateTitle */
  async expectRowVisible(templateTitle) {
    await expect(this.row(templateTitle)).toBeVisible();
  }

  async expectForbidden() {
    await expect(this.forbiddenAlert).toBeVisible();
  }
}

module.exports = { ReportManagerPage };
