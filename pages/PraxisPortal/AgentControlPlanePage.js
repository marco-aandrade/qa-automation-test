// @ts-check
import { BasePage } from './BasePage.js';

/**
 * AgentControlPlanePage — /admin/agent-control-plane
 *
 * IMPORTANT — this page is NOT an agent fleet manager. Cross-checked
 * against frontend/app/admin/agent-control-plane/page.tsx: it is a live
 * (15s auto-refresh) operator dashboard over the ingestion normalization
 * pipeline and the autonomous cold-path parser-discovery loop. There is no
 * "agent run" concept, no pause-all/resume-all/kill, and no per-agent logs
 * drawer anywhere in this build — every selector in the originally-authored
 * version of this POM (agentRunRows, pauseAllButton, killAgentButton,
 * viewLogsButton, AgentSwarmZone/AgentChip classes, tenant/agent filters)
 * was speculative and does not exist. The real page has:
 *   - Heading `<Typography.Title level={3}>` (h3) "Agent Control Plane".
 *   - A 4-stage pipeline flow Card (webhook_received → normalized →
 *     deduplicated → case_linked) with counts + pass-rate progress bars.
 *   - A KPI row (Detections 24h/7d, Active parsers, Pending discoveries,
 *     DLQ failures, Sources).
 *   - "Parsers in promotion (shadow / canary)" Table — the ONLY place with
 *     mutating controls: per-row Pause/Resume autonomy, Promote, and
 *     Rollback, each gated behind `Modal.confirm` before POSTing to
 *     /api/v1/admin/agent-control-plane/parsers/{id}/{action}. These are
 *     the closest analog to "start/stop/restart controls" — assert-only,
 *     never confirmed, per the task's read-only requirement for this page.
 *   - "Recent parser discoveries" Table (read-only).
 */
export class AgentControlPlanePage extends BasePage {
  static URL = '/admin/agent-control-plane';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()   { return this.page.getByRole('heading', { level: 3, name: 'Agent Control Plane' }); }
  get refreshButton() { return this.page.getByRole('button', { name: 'Refresh' }); }

  // Section 1 — pipeline flow
  get pipelineCard() { return this.page.locator('.ant-card').filter({ hasText: 'Ingestion Pipeline — Detection Flow' }); }

  // Section 2 — KPI row
  get statDetections24h()     { return this.page.locator('.ant-statistic').filter({ hasText: 'Detections (24h)' }); }
  get statDetections7d()      { return this.page.locator('.ant-statistic').filter({ hasText: 'Detections (7d)' }); }
  get statActiveParsers()     { return this.page.locator('.ant-statistic').filter({ hasText: 'Active parsers' }); }
  get statPendingDiscoveries(){ return this.page.locator('.ant-statistic').filter({ hasText: 'Pending discoveries' }); }
  get statDlqFailures()       { return this.page.locator('.ant-statistic').filter({ hasText: 'DLQ failures' }); }
  get statSources()           { return this.page.locator('.ant-statistic').filter({ hasText: 'Sources' }); }

  // Section 5 — parsers in promotion (the only mutating controls on this page)
  get parsersInPromotionCard() { return this.page.locator('.ant-card').filter({ hasText: 'Parsers in promotion' }); }
  get parsersInPromotionRows() { return this.parsersInPromotionCard.locator('.ant-table-tbody .ant-table-row'); }
  get allActiveMessage()       { return this.parsersInPromotionCard.getByText(/no parsers currently in shadow or canary promotion/i); }

  /** @param {import('@playwright/test').Locator} row */
  promoteButton(row)  { return row.getByRole('button').filter({ has: this.page.locator('.anticon-rocket') }); }
  rollbackButton(row) { return row.getByRole('button').filter({ has: this.page.locator('.anticon-rollback') }); }
  pauseOrResumeButton(row) {
    return row.getByRole('button').filter({
      has: this.page.locator('.anticon-pause-circle, .anticon-play-circle'),
    });
  }

  // Section 6 — recent discoveries (read-only)
  get discoveriesCard() { return this.page.locator('.ant-card').filter({ hasText: 'Recent parser discoveries' }); }

  // Confirmation dialog shown for pause/resume/promote/rollback
  get confirmModal()       { return this.page.locator('.ant-modal-content'); }
  get confirmCancelButton(){ return this.confirmModal.getByRole('button', { name: 'Cancel' }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(AgentControlPlanePage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async refresh() {
    await this.refreshButton.click();
    await this.waitForPageLoad();
  }

  async cancelConfirmModal() {
    await this.confirmCancelButton.click();
    await this.confirmModal.waitFor({ state: 'hidden' });
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }
}
