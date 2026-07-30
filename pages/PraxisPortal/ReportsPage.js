// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Reports dashboard (/reports).
 *
 * Despite the Gherkin doc describing a "report list" (GET /api/v1/reports
 * with name/created_at/status), this screen is actually a metrics
 * dashboard ("Reports & Analytics") backed by GET /api/v1/dashboard/metrics
 * — there is NO table of reports here at all. The real report list/catalog
 * concept lives at /reports/catalog (see ReportCatalogPage.js).
 *
 * Actions: "Build new report" CTA (data-testid="build-new-report-cta") →
 * navigates to /reports/builder; "Export" (client-side JSON blob download,
 * filename `praxis-report-{date}.json`); an icon-only reload/spinner
 * button (no text).
 */
class ReportsPage {
  static URL = '/reports';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.buildNewReportBtn = page.getByTestId('build-new-report-cta');
    this.exportBtn = page.getByRole('button', { name: /Export/i });
    // Confirmed via live DOM: the reload control is a plain
    // `<div onClick={load}>` wrapping the icon, NOT a <button> — clicking
    // the aria-label="reload" icon directly bubbles the click to that div.
    this.reloadBtn = page.locator('[aria-label="reload"]');

    this.spinner = page.locator('.ant-spin-spinning');
  }

  async goto() {
    await this.page.goto(ReportsPage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.buildNewReportBtn).toBeVisible();
    // The page can legitimately render two simultaneous spinners while
    // loading (a small one in the reload icon + a large one in the main
    // content area) — `.not.toBeVisible()` requires strict-mode single-
    // element resolution and throws when both are present. Assert on the
    // count instead so it works regardless of how many spinners are up.
    await expect(this.spinner).toHaveCount(0, { timeout: 15_000 });
  }

  async clickBuildNewReport() {
    await this.buildNewReportBtn.click();
    await this.page.waitForURL(/\/reports\/builder$/);
  }

  async clickExport() {
    await this.exportBtn.click();
  }

  async reload() {
    await this.reloadBtn.click();
    await expect(this.spinner).toHaveCount(0, { timeout: 15_000 });
  }
}

module.exports = { ReportsPage };
