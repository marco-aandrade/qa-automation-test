// @ts-check
import { BasePage } from './BasePage.js';

/**
 * AiCostPage — /admin/ai-cost
 *
 * Cross-checked against frontend/app/admin/ai-cost/page.tsx (component name
 * `AICostPage`, backed by GET /api/v1/admin/ai-cost). Real DOM, corrected
 * from the earlier speculative version:
 *   - No <h1> — the title ("AI Cost") is a plain styled <div>, not a
 *     heading role. Matched here by exact text.
 *   - No date-range picker at all — the actual controls are two antd
 *     InputNumber fields ("Window (days)", default 30; "Analyst $/hour",
 *     default 65) plus a "Refresh" button. There is no tenant Select on
 *     this page either — tenant scoping here comes from the app's global
 *     tenant selector (useTenantContext), not a page-local control.
 *   - KPI row is five plain <Statistic> tiles: Today / 7d / 30d / Burn per
 *     day / Projected 30d — matched by their exact label text, not a
 *     `[class*="SpendPanel"]` guess (that class never existed here; the
 *     similarly-named SpendPanel only exists on Observability).
 *   - Two recharts panels ("Spend by model", "Daily spend") and three real
 *     antd Tables ("Spend by tenant", "Most expensive cases", "Best ROI
 *     cases") — genuine `.ant-table-row`, not a hand-rolled grid.
 *   - Empty state ("No cost data available…") when the backend has no
 *     `kpis` at all — a real, documented state, not a bug.
 *   - There is no export control on this page.
 */
export class AiCostPage extends BasePage {
  static URL = '/admin/ai-cost';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()  { return this.page.getByText('AI Cost', { exact: true }); }
  get subtitleText()  { return this.page.getByText('Spend by tenant, model, agent, day · per-case ROI'); }

  get windowDaysLabel()    { return this.page.getByText('Window (days)', { exact: true }); }
  get analystHourlyLabel() { return this.page.getByText('Analyst $/hour', { exact: true }); }
  get refreshButton()      { return this.page.getByRole('button', { name: 'Refresh' }); }

  get noCostDataMessage() { return this.page.getByText('No cost data available. AI spend will appear here once the platform runs agent pipelines.'); }

  get todayKpi()          { return this.page.getByText('Today', { exact: true }); }
  get sevenDayKpi()       { return this.page.getByText('7d', { exact: true }); }
  get thirtyDayKpi()      { return this.page.getByText('30d', { exact: true }); }
  get burnRateKpi()       { return this.page.getByText('Burn / day', { exact: true }); }
  get projected30dKpi()   { return this.page.getByText('Projected 30d', { exact: true }); }

  get spendByModelChart() { return this.page.getByText('Spend by model', { exact: true }); }
  get dailySpendChart()   { return this.page.getByText('Daily spend', { exact: true }); }

  get spendByTenantHeading()    { return this.page.getByText(/^Spend by tenant/); }
  get tenantTableRows()         { return this.page.locator('.ant-table-row'); }

  get mostExpensiveCasesHeading() { return this.page.getByText('Most expensive cases', { exact: true }); }
  get bestRoiCasesHeading()       { return this.page.getByText('Best ROI cases', { exact: true }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(AiCostPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async refresh() {
    await this.refreshButton.click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectAiCostPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }
}
