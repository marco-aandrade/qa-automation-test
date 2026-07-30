// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Asset Item page (/asset-items) — the SIEM asset
 * taxonomy screen (type / vendor / family / technology + support coverage).
 *
 * Read-only: no header actions besides Refresh, no row-level actions, no
 * create/edit form. Table columns (DOM order): Asset Type(0) Vendor(1)
 * Family(2) Technology(3) Parser/Norm(4, Tag "{score}: {label}") Reports(5,
 * Tag) DUC & Detections(6, Tag) Stage(7) Support(8, colored Tag + tooltip
 * "Support score") Created(9).
 *
 * The Praxis Gherkin doc (assets_and_devices.feature) describes this
 * backend surface as returning "asset-item level detail: components,
 * licenses, configurations" — that does NOT match what this screen
 * actually renders (a taxonomy/coverage view, not per-asset components/
 * licenses). Confirmed via a live crawl: the real "components, licenses,
 * configurations" concept lives under a different, unrelated backend
 * surface (GET /assets/items) that this page doesn't call. Treat the
 * Gherkin doc's data-shape description as stale for this specific screen.
 *
 * Gating — the strictest of any Praxis screen crawled so far: nav-hidden
 * for non-vijilan tiers (client-side, same as DUC Templates) AND
 * double-gated on the backend (both the router's own
 * require_vijilan_global dependency and the parent router's
 * require_vijilan_user), returning a hard 403 ("Vijilan view — restricted
 * to Vijilan users") for any non-vijilan-internal caller. Unlike DUC
 * Templates, this was independently confirmed by reading the backend route
 * definitions directly, not inferred.
 */
class AssetItemsPage {
  static URL = '/asset-items';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.searchInput = page.getByPlaceholder('Search type / vendor / family / technology');

    this.assetTypeFilter = page.locator('.ant-select').filter({
      has: page.locator('.ant-select-selection-placeholder', { hasText: /^Asset Type$/ }),
    });
    this.vendorFilter = page.locator('.ant-select').filter({
      has: page.locator('.ant-select-selection-placeholder', { hasText: /^Vendor$/ }),
    });
    this.familyFilter = page.locator('.ant-select').filter({
      has: page.locator('.ant-select-selection-placeholder', { hasText: /^Family$/ }),
    });
    this.technologyFilter = page.locator('.ant-select').filter({
      has: page.locator('.ant-select-selection-placeholder', { hasText: /^Technology$/ }),
    });
    this.supportLevelFilter = page.locator('.ant-select').filter({
      has: page.locator('.ant-select-selection-placeholder', { hasText: /Support level/ }),
    });

    this.refreshBtn = page.getByRole('button', { name: /Refresh/ });

    this.table   = page.locator('.ant-table-wrapper');
    this.spinner = page.locator('.ant-spin-spinning');

    // Title also appears in the breadcrumb ("Operations / SIEM / Asset
    // Item"); the page heading is the last exact-text match in DOM order,
    // same reasoning as ConnectorsPage.pageTitle.
    this.pageTitle = page.getByText('Asset Item', { exact: true }).last();

    /** Sidebar nav link — may render as an anchor (Next Link) or plain text depending on the Menu implementation. */
    this.navLink = page.getByRole('link', { name: 'Asset Item' }).or(page.getByText('Asset Item', { exact: true }));
  }

  // ── Navigation ──────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(AssetItemsPage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  // ── Filtering ───────────────────────────────────────────────────────────

  async search(term) {
    await this.searchInput.fill(term);
    await this.searchInput.press('Enter');
    await this.waitForLoad();
  }

  async clearSearch() {
    await this.searchInput.clear();
    await this.searchInput.press('Enter');
    await this.waitForLoad();
  }

  /**
   * Selects the first available option in a multi-select filter, without
   * assuming specific label text — the exact option vocabulary for these
   * filters wasn't confirmed against the live app. Returns the selected
   * option's label, or null if the filter has no options.
   * @param {import('@playwright/test').Locator} filter
   */
  async filterByFirstAvailable(filter) {
    await filter.click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    const option = dropdown.locator('.ant-select-item-option').first();
    const hasOption = await option.isVisible().catch(() => false);
    if (!hasOption) {
      await this.page.keyboard.press('Escape');
      return null;
    }
    const label = (await option.textContent()) ?? '';
    await option.click();
    await this.page.keyboard.press('Escape');
    await this.waitForLoad();
    return label.trim();
  }

  /** @param {import('@playwright/test').Locator} filter */
  async _clearSelect(filter) {
    const tagRemove = filter.locator('.ant-select-selection-item-remove');
    let count = await tagRemove.count();
    if (count > 0) {
      while (count > 0) {
        await tagRemove.first().click();
        count = await tagRemove.count();
      }
    } else {
      await filter.hover();
      await filter.locator('.ant-select-clear').click();
    }
    await this.waitForLoad();
  }

  async clearFilter(filter) { await this._clearSelect(filter); }

  // ── Table helpers ───────────────────────────────────────────────────────

  async getRowCount() {
    return this.page.locator('.ant-table-tbody .ant-table-row').count();
  }

  // ── Header actions ──────────────────────────────────────────────────────

  async refresh() {
    await this.refreshBtn.click();
    await this.waitForLoad();
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }

  async expectNoResults() {
    // The empty-state node can commit slightly after the spinner hides
    // (waitForLoad only guarantees the spinner is gone, not that the
    // table's re-render has painted yet), so give this a longer window
    // than the default expect timeout instead of racing it.
    await expect(this.page.locator('.ant-empty')).toBeVisible({ timeout: 20_000 });
  }
}

module.exports = { AssetItemsPage };
