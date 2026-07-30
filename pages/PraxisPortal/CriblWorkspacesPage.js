// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Cribl Workspaces page (/cribl/workspaces).
 *
 * Table columns (DOM order): Workspace, Partner, Leader URL, Leader Version,
 * Workers, API Token, Actions (Promote / Update Packs).
 *
 * The Workers column renders a per-status summary as Ant Design Tags:
 * green "N online", red "N offline", cyan "N new".
 */
class CriblWorkspacesPage {
  static URL = '/cribl/workspaces';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.table   = page.locator('.ant-table-wrapper');
    this.spinner = page.locator('.ant-spin-spinning');
    // Server-side search — triggered on Enter (onPressEnter), not on every
    // keystroke (app/cribl/workspaces/page.tsx WorkspacesPage).
    this.searchInput = page.getByPlaceholder('Search workspace_id / url');
  }

  /** @param {string} term */
  async search(term) {
    await this.searchInput.fill(term);
    await this.searchInput.press('Enter');
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  async clearSearch() {
    await this.searchInput.clear();
    await this.searchInput.press('Enter');
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  async getRowCount() {
    return this.page.locator('.ant-table-tbody .ant-table-row').count();
  }

  /**
   * Total workspace count across all pages, read from the pagination
   * "showTotal" text ("N workspaces") rather than counting DOM rows —
   * the table paginates (default 50/page) so a DOM row count would
   * under-report once results span more than one page.
   */
  async getTotalCount() {
    const text = await this.page.locator('.ant-pagination-total-text').textContent();
    const match = text?.match(/[\d,]+/);
    return match ? Number(match[0].replace(/,/g, '')) : this.getRowCount();
  }

  async goto() {
    await this.page.goto(CriblWorkspacesPage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.table).toBeVisible();
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  /**
   * Returns the table row whose text contains workspaceLabel.
   * @param {string} workspaceLabel
   */
  row(workspaceLabel) {
    return this.page
      .locator('.ant-table-tbody .ant-table-row')
      .filter({ hasText: workspaceLabel });
  }

  /** @param {string} workspaceLabel */
  workersSummaryTags(workspaceLabel) {
    return this.row(workspaceLabel).locator('.ant-tag');
  }

  /** @param {string} workspaceLabel */
  async clickPromote(workspaceLabel) {
    await this.row(workspaceLabel).getByRole('button', { name: 'Promote' }).click();
  }

  /** @param {string} workspaceLabel */
  async clickUpdatePacks(workspaceLabel) {
    await this.row(workspaceLabel).getByRole('button', { name: 'Update Packs' }).click();
    await this.page.locator('.ant-drawer-content').waitFor({ state: 'visible' });
  }

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }

  /** @param {string} workspaceLabel */
  async expectRowVisible(workspaceLabel) {
    await expect(this.row(workspaceLabel)).toBeVisible();
  }
}

module.exports = { CriblWorkspacesPage };
