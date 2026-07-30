// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the DUC Library page (/duc-library).
 *
 * DUC (Detection Use Case) table columns: Detection Use Case (name +
 * DucStatusChip), Category, Sev/Pri, Detections (count Tag), Updated. Each
 * row expands (Ant Table `expandable`) into a nested Detection table:
 * Detection (name + status chip), Sync, Vendor & Family (Technology),
 * Notify, Updated, Actions.
 *
 * Backend note: this screen has NO tier gating at all (portal_detection_use_
 * cases.py has no require_vijilan_global dependency) — DUCs are shared
 * across every tenant (assets_and_devices... no, cribl_and_ingestion.feature:
 * "Vijilan admin publishes a new DUC to all partners"), unlike DUC Templates
 * (/duc-templates, see DucTemplatesPage.js) which IS Vijilan-only.
 *
 * Legacy Partner Portal docs (docs/features/ui/PartnerPortal/DUC Library/*)
 * describe a much richer feature set that does NOT exist in this rewrite:
 * no standalone "info" popup (View and Edit both open the same
 * DetectionModal), no required "comment" on create/edit/remove, no "Query
 * Validation" checkbox (grouping criteria is a plain text field), and the
 * History popup is a read-only audit list, not a comment-gated workflow.
 * Tests are written against the real behavior, not the legacy docs.
 */
class DucLibraryPage {
  static URL = '/duc-library';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.searchInput = page.getByPlaceholder('Search DUC / detection');

    // Subscriber/Detection/Category/Vendor & Family/Technology/Status/Synced
    // have no stable class/testid. They used to be located by their
    // `.ant-select-selection-placeholder` text, but that placeholder
    // disappears the moment a value is selected -- and Status in particular
    // arrives pre-selected (e.g. Enabled/Disabled/+2 more) by default on
    // page load, so that locator could fail before any interaction ever
    // happened (confirmed live: `expect(statusFilter).toBeVisible()` never
    // resolves on page load because the placeholder text is never in the
    // DOM). Confirmed live: the toolbar (the `ant-space` row holding
    // [Subscriber, Detection, Category, Vendor & Family, Technology, Status,
    // Synced] -- 3 DOM levels above the search input) always contains
    // exactly these 7 selects in this fixed order, regardless of selection
    // state, so position is a stable anchor. Same underlying issue/fix as
    // AssetsPage.js / DevicesPage.js / CompaniesPage.js.
    this.filterToolbar = this.searchInput.locator('xpath=../../..');
    this.subscriberFilter   = this.filterToolbar.locator('.ant-select').nth(0);
    this.detectionFilter    = this.filterToolbar.locator('.ant-select').nth(1);
    this.categoryFilter     = this.filterToolbar.locator('.ant-select').nth(2);
    this.vendorFamilyFilter = this.filterToolbar.locator('.ant-select').nth(3);
    this.technologyFilter   = this.filterToolbar.locator('.ant-select').nth(4);
    this.statusFilter       = this.filterToolbar.locator('.ant-select').nth(5);
    this.syncedFilter       = this.filterToolbar.locator('.ant-select').nth(6);

    this.table   = page.locator('.ant-table-wrapper').first();
    this.spinner = page.locator('.ant-spin-spinning');
  }

  // ── Navigation ──────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(DucLibraryPage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.searchInput).toBeVisible();
    await this.waitForTableLoad();
  }

  async waitForTableLoad() {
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
   * opening the dropdown (same fix as AssetsPage._openDropdown()).
   * @param {import('@playwright/test').Locator} filter
   */
  async _openDropdown(filter) {
    await filter.locator('.ant-select-selection-search-input').click();
  }

  /**
   * Selects the first *unselected* option in a multi-select filter, without
   * assuming specific label text — the exact option vocabulary for these
   * filters (Category, Vendor & Family, Technology, Status, Synced) wasn't
   * confirmed against the live app. Returns the selected option's label, or
   * null if every option is already selected (or there are no options) in
   * this environment.
   *
   * Confirmed live: Status arrives on page load with a non-empty default
   * selection (backend request includes `status=enabled,disabled`, hiding
   * e.g. "Removed" by default) and its dropdown lists selected options
   * first. Picking `.first()` unconditionally used to grab an
   * already-selected option, which *deselects* it instead of narrowing the
   * results -- the opposite of what this helper is supposed to do, and
   * exactly backwards from "narrows or maintains row count". Filtering to
   * `:not([aria-selected="true"])` picks a genuinely new value regardless of
   * whether the filter started empty or pre-populated.
   *
   * Also waits (bounded) for an actual option to render before deciding
   * there are none -- the dropdown container itself becomes visible before
   * Ant's internal `rc-virtual-list` finishes painting its rows, so a
   * single immediate `isVisible()` check right after the container appears
   * can race that inner render and report "no options" even when some
   * exist a beat later (confirmed live: reproduced this exact race against
   * the Status filter). Waiting on the option locator itself (rather than
   * the dropdown container) waits for that inner content directly.
   * @param {import('@playwright/test').Locator} filter
   */
  async filterByFirstAvailable(filter) {
    await this._openDropdown(filter);
    const dropdown = this.page.locator('.ant-select-dropdown:visible').last();
    const option = dropdown.locator('.ant-select-item-option:not([aria-selected="true"])').first();
    const hasOption = await option
      .waitFor({ state: 'visible', timeout: 3_000 })
      .then(() => true)
      .catch(() => false);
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

  /**
   * Deselects exactly the option identified by `label` in a multi-select
   * filter (re-opens the dropdown and clicks it — Ant Design toggles a
   * selected option off on click), leaving every other selection untouched.
   *
   * Deliberately NOT implemented via the "clear all" (x) control: Status
   * arrives with a non-empty default selection on page load (see
   * filterByFirstAvailable's docs), so "clear all" wipes out that default
   * too and leaves more rows visible than the original (default-filtered)
   * view — breaking the "clearing restores the original row count"
   * assumption for any filter with a live default. Toggling off only the
   * one option this test added is correct regardless of what else was
   * selected beforehand.
   * @param {import('@playwright/test').Locator} filter
   * @param {string} label
   */
  async deselectOption(filter, label) {
    await this._openDropdown(filter);
    const dropdown = this.page.locator('.ant-select-dropdown:visible').last();
    await dropdown.waitFor({ state: 'visible' }).catch(() => {});
    await dropdown.locator('.ant-select-item-option', { hasText: label }).first().click();
    await this.page.keyboard.press('Escape');
    await this.waitForTableLoad();
  }

  /**
   * Clears a filter via its single "clear all" (x) control rather than
   * removing tags one at a time -- confirmed live this is reliable even
   * when the filter arrived pre-selected (e.g. Status) or after
   * filterByFirstAvailable just picked an option, both of which make the
   * placeholder-text-based locator disappear. All filters have `allowClear`
   * enabled. Same fix as AssetsPage._clearSelect().
   *
   * Only use this when the goal really is "empty the filter completely"
   * (e.g. the Subscriber/Synced smoke checks below, which don't assert a
   * specific resulting row count) -- for asserting a row count returns to
   * its pre-filter baseline, prefer deselectOption() (see its docs for why).
   * @param {import('@playwright/test').Locator} filter
   */
  async _clearSelect(filter) {
    const clearBtn = filter.locator('.ant-select-clear');
    if (await clearBtn.count() === 0) return; // nothing selected, nothing to clear
    await filter.hover();
    await clearBtn.click();
    await this.waitForTableLoad();
  }

  async clearFilter(filter) { await this._clearSelect(filter); }

  // ── DUC table helpers ───────────────────────────────────────────────────

  async getRowCount() {
    return this.page.locator('.ant-table-tbody > tr.ant-table-row').count();
  }

  /**
   * Returns the DUC row whose text contains ducName.
   * @param {string} ducName
   * @returns {import('@playwright/test').Locator}
   */
  row(ducName) {
    return this.page
      .locator('.ant-table-tbody > tr.ant-table-row')
      .filter({ hasText: ducName });
  }

  /** @param {string} ducName */
  async expandDuc(ducName) {
    await this.row(ducName).locator('.ant-table-row-expand-icon').click();
  }

  // ── DUC row actions ─────────────────────────────────────────────────────

  /** @param {string} ducName */
  addDetectionButton(ducName) {
    return this.row(ducName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="plus"]') });
  }

  /** @param {string} ducName */
  async clickAddDetection(ducName) {
    await this.addDetectionButton(ducName).click();
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  /** @param {string} ducName */
  historyButton(ducName) {
    return this.row(ducName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="history"]') });
  }

  /** @param {string} ducName */
  async clickHistory(ducName) {
    await this.historyButton(ducName).click();
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  /** @param {string} ducName */
  editButton(ducName) {
    return this.row(ducName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="edit"]') });
  }

  /**
   * Confirmed live: Edit no longer opens an `.ant-modal-content` in place --
   * it navigates to the dedicated /duc-library/duc/:id route (see
   * DucEditPage.js). Waiting on the URL rather than a modal avoids the
   * 10s timeout this used to hit unconditionally.
   * @param {string} ducName
   */
  async clickEdit(ducName) {
    await this.editButton(ducName).click();
    await this.page.waitForURL(/\/duc-library\/duc\//, { timeout: 10_000 });
  }

  /** @param {string} ducName */
  removeButton(ducName) {
    return this.row(ducName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="delete"]') });
  }

  /** @param {string} ducName */
  async clickRemove(ducName) {
    await this.removeButton(ducName).click();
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

  // ── Nested Detection table ──────────────────────────────────────────────

  /**
   * Returns the Detection row whose text contains detectionName, within
   * whichever DUC row is currently expanded.
   * @param {string} detectionName
   * @returns {import('@playwright/test').Locator}
   */
  detectionRow(detectionName) {
    return this.page
      .locator('.ant-table-expanded-row .ant-table-tbody .ant-table-row')
      .filter({ hasText: detectionName });
  }

  /**
   * Confirmed live: the per-detection select checkbox in the expanded
   * nested table is now rendered as a plain `<input type="checkbox">`, not
   * wrapped in AntD's `.ant-checkbox` component (unlike the "Select all"
   * checkbox on the DUC edit page's detections list) -- `.ant-checkbox-input`
   * never matches here.
   * @param {string} detectionName
   */
  detectionCheckbox(detectionName) {
    return this.detectionRow(detectionName).locator('input[type="checkbox"]');
  }

  /** @param {string} detectionName */
  async selectDetection(detectionName) {
    await this.detectionCheckbox(detectionName).check();
  }

  /** View and Edit both open the same DetectionModal in this app. */
  detectionViewButton(detectionName) {
    return this.detectionRow(detectionName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="eye"]') });
  }

  detectionEditButton(detectionName) {
    return this.detectionRow(detectionName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="edit"]') });
  }

  detectionSyncButton(detectionName) {
    return this.detectionRow(detectionName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="sync"]') });
  }

  detectionRemoveButton(detectionName) {
    return this.detectionRow(detectionName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="delete"]') });
  }

  /**
   * Confirmed live: like clickEdit() above, View no longer opens an
   * `.ant-modal-content` -- it navigates to /duc-library/detection/:id (see
   * DetectionEditPage.js).
   * @param {string} detectionName
   */
  async clickViewDetection(detectionName) {
    await this.detectionViewButton(detectionName).click();
    await this.page.waitForURL(/\/duc-library\/detection\//, { timeout: 10_000 });
  }

  /** @param {string} detectionName */
  async clickEditDetection(detectionName) {
    await this.detectionEditButton(detectionName).click();
    await this.page.waitForURL(/\/duc-library\/detection\//, { timeout: 10_000 });
  }

  /** @param {string} detectionName */
  async clickSyncDetection(detectionName) {
    await this.detectionSyncButton(detectionName).click();
  }

  /** @param {string} detectionName */
  async clickRemoveDetection(detectionName) {
    await this.detectionRemoveButton(detectionName).click();
  }

  // ── Header actions ──────────────────────────────────────────────────────

  get bulkPolicyBtn() {
    return this.page.getByRole('button', { name: /Bulk Polic/i });
  }

  async clickBulkPolicy() {
    await this.bulkPolicyBtn.click();
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }

  /** @param {string} ducName */
  async expectRowVisible(ducName) {
    await expect(this.row(ducName)).toBeVisible();
  }

  async expectNoResults() {
    await expect(this.page.locator('.ant-empty')).toBeVisible();
  }
}

module.exports = { DucLibraryPage };
