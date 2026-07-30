// @ts-check
import { BasePage } from './BasePage.js';

/**
 * AuditLogPage — /admin/audit
 *
 * Confirmed live against frontend/app/admin/audit/page.tsx: several
 * assumptions in the speculative version of this file don't hold —
 *   - The heading is a plain styled <div> ("Audit Log", 20px/700), not a
 *     semantic heading, with a subtitle div showing "{total} total
 *     events · immutable trail".
 *   - There is no dedicated Actor/Resource/Tenant filter Select, and no
 *     date-range picker. Filtering is: a free-text search Input ("Search
 *     events or payload..."), one event-type Select (all/api/action/
 *     approval/incident/user/integration/ai/auth), and three plain text
 *     Inputs for agent_run_id / case_id / detection_id, applied via an
 *     "Apply" button (or Enter in any input) — Enter key or Apply both
 *     call the same reload().
 *   - There is no Export button anywhere on this page.
 *   - Row detail is NOT a Drawer — it's an antd Table `expandable` row
 *     (click the row's own expand caret) that reveals the full JSON
 *     payload inline in a `<pre>`, not a separate flyout.
 *   - There is no "hash chain verified"/"tampered" integrity indicator
 *     anywhere on this page — confirmed by reading the entire component;
 *     the tamper-evidence hash-chain math (admin.feature's prev_hash/
 *     entry_hash scenarios) has no UI surface at all in this build. Those
 *     scenarios are documented as skipped in the spec rather than invented.
 */
export class AuditLogPage extends BasePage {
  static URL = '/admin/audit';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  // Scoped to the layout's <main> (antd Layout.Content) — the exact string
  // "Audit Log" is ALSO the sidebar nav link's text (and its icon-only
  // mobile-header Tooltip), so an unscoped getByText('Audit Log', { exact:
  // true }) is a strict-mode violation.
  get pageHeading()   { return this.page.locator('main.ant-layout-content').getByText('Audit Log', { exact: true }); }
  get totalEventsLabel() { return this.page.getByText(/total events.*immutable trail/i); }

  get auditRows()     { return this.page.locator('.ant-table-tbody > tr.ant-table-row'); }
  get emptyState()    { return this.page.getByText('No audit events found'); }

  get searchInput()    { return this.page.getByPlaceholder('Search events or payload...'); }
  get eventTypeSelect() { return this.page.locator('.ant-select').first(); }
  get agentRunIdInput() { return this.page.getByPlaceholder('agent_run_id'); }
  get caseIdInput()     { return this.page.getByPlaceholder('case_id'); }
  get incidentIdInput() { return this.page.getByPlaceholder('detection_id'); }

  get applyButton()   { return this.page.getByRole('button', { name: 'Apply' }); }
  get refreshButton() { return this.page.getByRole('button', { name: 'Refresh' }); }

  get pagination() { return this.page.locator('.ant-pagination'); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(AuditLogPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  /** @param {string} term */
  async search(term) {
    await this.searchInput.fill(term);
    await this.applyButton.click();
    await this.waitForPageLoad().catch(() => {});
  }

  async clearSearch() {
    await this.searchInput.fill('');
    await this.applyButton.click();
  }

  /**
   * @param {'All event types'|'API Calls'|'Actions'|'Approvals'|'Detections'|'Users'|'Integrations'|'AI / Budget'|'Authentication'} label
   */
  async filterByEventType(label) {
    await this.eventTypeSelect.click();
    await this.page.locator('.ant-select-dropdown:visible').getByText(label, { exact: true }).click();
  }

  /** @param {string} caseId */
  async filterByCaseId(caseId) {
    await this.caseIdInput.fill(caseId);
    await this.applyButton.click();
  }

  async refresh() {
    await this.refreshButton.click();
  }

  /** Expands the given row to reveal its full JSON payload inline. */
  async expandRow(index = 0) {
    await this.auditRows.nth(index).locator('.ant-table-row-expand-icon').click();
  }

  rowDetailPayload(index = 0) {
    // The expanded content renders as the row immediately following the
    // clicked one, inside a `.ant-table-expanded-row`.
    return this.page.locator('.ant-table-expanded-row').nth(index).locator('pre');
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
    await this.searchInput.waitFor({ state: 'visible' });
  }

  async getRowCount() {
    return this.auditRows.count();
  }

  /**
   * The event list loads asynchronously after the (static) page heading
   * renders, so counting `auditRows` immediately after `goto()`/
   * `expectPageVisible()` is racy — it reads 0 while the list API call is
   * still in flight, which then looks like a genuinely-empty audit log.
   * Wait for network idle (this page does not poll continuously) before
   * counting.
   */
  async waitForListSettled() {
    await this.page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});
  }
}
