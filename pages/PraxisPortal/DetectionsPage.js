// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * DetectionsPage — /detections
 *
 * Confirmed live against frontend/app/detections/page.tsx: this is NOT an
 * antd Table (unlike Assets/Devices/DUC Library) — it's a custom CSS-grid
 * list of plain `<div>` rows with an antd `Checkbox` per row and no
 * class/data-testid on the row container itself. There is also no
 * `.ant-pagination` — pagination is two plain "Prev"/"Next" buttons.
 *
 * The three toolbar filters (Severity, Status, Subscriber) are bare antd
 * `Select`s with no wrapping label -- same "no stable class/testid" problem
 * AssetsPage.js/DevicesPage.js solved by anchoring on fixed DOM position
 * relative to the search input. Severity and Status option vocabularies ARE
 * confirmed hardcoded in source (unlike Assets), so they're modeled as an
 * explicit enum here rather than "pick first available".
 */
export class DetectionsPage extends BasePage {
  static URL = '/detections';

  /** Confirmed hardcoded in frontend/app/detections/page.tsx */
  static SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
  /** Confirmed hardcoded in frontend/app/detections/page.tsx */
  static STATUSES = ['Triage', 'Open', 'Investigating', 'Responding', 'Awaiting approval', 'In progress', 'Resolved', 'Closed'];

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get searchInput() { return this.page.getByPlaceholder('Search detections...'); }

  // Toolbar renders [Severity Select, Status Select, Subscriber Select] in
  // this fixed order immediately after the search input — see comment above.
  get filterToolbar()  { return this.searchInput.locator('xpath=..'); }
  get severityFilter() { return this.filterToolbar.locator('.ant-select').nth(0); }
  get statusFilter()   { return this.filterToolbar.locator('.ant-select').nth(1); }
  get tenantFilter()   { return this.filterToolbar.locator('.ant-select').nth(2); }

  get refreshButton() { return this.page.getByRole('button', { name: 'Refresh' }); }
  get selectAllCheckbox() { return this.page.locator('.ant-checkbox-input').first(); }
  get emptyState()    { return this.page.getByText('No detections found'); }
  get loadingState()  { return this.page.locator('.ant-skeleton'); }
  get prevPageBtn()   { return this.page.getByRole('button', { name: 'Prev' }); }
  get nextPageBtn()   { return this.page.getByRole('button', { name: 'Next' }); }

  // Bulk-action bar — appears inline in the toolbar once >=1 row is
  // selected. There is no confirmation modal (unlike Assets' Bulk Action):
  // these buttons fire immediately on click, so the spec must only ever
  // assert visibility here, never click them.
  get selectedCountLabel() { return this.page.getByText(/\d+ selected/); }
  get assignToMeBtn()      { return this.page.getByRole('button', { name: 'Assign to me' }); }
  get resolveBtn()         { return this.page.getByRole('button', { name: 'Resolve' }); }
  get closeBtn()           { return this.page.getByRole('button', { name: 'Close', exact: true }); }

  /**
   * A detection row, located via its title text -- the nearest ancestor
   * `<div>` that also contains a checkbox input (i.e. the row container
   * itself, since the row `<div>` is the direct parent of both the
   * Checkbox and the title `<span>`). There is no other stable anchor:
   * rows carry no class or data-testid.
   * @param {string} title
   */
  row(title) {
    return this.page
      .locator('div')
      .filter({ has: this.page.locator('.ant-checkbox-input') })
      .filter({ hasText: title })
      .last();
  }

  rowCheckbox(title) {
    return this.row(title).locator('.ant-checkbox-input');
  }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(DetectionsPage.URL);
    await expect(this.searchInput).toBeVisible();
  }

  async refresh() {
    await this.refreshButton.click();
  }

  /** @param {'Critical'|'High'|'Medium'|'Low'} severity */
  async filterBySeverity(severity) {
    await this.severityFilter.click();
    await this.page.locator('.ant-select-dropdown:visible').getByText(severity, { exact: true }).click();
  }

  async clearSeverityFilter() {
    await this.severityFilter.click();
    await this.page.locator('.ant-select-dropdown:visible').getByText('All severities', { exact: true }).click();
  }

  /** @param {'Triage'|'Open'|'Investigating'|'Responding'|'Awaiting approval'|'In progress'|'Resolved'|'Closed'} status */
  async filterByStatus(status) {
    await this.statusFilter.click();
    await this.page.locator('.ant-select-dropdown:visible').getByText(status, { exact: true }).click();
  }

  async clearStatusFilter() {
    await this.statusFilter.click();
    await this.page.locator('.ant-select-dropdown:visible').getByText('All statuses', { exact: true }).click();
  }

  async search(term) {
    await this.searchInput.fill(term);
    // Search state round-trips through the URL (?search=) rather than a
    // debounced local fetch -- wait for that so the list has settled.
    await this.page.waitForURL((url) => url.searchParams.get('search') === term || (!term && !url.searchParams.has('search')));
    await this.page.waitForTimeout(300);
  }

  async clearSearch() {
    await this.searchInput.clear();
    await this.page.waitForURL((url) => !url.searchParams.has('search'));
    await this.page.waitForTimeout(300);
  }

  async openDetectionById(id) {
    await this.page.goto(`/detections/${id}`);
  }

  /** Clicks the row's title text to navigate to its detail page. @param {string} title */
  async openDetection(title) {
    await this.row(title).getByText(title, { exact: true }).click();
  }

  /** @param {string} title */
  async selectRow(title) {
    await this.rowCheckbox(title).click();
  }

  async selectFirstRow() {
    // Header checkbox is index 0 (select-all); first data row is index 1.
    await this.page.locator('.ant-checkbox-input').nth(1).click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectVisible() {
    await expect(this.selectAllCheckbox).toBeVisible();
  }

  async expectAtLeastOneRow() {
    await expect(this.page.locator('.ant-checkbox-input').nth(1)).toBeVisible({ timeout: 15_000 });
  }

  /** Rows only — excludes the header's select-all checkbox. Capped at the current page's 50-item limit. */
  async getRowCount() {
    const total = await this.page.locator('.ant-checkbox-input').count();
    return Math.max(0, total - 1);
  }

  /**
   * True total across all pages, read from the PageShell subtitle ("N total
   * detections — ..."), falling back to the visible (page-capped) row count.
   */
  async getTotalCount() {
    const subtitle = this.page.getByText(/total detections/);
    if (await subtitle.count() === 0 || !(await subtitle.first().isVisible())) {
      return this.getRowCount();
    }
    const text = (await subtitle.first().textContent()) ?? '';
    const match = text.replace(/,/g, '').match(/\d+/);
    return match ? parseInt(match[0], 10) : await this.getRowCount();
  }

  /** @param {string} title */
  async expectRowVisible(title) {
    await expect(this.row(title)).toBeVisible();
  }

  async expectNoResults() {
    await expect(this.emptyState).toBeVisible();
  }
}
