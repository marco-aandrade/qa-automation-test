// @ts-check
import { BasePage } from './BasePage.js';

/**
 * DashboardPage — /dashboard
 * Role-based dashboard dispatcher: Analyst / Manager / CISO / Partner / Subscriber views.
 */
export class DashboardPage extends BasePage {
  static URL = '/dashboard';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  // Real page heading is an <h2>"Dashboards"</h2> (frontend/app/dashboard/page.tsx),
  // not an <h1> — matching by name only keeps this resilient to that kind of tweak.
  get pageHeading()       { return this.page.getByRole('heading', { name: /Dashboards/i }); }
  get roleTabs()          { return this.page.locator('.ant-tabs-nav'); }
  get tabSecOps()         { return this.page.getByRole('tab', { name: /SecOps|Analyst/i }); }
  get tabOverview()       { return this.page.getByRole('tab', { name: /Overview|Manager/i }); }
  get tabAi()             { return this.page.getByRole('tab', { name: /AI|Autonomy/i }); }
  get tabPlatform()       { return this.page.getByRole('tab', { name: /Platform|Admin/i }); }
  // NOT confirmed live: every KPI/stat tile across SecOpsDashboard.tsx,
  // PlatformDashboard.tsx, AIAutonomyDashboard.tsx and RoleDashboard.tsx is an
  // inline-styled <div> with no "stat-card"/"StatCard" class and no data-testid
  // — this locator (and expectStatCardsLoaded() below) will never match in the
  // current frontend. Left in place rather than deleted (see CLAUDE.md: fix
  // minor mismatches, don't rewrite whole files) but specs should assert on
  // the text-based card getters below instead.
  get statCards()         { return this.page.locator('[class*="stat-card"], [class*="StatCard"]'); }
  // NOT confirmed live: SecOpsDashboard's Sparkline component renders a bare
  // <svg> with no class attribute at all — this will never match either.
  get sparklines()        { return this.page.locator('svg[class*="sparkline"]'); }

  // SecOps dashboard elements — "Open Detections" and "MTTR" are real, literal
  // tile/metric labels on the default SecOps Live tab (SecOpsDashboard.tsx).
  get openDetectionsCard()   { return this.page.getByText(/open detections/i).first(); }
  // NOT confirmed live: no "Open Cases" or "SLA breach" text exists anywhere
  // in SecOpsDashboard.tsx / PlatformDashboard.tsx today — the closest
  // equivalents shown are "Critical + High" and (on the Overview tab's
  // Manager view) "SLA Breached". Kept as-is (aspirational/future tiles);
  // don't rely on these in new specs.
  get openCasesCard()        { return this.page.getByText(/open cases/i).first(); }
  get slaBreachCard()        { return this.page.getByText(/SLA breach/i).first(); }
  get mttrCard()             { return this.page.getByText(/MTTR/i).first(); }

  // AI / autonomy dashboard elements
  get agentRunsCard()        { return this.page.getByText(/agent runs/i).first(); }
  get automationRateCard()   { return this.page.getByText(/automation rate/i).first(); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(DashboardPage.URL);
    await this.waitForPageLoad();
  }

  async switchToSecOpsTab() {
    await this.tabSecOps.click();
  }

  async switchToOverviewTab() {
    await this.tabOverview.click();
  }

  async switchToAiTab() {
    await this.tabAi.click();
  }

  async switchToPlatformTab() {
    await this.tabPlatform.click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectDashboardVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectStatCardsLoaded(minCount = 1) {
    await this.page.waitForFunction(
      (min) => document.querySelectorAll('[class*="stat-card"], [class*="StatCard"]').length >= min,
      minCount,
      { timeout: 10_000 }
    );
  }

  /**
   * Reads the numeric value off the "Open Detections" KPI tile on the
   * default SecOps Live tab, for the Vijilan-vs-Partner cross-role
   * comparison (mirrors AssetsPage.getTotalCount() / DevicesPage.getTotalCount()).
   * NOT confirmed live: relies on the tile's label and value being adjacent
   * sibling <div>s with no other DOM hook (see openDetectionsCard caveat
   * above) — if SecOpsDashboard.tsx's KpiCard markup changes, this breaks.
   */
  async getOpenDetectionsCount() {
    const value = this.openDetectionsCard.locator('xpath=following-sibling::div[1]');
    const text = (await value.textContent())?.trim() ?? '';
    const n = parseInt(text.replace(/[^\d]/g, ''), 10);
    return Number.isNaN(n) ? 0 : n;
  }
}
