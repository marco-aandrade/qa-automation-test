// @ts-check
import { BasePage } from './BasePage.js';

/**
 * IngestionDlqPage — /admin/ingestion-dlq
 *
 * Dead-letter queue viewer for events the ingestion v2 hot path couldn't
 * process. Cross-checked against
 * frontend/app/admin/ingestion-dlq/page.tsx — corrections vs. the
 * originally-authored POM:
 *   - Heading is `<Typography.Title level={3}>` (h3) reading "Ingestion
 *     Dead-Letter Queue", not "Ingestion DLQ" / h1.
 *   - The filter is a single "stage" Select (values are whatever stages are
 *     present in the current data — tenant_context, fingerprint,
 *     parser_lookup, runtime_parse, ocsf_validate, case_decision), not
 *     separate "source"/"error" selects, and there is no date-range picker.
 *   - "Replay" has NO confirmation step — it fires immediately on click
 *     (unlike "Delete", which is gated behind `Modal.confirm`). There is
 *     also no "bulk replay" control anywhere in this UI.
 *   - Clicking a row does nothing; row detail opens via the dedicated "View
 *     raw payload" (eye icon) button, in a Drawer with Replay/Delete
 *     buttons in its footer.
 */
export class IngestionDlqPage extends BasePage {
  static URL = '/admin/ingestion-dlq';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()    { return this.page.getByRole('heading', { level: 3, name: 'Ingestion Dead-Letter Queue' }); }
  get dlqRows()        { return this.page.locator('.ant-table-tbody .ant-table-row'); }
  get stageFilter()    { return this.page.locator('.ant-select').first(); }
  get refreshButton()  { return this.page.getByRole('button', { name: 'Refresh' }); }
  get statTotal()      { return this.page.locator('.ant-statistic').filter({ hasText: 'DLQ entries' }); }
  get statRetryable()  { return this.page.locator('.ant-statistic').filter({ hasText: 'Retryable' }); }
  get statReplayed()   { return this.page.locator('.ant-statistic').filter({ hasText: 'Already replayed' }); }

  /** @param {string} textFragment any visible cell text (stage, source id fragment, reason) */
  row(textFragment) {
    return this.dlqRows.filter({ hasText: textFragment });
  }

  viewButton(row)   { return row.locator('button').nth(0); } // Eye — "View raw payload"
  replayButton(row) { return row.locator('button').nth(1); } // RedoOutlined — "Replay"
  deleteButton(row) { return row.locator('button').nth(2); } // DeleteOutlined — "Delete"

  // Detail drawer
  get detailDrawer()   { return this.page.locator('.ant-drawer-content'); }
  get rawPayloadPre()  { return this.detailDrawer.locator('pre'); }
  get drawerReplayButton() { return this.detailDrawer.getByRole('button', { name: 'Replay' }); }
  get drawerDeleteButton() { return this.detailDrawer.getByRole('button', { name: 'Delete' }); }

  // Delete confirmation (Modal.confirm)
  get deleteConfirmModal()  { return this.page.locator('.ant-modal-content').filter({ hasText: 'Delete this DLQ entry?' }); }
  get deleteCancelButton()  { return this.deleteConfirmModal.getByRole('button', { name: 'Cancel' }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(IngestionDlqPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async openDetail(textFragment) {
    await this.viewButton(this.row(textFragment)).click();
    await this.waitForDrawer();
  }

  async getRowCount() {
    return this.dlqRows.count();
  }

  async refresh() {
    await this.refreshButton.click();
    await this.waitForPageLoad();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectDlqRowsLoaded() {
    await this.dlqRows.first().waitFor({ state: 'visible', timeout: 10_000 });
  }
}
