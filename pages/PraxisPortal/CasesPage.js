// @ts-check
import { BasePage } from './BasePage.js';

/**
 * CasesPage — /cases
 * Cases list with four view modes: Table, Swimlane ("Board" in the UI),
 * Cluster, Map.
 *
 * IMPORTANT (confirmed against frontend/app/cases/page.tsx): the list is a
 * hand-rolled CSS-grid layout, NOT an Ant Design `<Table>` — there is no
 * `.ant-table`, `.ant-table-row`, `.ant-pagination`, or `.ant-empty` anywhere
 * on this page, and case rows carry no class name or data-testid at all.
 * Several getters below were written against the Assets/Tickets/Devices
 * `.ant-table` convention and did not match anything live; they've been
 * rewritten to match the real markup:
 *   - Page title ("Case Management") is a plain styled `<div>` (via
 *     PageShell), not a heading element — getByRole('heading') never matches.
 *   - The list has NO pagination control whatsoever — it renders the entire
 *     filtered array in one pass. See cases.spec.js's Pagination section.
 *   - There is only a "Priority" filter (Critical/High/Medium/Low), never a
 *     "Severity" filter, and no "Assignee" filter on this page at all.
 *   - The tenant/subscriber filter's placeholder text is "All Subscribers",
 *     not anything containing "tenant".
 *   - Status/Priority Selects don't set `allowClear`, so there is no "x" to
 *     clear them — clearing means re-selecting the "All ..." option.
 *   - Rows have no class/data-testid, so row-scoped locators here select the
 *     innermost `<div>` that both contains the target text and has a
 *     checkbox descendant (`.last()` picks the most specific match since
 *     ancestor divs also satisfy the same two filters).
 */
export class CasesPage extends BasePage {
  static URL = '/cases';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  // "Case Management" — a plain <div>, not a heading (see file-level note).
  get pageHeading()         { return this.page.getByText('Case Management', { exact: true }); }
  get newCaseButton()       { return this.page.getByRole('button', { name: /new case|create case/i }); }
  get searchInput()         { return this.page.getByPlaceholder(/search cases/i); }
  get statusFilter()        { return this.page.locator('.ant-select').filter({ hasText: /status/i }); }
  get priorityFilter()      { return this.page.locator('.ant-select').filter({ hasText: /priority/i }); }
  get subscriberFilter()    { return this.page.locator('.ant-select').filter({ hasText: /subscriber/i }); }
  get viewToggle()          { return this.page.locator('.ant-segmented'); }
  // Confirmed live: the Segmented option VALUE is "Swimlane" but its rendered
  // LABEL is "Board" — matching on "Swimlane" text finds nothing.
  get tableViewBtn()        { return this.viewToggle.getByText('Table', { exact: true }); }
  get boardViewBtn()        { return this.viewToggle.getByText('Board', { exact: true }); }
  get clusterViewBtn()      { return this.viewToggle.getByText('Cluster', { exact: true }); }
  get mapViewBtn()          { return this.viewToggle.getByText('Map', { exact: true }); }

  // No `.ant-table-row` exists — every checkbox on the page belongs either
  // to the header "select all" (index 0) or to exactly one case row, so a
  // simple count-minus-one gives the row count without needing a per-row
  // wrapper locator.
  get rowCheckboxes()       { return this.page.getByRole('checkbox'); }
  get selectAllCheckbox()   { return this.rowCheckboxes.first(); }
  get emptyState()          { return this.page.getByText(/no cases (yet|match your filters)/i); }
  get selectedCountLabel()  { return this.page.getByText(/\d+ selected/i); }

  // Bulk-action toolbar — only rendered once at least one row is selected.
  get bulkAssignButton()    { return this.page.getByRole('button', { name: /assign to me/i }); }
  get bulkResolveButton()   { return this.page.getByRole('button', { name: /^resolve$/i }); }
  get bulkCloseButton()     { return this.page.getByRole('button', { name: /^close$/i }); }
  get bulkClosePopconfirm() { return this.page.locator('.ant-popconfirm, .ant-popover').filter({ hasText: /Close selected cases/i }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(CasesPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  /**
   * Case rows carry no class/data-testid — locate the innermost <div> that
   * contains both the target text and a checkbox descendant. `.last()` picks
   * the most specific (deepest) match; every ancestor div also satisfies the
   * same two filters, but they're listed before their descendants in
   * document order.
   */
  rowByText(text) {
    return this.page.locator('div').filter({ hasText: text }).filter({ has: this.page.getByRole('checkbox') }).last();
  }

  async getRowCount() {
    return Math.max(0, (await this.rowCheckboxes.count()) - 1);
  }

  async getTotalCount() {
    return this.getRowCount();
  }

  async search(term) {
    await this.searchInput.fill(term);
    // Filtering runs client-side against the already-loaded case list, keyed
    // off a URL search-param round trip (router.replace) — a short wait
    // covers that round trip without a hard-coded network wait.
    await this.page.waitForTimeout(400);
  }

  async clearSearch() {
    await this.searchInput.clear();
    await this.page.waitForTimeout(400);
  }

  async expectNoResults() {
    await this.emptyState.waitFor({ state: 'visible' });
  }

  async expectRowVisible(text) {
    await this.rowByText(text).waitFor({ state: 'visible' });
  }

  /**
   * Opens the dropdown and clicks an option, scoped to the visible popup —
   * a bare page-wide text match can collide with the same label rendered
   * elsewhere (e.g. a case's own Status column showing "Open").
   */
  async filterByStatus(status) {
    await this.statusFilter.click();
    await this.page.locator('.ant-select-dropdown:visible').getByText(status, { exact: true }).click();
  }

  async clearStatusFilter() {
    await this.filterByStatus('All Status');
  }

  async filterByPriority(priority) {
    await this.priorityFilter.click();
    await this.page.locator('.ant-select-dropdown:visible').getByText(priority, { exact: true }).click();
  }

  async clearPriorityFilter() {
    await this.filterByPriority('All Priority');
  }

  async selectRowByText(text) {
    await this.rowByText(text).getByRole('checkbox').check();
  }

  async clickBulkClose() {
    await this.bulkCloseButton.click();
  }

  async cancelBulkClose() {
    await this.bulkClosePopconfirm.locator('.ant-btn:not(.ant-btn-primary)').click();
  }

  async openCaseById(id) {
    await this.page.goto(`/cases/${id}`);
  }

  async openCaseByText(text) {
    // Title/case-key spans are plain <span onClick> elements, not links —
    // click the visible text itself.
    await this.page.getByText(text, { exact: false }).first().click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectCasesPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectAtLeastOneCase() {
    await this.rowCheckboxes.nth(1).waitFor({ state: 'visible', timeout: 15_000 });
  }
}
