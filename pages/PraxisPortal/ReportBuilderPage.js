// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Report Builder canvas (/reports/builder).
 *
 * Not in the main nav (AppShell.tsx has no /reports/builder entry) — only
 * reachable via the "Build new report" CTA on /reports.
 *
 * Tile palette items support BOTH drag-and-drop (dataTransfer key
 * "application/x-prx-tile") and click-to-add (onClick appends at the
 * bottom of the grid) — click-to-add is what these tests use, since it's
 * far more reliable in a headless browser than simulating HTML5 DnD.
 * Exactly 6 tile types exist: kpi, mitre_heatmap, sla_chart, top_entities,
 * agent_roi, narrative — NOT the generic "metric tile"/"chart tile" named
 * in the Gherkin doc.
 *
 * The tile config panel only exposes a "Label" input, plus a "Metric"
 * input for kpi tiles specifically — there is NO data-source picker (e.g.
 * "detections by severity") and NO time-range picker anywhere in this UI,
 * despite the Gherkin doc describing both.
 *
 * IMPORTANT, confirmed via a live crawl of the store code: layout does NOT
 * persist across reload. The page unconditionally resets the builder store
 * on mount, and nothing reads a saved template back into it — so
 * Save → reload will NOT reproduce the same layout in the browser, even
 * though the backend does persist it (GET /templates/{id} exists but is
 * unused by this UI). This is the opposite of what the Gherkin doc
 * describes ("Report canvas preserves layout across save and reload") —
 * tests assert the REAL (non-persisting) behavior, not the doc's.
 */
class ReportBuilderPage {
  static URL = '/reports/builder';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.canvas = page.getByTestId('report-canvas');
    this.canvasEmptyState = page.getByTestId('canvas-empty');
    this.configPanel = page.getByTestId('builder-config-panel');
    this.labelInput = page.getByTestId('config-label-input');
    this.metricInput = page.getByTestId('config-metric-input');

    this.saveBtn       = page.getByTestId('builder-save');
    this.renderPdfBtn  = page.getByTestId('builder-render-pdf');
    this.renderPptxBtn = page.getByTestId('builder-render-pptx');
  }

  static TILE_TYPES = ['kpi', 'mitre_heatmap', 'sla_chart', 'top_entities', 'agent_roi', 'narrative'];

  // ── Navigation ──────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(ReportBuilderPage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.canvas).toBeVisible();
  }

  // ── Palette ─────────────────────────────────────────────────────────────

  /** @param {string} tileType one of ReportBuilderPage.TILE_TYPES */
  paletteItem(tileType) {
    return this.page.getByTestId(`palette-item-${tileType}`);
  }

  /** Click-to-add — appends the tile at the bottom of the canvas grid. @param {string} tileType */
  async addTile(tileType) {
    await this.paletteItem(tileType).click();
  }

  // ── Canvas ──────────────────────────────────────────────────────────────

  /** @param {string} tileId */
  removeTileButton(tileId) {
    return this.page.getByTestId(`canvas-cell-remove-${tileId}`);
  }

  /** @param {string} tileId */
  async removeTile(tileId) {
    await this.removeTileButton(tileId).click();
  }

  async getTileCount() {
    return this.canvas.locator('[data-testid^="canvas-cell-remove-"]').count();
  }

  // ── Config panel ────────────────────────────────────────────────────────

  async fillLabel(label) {
    await this.labelInput.fill(label);
  }

  async fillMetric(metric) {
    await this.metricInput.fill(metric);
  }

  // ── Actions ─────────────────────────────────────────────────────────────

  async save() {
    await this.saveBtn.click();
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectEmpty() {
    await expect(this.canvasEmptyState).toBeVisible();
  }

  async expectRenderButtonsDisabled() {
    await expect(this.renderPdfBtn).toBeDisabled();
    await expect(this.renderPptxBtn).toBeDisabled();
  }

  async expectRenderButtonsEnabled() {
    await expect(this.renderPdfBtn).toBeEnabled();
    await expect(this.renderPptxBtn).toBeEnabled();
  }
}

module.exports = { ReportBuilderPage };
