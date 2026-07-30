// @ts-check
import { BasePage } from './BasePage.js';

/**
 * MissionControlPage — /dashboard/mission-control
 * The main bento-grid landing page with customizable threat-visibility zones.
 */
export class MissionControlPage extends BasePage {
  static URL = '/dashboard/mission-control';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get bentoGrid()          { return this.page.getByTestId('mission-control-bento'); }
  get rightNowStrip()      { return this.page.getByTestId('right-now-strip'); }
  get customizeButton()    { return this.page.getByTestId('open-customize'); }
  get customizeDrawer()    { return this.page.locator('.ant-drawer-content'); }
  // NOT live in the current frontend: app/dashboard/mission-control/page.tsx
  // hard-locks density to "expanded" ("Density is locked to 'expanded' — no
  // user toggle") — there is no Compact/Comfort control in the UI to click.
  // Left in place (not deleted) per the "fix minor mismatches, don't rewrite
  // whole files" rule, but new specs should not exercise these.
  get compactDensityBtn()  { return this.page.getByText('Compact').first(); }
  get comfortDensityBtn()  { return this.page.getByText('Comfort').first(); }

  // Zones — all use data-testid="zone-{id}". Ids fixed against the real
  // ZONE_COMPONENT map in mission-control/page.tsx (swarm / killchain /
  // risk_const — not agent_swarm / kill_chain_heat / risk_constellation).
  get zoneGlobe()          { return this.page.getByTestId('zone-globe'); }
  get zoneNarrative()      { return this.page.getByTestId('zone-narrative'); }
  get zoneAgentSwarm()     { return this.page.getByTestId('zone-swarm'); }
  get zoneKillChainHeat()  { return this.page.getByTestId('zone-killchain'); }
  get zoneRiskConstellation() { return this.page.getByTestId('zone-risk_const'); }
  get zoneSankeyFlow()     { return this.page.getByTestId('zone-sankey_flow'); }
  get zoneSlaRiver()       { return this.page.getByTestId('zone-sla_river'); }
  get zoneTenantPulse()    { return this.page.getByTestId('zone-tenant_pulse'); }

  // Zone by dynamic id
  zone(id) { return this.page.getByTestId(`zone-${id}`); }

  // ── Customize drawer controls (CustomizeDrawer.tsx) ─────────────────────────

  get resetLayoutBtn()     { return this.customizeDrawer.getByRole('button', { name: 'Reset' }); }
  get saveLayoutBtn()      { return this.customizeDrawer.getByRole('button', { name: /Save layout|Saved/ }); }
  get zoneRows()           { return this.page.locator('[data-testid^="zone-row-"]'); }
  zoneRow(id)              { return this.page.getByTestId(`zone-row-${id}`); }
  zoneVisibilitySwitch(id) { return this.zoneRow(id).getByRole('switch'); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(MissionControlPage.URL);
    await this.bentoGrid.waitFor({ state: 'visible' });
    await this.rightNowStrip.waitFor({ state: 'visible', timeout: 15_000 });
  }

  async openCustomizeDrawer() {
    await this.customizeButton.click();
    await this.waitForDrawer();
  }

  async setDensityCompact() {
    await this.compactDensityBtn.click();
    await this.bentoGrid.waitFor({ state: 'visible' });
  }

  async setDensityComfort() {
    await this.comfortDensityBtn.click();
  }

  async toggleZone(zoneId) {
    await this.openCustomizeDrawer();
    await this.page.locator(`[data-zone-id="${zoneId}"] [role="switch"]`).click();
    await this.closeDrawer();
  }

  /**
   * Clicks "Reset" in the customize drawer. This only resets the client-side
   * zustand store back to defaults — it does NOT call the backend (that only
   * happens via the separate "Save layout" button / syncToServer()) — so it's
   * safe to exercise directly without persisting anything, unlike Save.
   */
  async resetLayoutToDefault() {
    await this.resetLayoutBtn.click();
  }

  /**
   * Mission Control has no dedicated refresh button (unlike Assets/Devices) —
   * its zones self-poll. "Refresh" here means a full page reload.
   */
  async refresh() {
    await this.page.reload();
    await this.bentoGrid.waitFor({ state: 'visible' });
    await this.rightNowStrip.waitFor({ state: 'visible', timeout: 15_000 });
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectBentoGridVisible() {
    await this.bentoGrid.waitFor({ state: 'visible' });
  }

  async expectDensity(density) {
    await this.bentoGrid.waitFor({ state: 'visible' });
    const attr = await this.bentoGrid.getAttribute('data-density');
    if (attr !== density) throw new Error(`Expected density "${density}" but got "${attr}"`);
  }

  async expectZoneVisible(id) {
    await this.zone(id).waitFor({ state: 'visible', timeout: 15_000 });
  }

  async expectTenantPulseVisible() {
    await this.zoneTenantPulse.waitFor({ state: 'visible' });
  }
}
