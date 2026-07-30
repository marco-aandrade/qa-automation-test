// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Devices list page (/devices).
 *
 * Separate screen from Assets (its own route, own nav entry) — mirrors
 * Assets' filter layout (Status/Type/Vendor multi-select + Subscriber
 * single searchable select) but has a different toolbar: Refresh, Import
 * CSV, New Device. No Discover, Bulk Action, or Export CSV here, and no
 * detail page for a single device — only the list plus a create/edit modal.
 *
 * Table columns (DOM order): Device(0) IP Address(1) Type(2) Vendor(3)
 * Model(4) Collector(5) Status(6) Actions(7). "Device" renders the device
 * name plus company/partner; "Collector" shows a Tag only when
 * `is_collector` is true.
 */
class DevicesPage {
  static URL = '/devices';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.searchInput = page.getByPlaceholder('Search name / IP / serial');

    // Status/Type/Vendor/Subscriber have no stable class/testid. They used
    // to be located by their `.ant-select-selection-placeholder` text, but
    // that placeholder disappears the moment a value is selected -- and on
    // AssetsPage, Status frequently arrives pre-selected by default on page
    // load, so that locator could fail before any interaction ever
    // happened. Confirmed live: the toolbar (the flex row holding [search,
    // Status, Type, Vendor, Subscriber] -- 3 DOM levels above the search
    // input) always contains exactly these 4 selects in this fixed order,
    // regardless of selection state, so position is a stable anchor. Same
    // underlying issue as the fix applied to CriblPage's Status filter.
    this.filterToolbar = this.searchInput.locator('xpath=../../..');
    this.statusFilter     = this.filterToolbar.locator('.ant-select').nth(0);
    this.typeFilter       = this.filterToolbar.locator('.ant-select').nth(1);
    this.vendorFilter     = this.filterToolbar.locator('.ant-select').nth(2);
    this.subscriberFilter = this.filterToolbar.locator('.ant-select').nth(3);

    this.refreshBtn     = page.getByRole('button', { name: /Refresh/ });
    this.importCsvBtn   = page.getByRole('button', { name: /Import CSV/ });
    this.newDeviceBtn   = page.getByRole('button', { name: 'New Device' });

    this.table   = page.locator('.ant-table-wrapper');
    this.spinner = page.locator('.ant-spin-spinning');
  }

  // ── Navigation ──────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(DevicesPage.URL);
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

  /** @param {import('@playwright/test').Locator} filter @param {string[]} labels */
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
  async filterByStatus(...labels) { await this._selectMulti(this.statusFilter, labels); }
  /** @param {...string} labels */
  async filterByType(...labels) { await this._selectMulti(this.typeFilter, labels); }
  /** @param {...string} labels */
  async filterByVendor(...labels) { await this._selectMulti(this.vendorFilter, labels); }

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
   * select filter, without assuming specific label text — same rationale
   * as AssetsPage.filterByFirstAvailable(). Returns the selected option's
   * label, or null if the filter has no options.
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
   * Total device count across all pages — reads the pagination "total"
   * text, falling back to the on-page row count when pagination isn't
   * rendered.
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
   * Returns the table row whose text contains the device name (or IP/serial).
   * @param {string} deviceName
   * @returns {import('@playwright/test').Locator}
   */
  row(deviceName) {
    return this.page
      .locator('.ant-table-tbody .ant-table-row')
      .filter({ hasText: deviceName });
  }

  /** @param {string} deviceName */
  async getStatus(deviceName) {
    return (await this.row(deviceName).locator('.ant-tag').last().textContent()) ?? '';
  }

  // ── Row actions ─────────────────────────────────────────────────────────

  /** @param {string} deviceName */
  editButton(deviceName) {
    return this.row(deviceName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="edit"]') });
  }

  /** @param {string} deviceName */
  async clickEdit(deviceName) {
    await this.editButton(deviceName).click();
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  /** @param {string} deviceName */
  removeButton(deviceName) {
    return this.row(deviceName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="delete"]') });
  }

  /** @param {string} deviceName */
  async clickRemove(deviceName) {
    await this.removeButton(deviceName).click();
  }

  get removePopconfirm() {
    return this.page.locator('.ant-popconfirm, .ant-popover').filter({ hasText: /Remove this device/i });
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

  async clickImportCsv() {
    await this.importCsvBtn.click();
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  async clickNewDevice() {
    await this.newDeviceBtn.click();
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }

  /** @param {string} deviceName */
  async expectRowVisible(deviceName) {
    await expect(this.row(deviceName)).toBeVisible();
  }

  async expectNoResults() {
    await expect(this.page.locator('.ant-empty')).toBeVisible();
  }
}

module.exports = { DevicesPage };
