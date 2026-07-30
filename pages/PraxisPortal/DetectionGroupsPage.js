// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * DetectionGroupsPage — /detections/groups
 *
 * Confirmed live against frontend/app/detections/groups/page.tsx: the page
 * title ("Detection Groups") is a plain styled `<div>`, not a heading — and
 * unlike the /detections list, this one IS a real antd `<Table>` (so
 * `.ant-table-row` is accurate here). Also confirmed: a "Find Correlations
 * for Detection" tool (InputNumber + button) sits above the table, and
 * clicking a row opens a read-only detail Modal (footer: null) — there is
 * no create/edit flow on this page at all, it is purely a correlation
 * viewer.
 */
export class DetectionGroupsPage extends BasePage {
  static URL = '/detections/groups';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageTitle()   { return this.page.getByText('Detection Groups', { exact: true }); }
  get groupRows()   { return this.page.locator('.ant-table-row'); }
  get emptyState()  { return this.page.getByText('No correlated detection groups detected yet'); }

  get correlateIdInput()  { return this.page.getByPlaceholder('Detection ID'); }
  get findCorrelationsBtn() { return this.page.getByRole('button', { name: 'Find Correlations' }); }
  get correlationsModal() { return this.page.locator('.ant-modal').filter({ hasText: /^Correlations for Detection/ }); }
  get noCorrelationsText() { return this.page.getByText('No correlations found for this detection'); }

  get groupDetailModal() { return this.page.locator('.ant-modal-content').filter({ has: this.page.getByText('Member Detections').or(this.page.getByText('Status')) }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(DetectionGroupsPage.URL);
    await expect(this.pageTitle).toBeVisible();
  }

  async openGroup(index = 0) {
    await this.groupRows.nth(index).click();
  }

  /** @param {number|string} detectionId */
  async findCorrelationsFor(detectionId) {
    await this.correlateIdInput.fill(String(detectionId));
    await this.findCorrelationsBtn.click();
    await expect(this.correlationsModal).toBeVisible();
  }

  async closeModal() {
    // Both the group-detail and correlations modals use the antd default
    // top-right close icon (footer: null, no explicit Cancel button).
    await this.page.locator('.ant-modal-close').click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectGroupsPageVisible() {
    await expect(this.pageTitle).toBeVisible();
    await expect(this.correlateIdInput).toBeVisible();
    await expect(this.findCorrelationsBtn).toBeVisible();
  }

  async expectRowsOrEmptyState() {
    await expect(this.groupRows.first().or(this.emptyState)).toBeVisible({ timeout: 15_000 });
  }
}
