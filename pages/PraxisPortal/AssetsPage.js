// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Assets list page (/assets).
 *
 * Table columns (DOM order): Subscriber(0) Asset(1) Type(2) Vendor(3)
 * Family(4) Status(5) Volume(6) Activated(7) Updated(8) Actions(9).
 * "Asset" renders the code-styled `asset_info_source` plus hostname/IP.
 *
 * Filters are plain (non-virtualized) Ant Design Selects: Status/Type/Vendor
 * are multi-select, Subscriber is a single `showSearch` select with
 * client-side filtering — unlike Connectors/Credentials' Type selects, no
 * search-then-click-first workaround is needed here.
 *
 * No "New asset" / "Import" button exists on this page (despite the legacy
 * Partner Portal Gherkin describing both) — Assets only offers Discover,
 * Bulk Action, Export CSV, and Refresh. Import lives on the Devices page
 * instead (see DevicesPage.js).
 */
class AssetsPage {
  static URL = '/assets';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.searchInput = page.getByPlaceholder('Search hostname / IP / info source');

    // Status/Type/Vendor/Subscriber have no stable class/testid. They used
    // to be located by their `.ant-select-selection-placeholder` text, but
    // that placeholder disappears the moment a value is selected -- and
    // Status in particular frequently arrives pre-selected with several
    // statuses by default on page load, so that locator could fail before
    // any interaction ever happened. Confirmed live: the toolbar (the flex
    // row holding [search, Status, Type, Vendor, Subscriber] -- 3 DOM levels
    // above the search input) always contains exactly these 4 selects in
    // this fixed order, regardless of selection state, so position is a
    // stable anchor. Same underlying issue as the fix applied to CriblPage's
    // Status filter.
    this.filterToolbar = this.searchInput.locator('xpath=../../..');
    this.statusFilter     = this.filterToolbar.locator('.ant-select').nth(0);
    this.typeFilter       = this.filterToolbar.locator('.ant-select').nth(1);
    this.vendorFilter     = this.filterToolbar.locator('.ant-select').nth(2);
    this.subscriberFilter = this.filterToolbar.locator('.ant-select').nth(3);

    this.refreshBtn     = page.getByRole('button', { name: /Refresh/ });
    this.discoverBtn    = page.getByRole('button', { name: 'Discover' });
    this.bulkActionBtn  = page.getByRole('button', { name: /Bulk Action/ });
    this.exportCsvBtn   = page.getByRole('button', { name: /Export CSV/ });

    this.table    = page.locator('.ant-table-wrapper');
    this.spinner  = page.locator('.ant-spin-spinning');

    /** Stat cards row: New, Discovered, Awaiting Activation, Activated, Awaiting Removal, Unmanaged, Not Found, Removed — plain Cards, not clickable filters. */
    this.statCards = page.locator('.ant-card');
  }

  // ── Navigation ──────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(AssetsPage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.searchInput).toBeVisible();
    await this.waitForTableLoad();
  }

  async waitForTableLoad() {
    // Confirmed live: right after triggering a filter/search/clear action
    // there's a short window (tens of ms) before the spinner actually
    // mounts while the new fetch is in flight. Asserting only "not visible"
    // can pass instantly during that window (the spinner hasn't appeared
    // yet, so it's trivially "not visible"), letting callers read the table
    // before the real reload finishes and still-stale (filtered) rows are
    // showing. Wait for the spinner to appear first (tolerating it not
    // appearing at all for very fast responses), then wait for it to clear.
    await this.spinner.waitFor({ state: 'visible', timeout: 2_000 }).catch(() => {});
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  // ── Filtering ───────────────────────────────────────────────────────────

  async search(term) {
    await this.searchInput.fill(term);
    await this.searchInput.press('Enter');
    await this.waitForTableLoad();
  }

  async clearSearch() {
    await this.searchInput.clear();
    await this.searchInput.press('Enter');
    await this.waitForTableLoad();
  }

  /**
   * Opens a filter's dropdown by clicking its always-present search input
   * rather than the `.ant-select` container -- once options are selected
   * they fill the container with tags/overflow badges, and Playwright's
   * default click-center can land on a tag/clear-icon dead zone instead of
   * opening the dropdown (same fix as CriblPage.filterByStatus()).
   * @param {import('@playwright/test').Locator} filter
   */
  async _openDropdown(filter) {
    await filter.locator('.ant-select-selection-search-input').click();
  }

  /** @param {import('@playwright/test').Locator} filter @param {...string} labels */
  async _selectMulti(filter, labels) {
    await this._openDropdown(filter);
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    for (const label of labels) {
      await dropdown.getByTitle(label).click();
    }
    await this.page.keyboard.press('Escape');
    await this.waitForTableLoad();
  }

  /** @param {...string} labels */
  async filterByStatus(...labels) {
    await this._selectMulti(this.statusFilter, labels);
  }

  /** @param {...string} labels */
  async filterByType(...labels) {
    await this._selectMulti(this.typeFilter, labels);
  }

  /** @param {...string} labels */
  async filterByVendor(...labels) {
    await this._selectMulti(this.vendorFilter, labels);
  }

  /** @param {string} name */
  async filterBySubscriber(name) {
    await this._openDropdown(this.subscriberFilter);
    await this.page.locator('.ant-select-dropdown:visible').getByTitle(name).click();
    await this.waitForTableLoad();
  }

  /**
   * Clears a filter via its single "clear all" (x) control rather than
   * removing tags one at a time. Confirmed live: repeatedly clicking
   * `.ant-select-selection-item-remove` for a multi-select with several
   * pre-selected tags is flaky -- each removal reflows the tag overflow
   * layout, and the next remove icon's click point can end up covered by
   * the `.ant-select-selection-overflow` wrapper ("intercepts pointer
   * events"), timing out the click. All four filters have `allowClear`
   * enabled, so the (x) button clears every selected value in one action
   * regardless of select mode (single or multi) or how many tags are
   * selected.
   * @param {import('@playwright/test').Locator} filter
   */
  async _clearSelect(filter) {
    const clearBtn = filter.locator('.ant-select-clear');
    if (await clearBtn.count() === 0) return; // nothing selected, nothing to clear
    await filter.hover();
    await clearBtn.click();
    await this.waitForTableLoad();
  }

  async clearStatusFilter()     { await this._clearSelect(this.statusFilter); }
  async clearTypeFilter()       { await this._clearSelect(this.typeFilter); }
  async clearVendorFilter()     { await this._clearSelect(this.vendorFilter); }
  async clearSubscriberFilter() { await this._clearSelect(this.subscriberFilter); }

  /**
   * Selects the first available option in a (Status/Type/Vendor) multi-
   * select filter, without assuming specific label text — the exact option
   * vocabulary for these filters wasn't confirmed against the live app
   * (only the stat cards' keys were, which may not match 1:1). Returns the
   * selected option's label, or null if the filter has no options.
   * @param {import('@playwright/test').Locator} filter
   */
  async filterByFirstAvailable(filter) {
    await this._openDropdown(filter);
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
    await this.waitForTableLoad();
    return label.trim();
  }

  // ── Table helpers ───────────────────────────────────────────────────────

  async getRowCount() {
    return this.page.locator('.ant-table-tbody .ant-table-row').count();
  }

  /**
   * Total asset count across all pages — reads the pagination "total" text,
   * falling back to the on-page row count when pagination isn't rendered.
   */
  async getTotalCount() {
    const totalText = this.page.locator('.ant-pagination-total-text');
    if (await totalText.count() === 0 || !(await totalText.isVisible())) {
      return this.getRowCount();
    }
    const text = (await totalText.textContent()) ?? '';
    const match = text.replace(/,/g, '').match(/\d+/);
    return match ? parseInt(match[0], 10) : await this.getRowCount();
  }

  /**
   * Returns the table row whose text contains assetInfoSource (or hostname/IP).
   * @param {string} assetInfoSource
   * @returns {import('@playwright/test').Locator}
   */
  row(assetInfoSource) {
    return this.page
      .locator('.ant-table-tbody .ant-table-row')
      .filter({ hasText: assetInfoSource });
  }

  /**
   * Returns the Status column's tag text.
   *
   * Confirmed live: a row can render more than one `.ant-tag` (Status *and*
   * Volume, e.g. green "Activated" + blue "medium") — an unqualified
   * `.ant-tag` locator resolves to 2+ elements and throws a strict-mode
   * violation on `.textContent()`. DOM order always puts Status before
   * Volume, so `.first()` reliably targets the Status tag.
   * @param {string} assetInfoSource
   */
  async getStatus(assetInfoSource) {
    return (await this.row(assetInfoSource).locator('.ant-tag').first().textContent()) ?? '';
  }

  // ── Row selection (bulk) ────────────────────────────────────────────────

  /** @param {string} assetInfoSource */
  rowCheckbox(assetInfoSource) {
    return this.row(assetInfoSource).locator('.ant-checkbox-input');
  }

  get selectAllCheckbox() {
    return this.table.locator('thead .ant-checkbox-input');
  }

  /** @param {string} assetInfoSource */
  async selectRow(assetInfoSource) {
    await this.rowCheckbox(assetInfoSource).check();
  }

  // ── Row actions ─────────────────────────────────────────────────────────

  /** Tooltip "View / Edit" — icon-only button, navigates to /assets/{id}. */
  viewButton(assetInfoSource) {
    return this.row(assetInfoSource)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="eye"]') });
  }

  /** @param {string} assetInfoSource */
  async openAsset(assetInfoSource) {
    await this.viewButton(assetInfoSource).click();
    await this.page.waitForURL(/\/assets\/[^/]+$/);
  }

  /** Tooltip "Check Events (last 1h)" — icon-only button, navigates to /assets/{id}/events. */
  checkEventsButton(assetInfoSource) {
    return this.row(assetInfoSource)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="thunderbolt"]') });
  }

  /** @param {string} assetInfoSource */
  async clickCheckEvents(assetInfoSource) {
    await this.checkEventsButton(assetInfoSource).click();
    await this.page.waitForURL(/\/events$/);
  }

  /** Danger delete icon — disabled when status is already "removed". */
  removeButton(assetInfoSource) {
    return this.row(assetInfoSource)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="delete"]') });
  }

  /** @param {string} assetInfoSource */
  async clickRemove(assetInfoSource) {
    await this.removeButton(assetInfoSource).click();
  }

  get removePopconfirm() {
    return this.page.locator('.ant-popconfirm, .ant-popover').filter({ hasText: /Remove/i });
  }

  async confirmRemove() {
    await this.removePopconfirm.locator('.ant-btn-primary').click();
    await this.waitForTableLoad();
  }

  async cancelRemove() {
    await this.removePopconfirm.locator('.ant-btn:not(.ant-btn-primary)').click();
  }

  // ── Header actions ──────────────────────────────────────────────────────

  async refresh() {
    await this.refreshBtn.click();
    await this.waitForTableLoad();
  }

  async clickDiscover() {
    await this.discoverBtn.click();
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  async clickBulkAction() {
    await this.bulkActionBtn.click();
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  async clickExportCsv() {
    await this.exportCsvBtn.click();
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }

  /** @param {string} assetInfoSource */
  async expectRowVisible(assetInfoSource) {
    await expect(this.row(assetInfoSource)).toBeVisible();
  }

  async expectNoResults() {
    await expect(this.page.locator('.ant-empty')).toBeVisible();
  }
}

module.exports = { AssetsPage };
