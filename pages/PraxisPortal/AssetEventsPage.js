// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Asset Events page (/assets/{id}/events).
 *
 * A dedicated route (not a tab/drawer on the detail page). Internal table
 * structure wasn't confirmed against the live app beyond its existence —
 * kept intentionally light: load, refresh, and back navigation only. The
 * legacy Partner Portal Gherkin (Assets-Page-VijilanView.feature) describes
 * a Refresh button that resets the time window to "now" and "1h before now"
 * — not confirmed for this Praxis screen, so not asserted here beyond the
 * button existing and the page reloading.
 */
class AssetEventsPage {
  static URL = '/assets';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.backBtn    = page.getByRole('button', { name: /^Back$/i });
    this.refreshBtn = page.getByRole('button', { name: /Refresh/i });
    this.table      = page.locator('.ant-table-wrapper');
    this.spinner    = page.locator('.ant-spin-spinning');
  }

  /** @param {string | number} assetId */
  async goto(assetId) {
    await this.page.goto(`${AssetEventsPage.URL}/${assetId}/events`);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  async back() {
    await this.backBtn.click();
  }

  async refresh() {
    await this.refreshBtn.click();
    await this.waitForLoad();
  }

  async expectVisible() {
    await expect(this.page).toHaveURL(/\/events$/);
  }
}

module.exports = { AssetEventsPage };
