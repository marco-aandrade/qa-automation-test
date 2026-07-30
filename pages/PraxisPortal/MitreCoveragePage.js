// @ts-check
import { BasePage } from './BasePage.js';

/**
 * MitreCoveragePage — /admin/mitre
 *
 * Cross-checked against frontend/app/admin/mitre/page.tsx. Real DOM,
 * corrected from the earlier speculative version:
 *   - No <h1> — the page is wrapped in the shared <PageShell title="MITRE
 *     ATT&CK Coverage Matrix" .../> component, which renders the title as a
 *     plain styled <div>, not a heading role. Matched here by exact text.
 *   - There is no single "matrix" container with a `mitre-matrix` /
 *     `MitreHeatmap` / `ThreatHeatGrid` class anywhere — none of those
 *     classes exist in the real build. The matrix is one column per tactic
 *     (plain <div>s, no distinguishing class), each technique rendered as a
 *     <MitreCell> — a real <button> with a confirmed, useful accessible
 *     name: `aria-label="{techniqueId} {name} — {tactic} ({count}
 *     detections)"`. Use getByRole('button', { name: ... }) against that.
 *   - "Blind Spots — Undetected Techniques" panel has a real, confirmed
 *     data-testid="blind-spots-panel" — use it directly instead of a class
 *     guess.
 *   - KPI row is 4 tiles: a raw coverage-% Surface (no shared component) and
 *     three shared <StatCard> tiles labelled "Techniques Detected", "Total
 *     Tracked", "Blind Spots" — all plain text, matched by getByText.
 *   - Clicking a technique cell or a blind-spot Tag opens a read-only detail
 *     Drawer (title "{id} — {name}", "Related cases" list) — no mutating
 *     control in it at all.
 *   - Time window is a real antd Select with options "Last 30/90/180 days"
 *     and "Last year" — default "Last 90 days".
 */
export class MitreCoveragePage extends BasePage {
  static URL = '/admin/mitre';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()        { return this.page.getByText('MITRE ATT&CK Coverage Matrix', { exact: true }); }
  get timeWindowSelect()   { return this.page.getByRole('combobox'); }

  get coverageTile()          { return this.page.getByText('Coverage', { exact: true }); }
  get techniquesDetectedTile(){ return this.page.getByText('Techniques Detected', { exact: true }); }
  get totalTrackedTile()      { return this.page.getByText('Total Tracked', { exact: true }); }
  get blindSpotsTile()        { return this.page.getByText('Blind Spots', { exact: true }); }

  get attckMatrixHeading()  { return this.page.getByText('ATT&CK Matrix', { exact: true }); }
  get noMatrixDataMessage() { return this.page.getByText('No matrix data available'); }
  get techniqueCells()      { return this.page.getByRole('button', { name: /^T\d{4}/ }); }
  technique(techniqueId)    { return this.page.getByRole('button', { name: new RegExp(`^${techniqueId}\\b`) }); }

  get topTechniquesHeading() { return this.page.getByText('Top Techniques by Detection Count'); }

  get blindSpotsPanel()   { return this.page.getByTestId('blind-spots-panel'); }
  get blindSpotsTags()    { return this.blindSpotsPanel.locator('.ant-tag'); }
  get noBlindSpotsMessage() { return this.page.getByText('No blind spots — full coverage for this period!'); }

  get detailDrawer()          { return this.page.locator('.ant-drawer-content'); }
  get relatedCasesHeading()   { return this.detailDrawer.getByText('Related cases'); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(MitreCoveragePage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async setTimeWindow(label) {
    await this.timeWindowSelect.click();
    await this.page.getByText(label, { exact: true }).click();
  }

  async openTechnique(techniqueId) {
    await this.technique(techniqueId).first().click();
    await this.detailDrawer.waitFor({ state: 'visible' });
  }

  async closeDetailDrawer() {
    await this.page.keyboard.press('Escape');
    await this.detailDrawer.waitFor({ state: 'hidden' });
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectMitrePageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectMatrixVisible() {
    await this.attckMatrixHeading.waitFor({ state: 'visible', timeout: 15_000 });
  }
}
