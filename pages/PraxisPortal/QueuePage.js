// @ts-check
import { BasePage } from './BasePage.js';

/**
 * QueuePage — /queue ("Analyst Queue")
 * Case-based work queue — analysts work cases, not raw detections.
 *
 * Selectors below are confirmed against frontend/app/queue/page.tsx. Notable
 * differences from earlier assumptions:
 *   - The heading is plain styled text, not a semantic <h1>.
 *   - Rows are plain divs with role="button" (not `.ant-table-row`) — scoped
 *     to `div[role="button"]` and excluding the shared AppShell top-bar
 *     "Audit Log" control, which is the only other role="button" element on
 *     this (or any) page.
 *   - There is no priority/type Select or a "sort" control — filtering is a
 *     Radio.Group ("All Cases" / "My Cases" / "Unassigned" / "Critical /
 *     High") plus a free-text search box, and (multi-tenant users only) a
 *     subscriber Select.
 */
export class QueuePage extends BasePage {
  static URL = '/queue';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()    { return this.page.getByText('Analyst Queue', { exact: true }); }
  get queueItems()     { return this.page.locator('div[role="button"]:not([aria-label="Audit Log"])'); }
  get emptyState()     { return this.page.getByText(/No open cases|No cases match/i); }
  get searchInput()    { return this.page.getByPlaceholder('Search cases...'); }
  get refreshButton()  { return this.page.getByRole('button', { name: /refresh/i }); }

  /** One of the Radio.Button filter labels: "All Cases", "My Cases", "Unassigned", "Critical / High". */
  filterRadio(label) { return this.page.getByRole('radio', { name: label }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(QueuePage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async filterBy(label) {
    await this.filterRadio(label).click();
  }

  async search(term) {
    await this.searchInput.fill(term);
  }

  async openItem(index = 0) {
    await this.queueItems.nth(index).click();
  }

  async refresh() {
    await this.refreshButton.click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectQueuePageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectItemsLoaded() {
    await this.queueItems.first().waitFor({ state: 'visible', timeout: 10_000 });
  }

  async expectEmptyQueue() {
    await this.emptyState.waitFor({ state: 'visible' });
  }
}
