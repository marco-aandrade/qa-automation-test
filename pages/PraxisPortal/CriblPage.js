// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Cribl Workers list page (/cribl).
 *
 * Table columns (DOM order): Subscriber(0) Status(1) Worker(2) Workgroup(3)
 * Version(4) Created(5) Actions(6).
 *
 * Ant Design note: the Status filter select has no stable class/testid, so
 * (like ConnectorsPage) it's located relative to the search input's toolbar
 * rather than by placeholder text, which disappears once a value is picked.
 */
class CriblPage {
  static URL = '/cribl';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.searchInput = page.getByPlaceholder('Search worker name');

    // Toolbar = the flex row containing [search, Status].
    this.filterToolbar = this.searchInput.locator('xpath=../../..');
    this.statusFilter = this.filterToolbar.locator('.ant-select').first();

    this.refreshBtn        = page.getByRole('button', { name: 'Refresh' });
    this.newWorkerBtn      = page.getByRole('button', { name: 'New Worker' });
    this.promotePreProdBtn = page.getByRole('button', { name: 'Promote PreProd' });
    this.updatePacksBtn    = page.getByRole('button', { name: 'Update Packs' });
    this.exportBtn         = page.getByRole('button', { name: 'Export' });

    this.table   = page.locator('.ant-table-wrapper');
    this.spinner = page.locator('.ant-spin-spinning');

    // No data-testid and title element is a generic PageShell wrapper, not
    // confirmed to be a semantic heading — fall back to plain text match.
    this.pageTitle = page.getByRole('heading', { level: 1 }).or(page.getByText('Cribl', { exact: true }).last());
  }

  // ── Navigation ──────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(CriblPage.URL);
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
   * Valid labels: 'New' | 'Online' | 'Offline' | 'Removed'
   *
   * The Status control is an Ant Design multi-select ("tags" mode) that the
   * app pre-selects with several statuses by default (confirmed live: New +
   * Online + Offline checked on page load). Once any tags are selected they
   * fill the `.ant-select` container, so clicking the container's computed
   * center (Playwright's default click target for `.click()`) lands on a
   * tag/clear-icon dead zone instead of the always-present search input,
   * and the dropdown never opens — this was the cause of the reported
   * timeouts. Clicking the search input directly opens it reliably.
   *
   * Because it's a multi-select, it must also be normalized to exactly one
   * checked option (the target label) rather than just clicking the label —
   * clicking an already-checked option would uncheck it, and leaving other
   * defaults checked would return rows for multiple statuses at once.
   */
  async filterByStatus(label) {
    await this.statusFilter.locator('.ant-select-selection-search-input').click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    await dropdown.waitFor({ state: 'visible' });

    const options = dropdown.locator('.ant-select-item-option');
    const count = await options.count();
    for (let i = 0; i < count; i++) {
      const option = options.nth(i);
      const isSelected = (await option.getAttribute('aria-selected')) === 'true';
      const shouldBeSelected = (await option.getAttribute('title')) === label;
      if (isSelected !== shouldBeSelected) {
        await option.click();
      }
    }

    await this.page.keyboard.press('Escape');
    await this.waitForTableLoad();
  }

  async clearStatusFilter() {
    await this.statusFilter.hover();
    await this.statusFilter.locator('.ant-select-clear').click();
    await this.waitForTableLoad();
  }

  // ── Table helpers ───────────────────────────────────────────────────────

  async getRowCount() {
    return this.page.locator('.ant-table-tbody .ant-table-row').count();
  }

  /**
   * Returns the table row whose text contains workerName.
   * @param {string} workerName
   * @returns {import('@playwright/test').Locator}
   */
  row(workerName) {
    return this.page
      .locator('.ant-table-tbody .ant-table-row')
      .filter({ hasText: workerName });
  }

  /** @param {string} workerName */
  async getStatus(workerName) {
    return (await this.row(workerName).locator('td').nth(1).textContent()) ?? '';
  }

  /** @param {string} workerName */
  async getVersion(workerName) {
    return (await this.row(workerName).locator('td').nth(4).textContent()) ?? '';
  }

  /**
   * True when the row carries the `cribl-row-mismatch` class applied by
   * `rowClassName` for workers whose version differs from the leader.
   * @param {string} workerName
   */
  async hasVersionMismatchHighlight(workerName) {
    const className = (await this.row(workerName).getAttribute('class')) ?? '';
    return className.includes('cribl-row-mismatch');
  }

  /** @param {string} workerName */
  versionMismatchIcon(workerName) {
    return this.row(workerName).locator('[aria-label="warning"]');
  }

  // ── Row actions ─────────────────────────────────────────────────────────

  /** Opens the Remove Popconfirm for the given worker's row. */
  async clickRemove(workerName) {
    await this.row(workerName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="delete"]') })
      .click();
  }

  get removePopconfirm() {
    return this.page.locator('.ant-popconfirm, .ant-popover').filter({ hasText: /Remove worker/i });
  }

  /** Confirms the Popconfirm that appears after clickRemove(). */
  async confirmRemove() {
    await this.removePopconfirm.locator('.ant-btn-primary').click();
    await this.waitForTableLoad();
  }

  async cancelRemove() {
    await this.removePopconfirm.locator('.ant-btn:not(.ant-btn-primary)').click();
  }

  /** Locator for the Remove button on a given worker's row. */
  removeButton(workerName) {
    return this.row(workerName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="delete"]') });
  }

  // ── Header actions ──────────────────────────────────────────────────────

  async clickNewWorker() {
    await this.newWorkerBtn.click();
    await this.waitForModal();
  }

  async waitForModal() {
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  async refresh() {
    await this.refreshBtn.click();
    await this.waitForTableLoad();
  }

  async openExportMenu() {
    await this.exportBtn.click();
    await this.page.locator('.ant-dropdown-menu:visible').waitFor({ state: 'visible' });
  }

  get exportCsvOption() {
    return this.page.locator('.ant-dropdown-menu-item', { hasText: 'Export as CSV' });
  }

  get exportTsvOption() {
    return this.page.locator('.ant-dropdown-menu-item', { hasText: 'Export as TSV' });
  }

  async clickPromotePreProd() {
    await this.promotePreProdBtn.click();
    await this.waitForModal();
  }

  async clickUpdatePacks() {
    await this.updatePacksBtn.click();
    await this.page.locator('.ant-drawer-content').waitFor({ state: 'visible' });
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }

  /** @param {string} workerName */
  async expectRowVisible(workerName) {
    await expect(this.row(workerName)).toBeVisible();
  }

  async expectNoResults() {
    await expect(this.page.locator('.ant-empty')).toBeVisible();
  }
}

/** Visible label strings for the Status filter dropdown. */
const CRIBL_STATUS_OPTIONS = ['New', 'Online', 'Offline', 'Removed'];

module.exports = { CriblPage, CRIBL_STATUS_OPTIONS };
