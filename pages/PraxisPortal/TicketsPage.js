// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Tickets list page (/tickets).
 *
 * Tickets are bridged from the Vijilan Portal (Praxis never writes to the
 * Portal DB directly — see docs/features/ui/Praxis/tickets.feature). The list
 * supports search, status/severity/type filters, and bookmarking a row
 * without leaving the page (optimistic UI update).
 *
 * Ant Design note: Select filters are located by their placeholder text inside
 * .ant-select-selection-placeholder. Once a value is selected the placeholder
 * disappears — use the clearXxxFilter() helpers to reset before re-filtering.
 */
class TicketsPage {
  static URL = '/tickets';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.searchInput = page.getByPlaceholder('Search subject / company');

    // Toolbar = the flex row containing [search, Severity, Status, Type]
    // (order confirmed live). Located by fixed position, not placeholder
    // text: once a value is selected the placeholder disappears, which
    // breaks a placeholder-based locator for every *subsequent* action on
    // that same filter — including its own clear button, since
    // clearStatusFilter()/clearSeverityFilter()/clearTypeFilter() re-resolve
    // this same locator after a selection has already been made. Same
    // defect class already fixed in ConnectorsPage/CredentialsPage.
    this.filterToolbar = this.searchInput.locator('xpath=../../..');
    this.severityFilter = this.filterToolbar.locator('.ant-select').nth(0);
    this.statusFilter   = this.filterToolbar.locator('.ant-select').nth(1);
    this.typeFilter      = this.filterToolbar.locator('.ant-select').nth(2);

    this.refreshBtn  = page.getByRole('button', { name: /Refresh/ });
    // The page title ("Tickets") is a styled <div>, not a semantic heading —
    // this subtitle text is unique on the page and is what we assert on instead.
    this.pageSubtitle = page.getByText('Service desk tickets streamed from the Vijilan Portal');
    this.table       = page.locator('.ant-table-wrapper');
    this.spinner     = page.locator('.ant-spin-spinning');
    this.pagination  = page.locator('.ant-pagination');
  }

  // ── Navigation ──────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(TicketsPage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.pageSubtitle).toBeVisible();
    await this.waitForTableLoad();
  }

  async waitForTableLoad() {
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  // ── Filtering ───────────────────────────────────────────────────────────

  /** @param {string} term */
  async search(term) {
    await this.searchInput.fill(term);
    await this.searchInput.press('Enter');
    await this.waitForTableLoad();
  }

  async clearSearch() {
    await this.searchInput.clear();
    await this.waitForTableLoad();
  }

  /**
   * Opens the Status multi-select and clicks each label.
   * Valid labels: 'New' | 'Open' | 'Investigating' | 'Waiting' | 'Resolved' | 'Closed' | 'Reopened'
   * @param {...string} labels
   */
  async filterByStatus(...labels) {
    await this.statusFilter.click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    for (const label of labels) {
      // exact:true — 'Open' is a substring of the 'Reopened' option's title,
      // so a plain getByTitle('Open') matches both and Playwright throws a
      // strict-mode violation (confirmed live). Every other label here is
      // unique, so exact matching is a no-op for them.
      await dropdown.getByTitle(label, { exact: true }).click();
    }
    await this.page.keyboard.press('Escape');
    await this.waitForTableLoad();
  }

  /** Valid labels: 'Low (1-3)' | 'Medium (4-6)' | 'High (7-8)' | 'Critical (9-10)' @param {...string} labels */
  async filterBySeverity(...labels) {
    await this.severityFilter.click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    for (const label of labels) {
      await dropdown.getByTitle(label, { exact: true }).click();
    }
    await this.page.keyboard.press('Escape');
    await this.waitForTableLoad();
  }

  /** Valid labels: 'Alert' | 'Incident' | 'Request' @param {...string} labels */
  async filterByType(...labels) {
    await this.typeFilter.click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    for (const label of labels) {
      await dropdown.getByTitle(label, { exact: true }).click();
    }
    await this.page.keyboard.press('Escape');
    await this.waitForTableLoad();
  }

  async clearStatusFilter() {
    await this.statusFilter.locator('.ant-select-clear').click({ force: true });
    await this.waitForTableLoad();
  }

  async clearSeverityFilter() {
    await this.severityFilter.locator('.ant-select-clear').click({ force: true });
    await this.waitForTableLoad();
  }

  async clearTypeFilter() {
    await this.typeFilter.locator('.ant-select-clear').click({ force: true });
    await this.waitForTableLoad();
  }

  // ── Table helpers ───────────────────────────────────────────────────────

  async getRowCount() {
    return this.page.locator('.ant-table-tbody .ant-table-row').count();
  }

  /**
   * Column order (re-confirmed live via direct DOM dump — the previously
   * documented order here was off by one column and is what caused T-006/
   * T-011/T-012/etc. to read back the Severity tag's text, e.g. "Low2",
   * instead of Status): bookmark-toggle(1) ID(2) [unlabeled icon col](3)
   * Subject(4) Severity(5) Status(6) Type(7) Company(8) Partner(9) Team(10)
   * Assignee(11) Opened(12) Last interaction(13) Resolution(14). Both
   * Severity and Status render as `.ant-tag` — Severity comes first in DOM
   * order — so a bare `.ant-table-tbody .ant-tag` locator matches the
   * Severity tag, not the Status tag it's usually meant to check. Same
   * collision class already fixed by ConnectorsPage.statusTags. Scoping to
   * the 6th `<td>` avoids it. Type (7th `<td>`) is plain text, not a tag at
   * all — a bare `.ant-tag` locator never matches it either, so type-filter
   * checks should read the cell's text directly rather than via `.ant-tag`.
   */
  get statusTags() {
    return this.page.locator('.ant-table-tbody .ant-table-row td:nth-child(6) .ant-tag');
  }

  /** See statusTags doc for column order/collision notes. */
  get severityTags() {
    return this.page.locator('.ant-table-tbody .ant-table-row td:nth-child(5) .ant-tag');
  }

  /** Type column is plain text, not a tag — see statusTags doc. */
  get typeCells() {
    return this.page.locator('.ant-table-tbody .ant-table-row td:nth-child(7)');
  }

  /**
   * Returns the table row whose text contains ticketSubject.
   * @param {string} ticketSubject
   * @returns {import('@playwright/test').Locator}
   */
  row(ticketSubject) {
    return this.page
      .locator('.ant-table-tbody .ant-table-row')
      .filter({ hasText: ticketSubject });
  }

  /** @param {string} ticketSubject */
  async getStatus(ticketSubject) {
    return (await this.row(ticketSubject).locator('td:nth-child(6) .ant-tag').textContent()) ?? '';
  }

  /** Filters the list down to bookmarked tickets only (toolbar toggle, not a per-row action). */
  async toggleBookmarkedFilter() {
    await this.page.getByRole('button', { name: 'Bookmarked' }).click();
    await this.waitForTableLoad();
  }

  // ── Row navigation ──────────────────────────────────────────────────────

  /** @param {string} ticketSubject */
  async openTicket(ticketSubject) {
    await this.row(ticketSubject).click();
  }

  async clickFirstRow() {
    await this.page.locator('.ant-table-tbody .ant-table-row').first().click();
  }

  /** @param {string|number} id */
  async openTicketById(id) {
    await this.page.goto(`/tickets/${id}`);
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

  /** @param {string} ticketSubject */
  async expectRowVisible(ticketSubject) {
    await expect(this.row(ticketSubject)).toBeVisible();
  }

  async expectNoResults() {
    await expect(this.page.locator('.ant-empty')).toBeVisible();
  }

  /** @param {number} n */
  async expectTotalCount(n) {
    await expect(
      this.page.locator('.ant-pagination-total-text'),
    ).toContainText(n.toLocaleString());
  }

  /**
   * Total ticket count across all pages, not just the current page's visible
   * row count — reads Ant Design's pagination "total" text (present whenever
   * pagination renders, even if everything fits on one page) and falls back
   * to the on-page row count when pagination itself isn't rendered (e.g. an
   * empty or single-page-with-no-pagination-UI result set).
   * @returns {Promise<number>}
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

  // ── Pagination ──────────────────────────────────────────────────────────

  /** @param {50|100|200|500} size */
  async setPageSize(size) {
    await this.page.locator('.ant-pagination-options .ant-select').click();
    await this.page
      .locator('.ant-select-dropdown:visible')
      .getByText(`${size} / page`)
      .click();
    await this.waitForTableLoad();
  }

  async goToNextPage() {
    await this.pagination.getByRole('button', { name: /next page/i }).click();
    await this.waitForTableLoad();
  }
}

/** Visible label strings for the Status filter dropdown (confirmed against the live app). */
const TICKET_STATUSES = ['New', 'Open', 'Investigating', 'Waiting', 'Resolved', 'Closed', 'Reopened'];
/**
 * Visible label strings for the Severity filter dropdown (re-confirmed
 * live via direct DOM dump of the dropdown's option titles — the app never
 * renders a "(9-10)"-style range suffix on these options, only the bare
 * level word, which is what was causing every filterBySeverity() call to
 * time out looking for a title that doesn't exist).
 */
const TICKET_SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
/** Visible label strings for the Type filter dropdown (confirmed against the live app). */
const TICKET_TYPES = ['Alert', 'Incident', 'Request'];

module.exports = { TicketsPage, TICKET_STATUSES, TICKET_SEVERITIES, TICKET_TYPES };
