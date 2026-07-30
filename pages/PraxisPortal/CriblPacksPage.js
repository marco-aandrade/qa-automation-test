// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Cribl Packs catalog page (/cribl/packs).
 *
 * Table columns (DOM order): ID, Name, Version, Description, Tags.
 *
 * NOTE: the backing feature doc (cribl_and_ingestion.feature) describes a
 * business rule that the "templateMSP01" base pack can never be mutated —
 * no UI affordance for editing/mutating a pack (lock icon, disabled row,
 * etc.) was found when this POM was authored, so that rule isn't asserted
 * here. Add coverage once the mutation entry point (if any) is confirmed.
 */
class CriblPacksPage {
  static URL = '/cribl/packs';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.table       = page.locator('.ant-table-wrapper');
    this.spinner     = page.locator('.ant-spin-spinning');
    // Client-side filter — filters the already-fetched `packs` array
    // synchronously on every keystroke (app/cribl/packs/page.tsx), no
    // debounce and no server round-trip.
    this.searchInput = page.getByPlaceholder('Search packs');
    this.emptyState  = page.locator('.ant-empty');
  }

  async goto() {
    await this.page.goto(CriblPacksPage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.table).toBeVisible();
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  /**
   * Returns the table row whose text contains packName.
   * @param {string} packName
   */
  row(packName) {
    return this.page
      .locator('.ant-table-tbody .ant-table-row')
      .filter({ hasText: packName });
  }

  async getRowCount() {
    return this.page.locator('.ant-table-tbody .ant-table-row').count();
  }

  /** @param {string} term */
  async search(term) {
    await this.searchInput.fill(term);
  }

  async clearSearch() {
    await this.searchInput.clear();
  }

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }

  /** @param {string} packName */
  async expectRowVisible(packName) {
    await expect(this.row(packName)).toBeVisible();
  }

  /**
   * Confirms the "templateMSP01 cannot be mutated" business rule
   * (cribl_and_ingestion.feature) the only way observable from this UI:
   * the Packs table renders NO actions column at all (columns are
   * ID/Name/Version/Description/Tags only, per PacksPage.tsx) — so there
   * is no edit/delete affordance for ANY pack, template or otherwise.
   * @param {string} packName
   */
  async expectNoMutationControls(packName) {
    await expect(this.row(packName).locator('button')).toHaveCount(0);
  }
}

module.exports = { CriblPacksPage };
