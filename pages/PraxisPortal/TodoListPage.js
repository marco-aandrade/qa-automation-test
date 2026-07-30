// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the To-Do List page (/todo-list).
 *
 * Confirmed via a live crawl to be neither of the two references it might
 * be assumed to match: not the flat Gherkin stub (single `title` POST —
 * that endpoint exists in the backend but the frontend never calls it, so
 * there is NO create UI at all), and not the legacy Partner Portal's
 * per-asset IP/Hostname/Activity tracker with status/subscriber/activity
 * filters and .xlsx export (none of that exists here either). It's a
 * middle ground: company-scoped operational checklists with completable
 * items and per-item notes.
 *
 * Table columns (DOM order): Company(0) To-Do(1, title + optional product
 * Tag) Progress(2, Progress bar + "{done}/{total}") Actions(3, unlabeled —
 * a green check icon when fully done, plus a danger delete icon-button).
 * Rows expand into a List of items, each showing a "Done"/"Open" Tag + the
 * item title (struck through when done).
 *
 * No filters beyond free-text search exist (no status/subscriber/activity
 * selects), no Export, and no tier gating (any authenticated tier can view/
 * act on this screen).
 */
class TodoListPage {
  static URL = '/todo-list';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.searchInput = page.getByPlaceholder('Search tasks…');
    this.refreshBtn  = page.getByRole('button', { name: /Refresh/ });

    this.table   = page.locator('.ant-table-wrapper');
    this.spinner = page.locator('.ant-spin-spinning');
  }

  // ── Navigation ──────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(TodoListPage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.searchInput).toBeVisible();
    await this.waitForTableLoad();
  }

  async waitForTableLoad() {
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  // ── Search ──────────────────────────────────────────────────────────────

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

  // ── Table helpers ───────────────────────────────────────────────────────

  async getRowCount() {
    return this.page.locator('.ant-table-tbody > tr.ant-table-row').count();
  }

  /**
   * Total to-do list count across all pages — reads the pagination "total"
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
   * Returns the to-do list row whose text contains listTitle.
   * @param {string} listTitle
   * @returns {import('@playwright/test').Locator}
   */
  row(listTitle) {
    return this.page
      .locator('.ant-table-tbody > tr.ant-table-row')
      .filter({ hasText: listTitle });
  }

  /** @param {string} listTitle */
  async expandList(listTitle) {
    await this.row(listTitle).locator('.ant-table-row-expand-icon').click();
  }

  // ── List row actions ────────────────────────────────────────────────────

  /** @param {string} listTitle */
  removeButton(listTitle) {
    return this.row(listTitle)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="delete"]') });
  }

  /** @param {string} listTitle */
  async clickRemove(listTitle) {
    await this.removeButton(listTitle).click();
  }

  get removePopconfirm() {
    return this.page.locator('.ant-popconfirm, .ant-popover').filter({ hasText: /Remove this to-do list/i });
  }

  async confirmRemove() {
    await this.removePopconfirm.locator('.ant-btn-primary').click();
    await this.waitForTableLoad();
  }

  async cancelRemove() {
    await this.removePopconfirm.locator('.ant-btn:not(.ant-btn-primary)').click();
  }

  // ── Item-level actions (within an expanded list) ───────────────────────

  /**
   * Returns the item row (Ant List item) whose text contains itemTitle,
   * within whichever to-do list row is currently expanded.
   * @param {string} itemTitle
   * @returns {import('@playwright/test').Locator}
   */
  itemRow(itemTitle) {
    return this.page
      .locator('.ant-table-expanded-row .ant-list-item')
      .filter({ hasText: itemTitle });
  }

  /** @param {string} itemTitle */
  async getItemStatus(itemTitle) {
    return (await this.itemRow(itemTitle).locator('.ant-tag').textContent()) ?? '';
  }

  /** @param {string} itemTitle */
  completeButton(itemTitle) {
    return this.itemRow(itemTitle).getByRole('button', { name: 'Complete' });
  }

  /** @param {string} itemTitle */
  reopenButton(itemTitle) {
    return this.itemRow(itemTitle).getByRole('button', { name: 'Reopen' });
  }

  /** @param {string} itemTitle */
  async clickComplete(itemTitle) {
    await this.completeButton(itemTitle).click();
  }

  /** @param {string} itemTitle */
  async clickReopen(itemTitle) {
    await this.reopenButton(itemTitle).click();
  }

  /**
   * Button text is "Notes" or "Notes (N)" depending on note count. Not
   * anchored with `^` because Ant's icon span (`role="img"
   * aria-label="file-text"`) is prepended to the button's computed
   * accessible name (e.g. "file-text Notes (2)"), which an anchored regex
   * would never match.
   * @param {string} itemTitle
   */
  notesButton(itemTitle) {
    return this.itemRow(itemTitle).getByRole('button', { name: /Notes/ });
  }

  /** @param {string} itemTitle */
  async clickNotes(itemTitle) {
    await this.notesButton(itemTitle).click();
    await this.page.locator('.ant-drawer-content').waitFor({ state: 'visible' });
  }

  // ── Header actions ──────────────────────────────────────────────────────

  async refresh() {
    await this.refreshBtn.click();
    await this.waitForTableLoad();
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }

  /** @param {string} listTitle */
  async expectRowVisible(listTitle) {
    await expect(this.row(listTitle)).toBeVisible();
  }

  async expectNoResults() {
    await expect(this.page.locator('.ant-empty')).toBeVisible();
  }
}

module.exports = { TodoListPage };
