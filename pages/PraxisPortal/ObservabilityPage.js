// @ts-check
import { BasePage } from './BasePage.js';

/**
 * ObservabilityPage — /admin/observability
 *
 * Cross-checked against frontend/app/admin/observability/page.tsx (Phase 8
 * admin-only ops view) and its six components/observability/*.tsx panels.
 * Real DOM, corrected from the earlier speculative version:
 *   - The title IS a real heading — but antd `<Title level={3}>Observability
 *     </Title>`, which renders an actual `<h3>`, not `<h1>`. The earlier POM
 *     asked for level 1 and would never have matched.
 *   - There is no "Refresh" button, no auto-refresh toggle, and no time
 *     window Select anywhere on this page — each panel polls its own
 *     endpoint independently (some on a 30s interval), there is no
 *     page-level control for any of that.
 *   - None of the six panels has a distinguishing class or testid — they're
 *     all the same `<GlassCard>` primitive with a `<header><strong>{title}
 *     </strong></header>`. Matched here by that exact header text:
 *     "Agent Spend", "LLM Latency (seconds)" (or "LLM Latency" in its empty
 *     state), "Detection Volume (24 h)", "Integration Errors (24 h)",
 *     "Celery Queues", "Redis Pub/Sub". A panel's header only renders once
 *     its own fetch settles (loading state is a bare `<Spin/>`, no header
 *     at all) — wait for networkidle before asserting on these.
 *   - "Degraded"/"unreachable" Tags appear on the Queue and Redis panels
 *     only when their (2s-timeout-wrapped) backend probe itself times out
 *     — a real, documented soft-failure state, not a bug.
 */
export class ObservabilityPage extends BasePage {
  static URL = '/admin/observability';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading() { return this.page.getByRole('heading', { level: 3, name: 'Observability' }); }
  get subtitleText() {
    return this.page.getByText(
      /Live operational visibility for the Praxis platform/,
    );
  }

  get agentSpendPanelHeading()        { return this.page.getByText('Agent Spend', { exact: true }); }
  get llmLatencyPanelHeading()        { return this.page.getByText(/^LLM Latency/); }
  get detectionVolumePanelHeading()   { return this.page.getByText('Detection Volume (24 h)', { exact: true }); }
  get integrationErrorsPanelHeading() { return this.page.getByText('Integration Errors (24 h)', { exact: true }); }
  get celeryQueuesPanelHeading()      { return this.page.getByText('Celery Queues', { exact: true }); }
  get redisPubSubPanelHeading()       { return this.page.getByText('Redis Pub/Sub', { exact: true }); }

  get degradedTag()    { return this.page.locator('.ant-tag').filter({ hasText: /degraded|unreachable/i }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(ObservabilityPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
    // Every panel fetches independently and only swaps its <Spin/> for a
    // real header once its own request settles — wait for the network to
    // go quiet before any panel-header assertion.
    await this.waitForPageLoad();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectObservabilityPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectAllPanelsLoaded() {
    await this.agentSpendPanelHeading.waitFor({ state: 'visible', timeout: 15_000 });
    await this.detectionVolumePanelHeading.waitFor({ state: 'visible', timeout: 15_000 });
    await this.integrationErrorsPanelHeading.waitFor({ state: 'visible', timeout: 15_000 });
    await this.celeryQueuesPanelHeading.waitFor({ state: 'visible', timeout: 15_000 });
    await this.redisPubSubPanelHeading.waitFor({ state: 'visible', timeout: 15_000 });
  }
}
