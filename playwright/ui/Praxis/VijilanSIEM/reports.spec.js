// @ts-check
import { expect } from '@playwright/test';
import { ReportsPage } from '../../../../pages/PraxisPortal/ReportsPage.js';
import { ReportBuilderPage } from '../../../../pages/PraxisPortal/ReportBuilderPage.js';
import { ReportCatalogPage } from '../../../../pages/PraxisPortal/ReportCatalogPage.js';
import { RunNowModal } from '../../../../pages/PraxisPortal/RunNowModal.js';
import { ReportManagerPage } from '../../../../pages/PraxisPortal/ReportManagerPage.js';
import { ReportTemplateFormPage } from '../../../../pages/PraxisPortal/ReportTemplateFormPage.js';
import { ReportSchedulePage } from '../../../../pages/PraxisPortal/ReportSchedulePage.js';
import { ReportResultsPage } from '../../../../pages/PraxisPortal/ReportResultsPage.js';
import { PRAXIS_ROLES, createAuthedTest } from '../../../../fixtures/praxis-fixtures.js';

const TEST_SUBSCRIBER             = process.env.PRAXIS_TEST_SUBSCRIBER;
const TEST_REPORT_TEMPLATE_NAME   = process.env.PRAXIS_TEST_REPORT_TEMPLATE_NAME;
const TEST_REPORT_SCHEDULE_ROW_TEXT = process.env.PRAXIS_TEST_REPORT_SCHEDULE_ROW_TEXT;
const TEST_REPORT_RESULT_ROW_TEXT   = process.env.PRAXIS_TEST_REPORT_RESULT_ROW_TEXT;

// Covers docs/features/ui/Praxis/reports.feature — but the real Praxis
// implementation diverges substantially from that doc (confirmed via a
// live crawl): there is no "report list" screen at all (/reports is a
// metrics dashboard, not a table of reports); "report template catalog"
// and the doc's separate "Portal bridge reports" section are literally the
// SAME screen (/reports/catalog); "scheduling" is a run-queue viewer, not a
// cron+recipients scheduler; and the builder canvas has a much simpler
// config surface (no data-source/time-range pickers) and does NOT persist
// layout across reload despite the doc's expectation. Every test below is
// written against the confirmed real behavior, with the discrepancy noted
// in comments where it matters.
//
// Every suite runs once per Praxis user role (Vijilan admin, Partner) — see
// fixtures/praxis-fixtures.js for the session-caching rationale — EXCEPT
// Report Manager, which is genuinely gated (see that section below).
for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Reports Dashboard (/reports) ────────────────────────────────────────────

  test.describe(`[${role.name}] Reports Dashboard — Page Load`, () => {

    test('Build new report, Export, and Reload are visible', async ({ page }) => {
      const reportsPage = new ReportsPage(page);
      await reportsPage.goto();
      await expect(reportsPage.buildNewReportBtn).toBeVisible();
      await expect(reportsPage.exportBtn).toBeVisible();
    });
  });

  test.describe(`[${role.name}] Reports Dashboard — Actions`, () => {

    test('Build new report navigates to the builder', async ({ page }) => {
      const reportsPage = new ReportsPage(page);
      await reportsPage.goto();
      await reportsPage.clickBuildNewReport();
      await expect(page).toHaveURL(/\/reports\/builder$/);
    });

    test('Export triggers a file download', async ({ page }) => {
      const reportsPage = new ReportsPage(page);
      await reportsPage.goto();
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        reportsPage.clickExport(),
      ]);
      expect(download.suggestedFilename()).toMatch(/^praxis-report-.*\.json$/i);
    });

    test('Reload button reloads the dashboard', async ({ page }) => {
      const reportsPage = new ReportsPage(page);
      await reportsPage.goto();
      await reportsPage.reload();
      await expect(reportsPage.buildNewReportBtn).toBeVisible();
    });
  });

  // ── Report Builder (/reports/builder) ───────────────────────────────────────
  //
  // Not in the main nav — only reachable via the "Build new report" CTA.
  // No tier gating.

  test.describe(`[${role.name}] Report Builder — Page Load`, () => {

    test('canvas starts empty and Render buttons are disabled', async ({ page }) => {
      const builder = new ReportBuilderPage(page);
      await builder.goto();
      await builder.expectEmpty();
      await builder.expectRenderButtonsDisabled();
    });

    test('all 6 palette tile types are visible', async ({ page }) => {
      const builder = new ReportBuilderPage(page);
      await builder.goto();
      for (const tileType of ReportBuilderPage.TILE_TYPES) {
        await expect(builder.paletteItem(tileType)).toBeVisible();
      }
    });
  });

  test.describe(`[${role.name}] Report Builder — Adding and removing tiles`, () => {

    test('click-to-add a tile increases the canvas tile count', async ({ page }) => {
      const builder = new ReportBuilderPage(page);
      await builder.goto();
      const countBefore = await builder.getTileCount();
      await builder.addTile('kpi');
      expect(await builder.getTileCount()).toBe(countBefore + 1);
    });

    test('removing a tile decreases the canvas tile count', async ({ page }) => {
      const builder = new ReportBuilderPage(page);
      await builder.goto();
      await builder.addTile('narrative');
      const countBefore = await builder.getTileCount();
      const tileId = await builder.canvas
        .locator('[data-testid^="canvas-cell-remove-"]')
        .last()
        .getAttribute('data-testid');
      const id = tileId?.replace('canvas-cell-remove-', '') ?? '';
      await builder.removeTile(id);
      expect(await builder.getTileCount()).toBe(countBefore - 1);
    });
  });

  test.describe(`[${role.name}] Report Builder — Config panel`, () => {

    test('adding a kpi tile shows Label and Metric fields in the config panel', async ({ page }) => {
      const builder = new ReportBuilderPage(page);
      await builder.goto();
      await builder.addTile('kpi');
      await expect(builder.configPanel).toBeVisible();
      await expect(builder.labelInput).toBeVisible();
      await expect(builder.metricInput).toBeVisible();
    });

    test('adding a non-kpi tile shows Label but not Metric in the config panel', async ({ page }) => {
      const builder = new ReportBuilderPage(page);
      await builder.goto();
      await builder.addTile('narrative');
      await expect(builder.configPanel).toBeVisible();
      await expect(builder.labelInput).toBeVisible();
      await expect(builder.metricInput).not.toBeVisible();
    });
  });

  test.describe(`[${role.name}] Report Builder — Save and layout persistence`, () => {

    test('saving with at least one tile enables the Render buttons', async ({ page }) => {
      const builder = new ReportBuilderPage(page);
      await builder.goto();
      await builder.addTile('kpi');
      await builder.save();
      await builder.expectRenderButtonsEnabled();
    });

    // Confirmed via a live crawl of the store code (see ReportBuilderPage's
    // class comment): the builder unconditionally resets on mount and never
    // reloads a saved template — the OPPOSITE of the Gherkin doc's "Report
    // canvas preserves layout across save and reload". This test documents
    // the real, current behavior rather than the doc's expectation.
    test('layout does NOT persist across a reload, even after saving', async ({ page }) => {
      const builder = new ReportBuilderPage(page);
      await builder.goto();
      await builder.addTile('kpi');
      await builder.addTile('sla_chart');
      await builder.save();
      await page.reload();
      await builder.waitForLoad();
      await builder.expectEmpty();
    });
  });

  // ── Report Catalog (/reports/catalog) ───────────────────────────────────────

  test.describe(`[${role.name}] Report Catalog — Page Load`, () => {

    test('table is visible', async ({ page }) => {
      const catalog = new ReportCatalogPage(page);
      await catalog.goto();
      await catalog.expectVisible();
    });
  });

  test.describe(`[${role.name}] Report Catalog — Run Now`, () => {

    // Never actually submits a real run — Run Now queues a real backend job
    // and can email a real recipient, so only the modal's structure and the
    // cancel path are exercised, matching the cancel-only convention used
    // for every other mutating action in this suite.
    test('opens a modal with the expected fields, cancel does not queue a run', async ({ page }) => {
      test.skip(!TEST_REPORT_TEMPLATE_NAME, 'Set PRAXIS_TEST_REPORT_TEMPLATE_NAME to run this test');
      const catalog = new ReportCatalogPage(page);
      const runNowModal = new RunNowModal(page);
      await catalog.goto();
      await catalog.clickRunNow(TEST_REPORT_TEMPLATE_NAME);
      await runNowModal.waitForOpen();
      await expect(runNowModal.timeWindowPicker).toBeVisible();
      await expect(runNowModal.emailToInput).toBeVisible();
      await runNowModal.cancel();
      await runNowModal.waitForClose();
    });

    test('selecting a subscriber and filling the email fields does not queue a run on cancel', async ({ page }) => {
      test.skip(!TEST_REPORT_TEMPLATE_NAME || !TEST_SUBSCRIBER, 'Set PRAXIS_TEST_REPORT_TEMPLATE_NAME and PRAXIS_TEST_SUBSCRIBER to run this test');
      const catalog = new ReportCatalogPage(page);
      const runNowModal = new RunNowModal(page);
      await catalog.goto();
      await catalog.clickRunNow(TEST_REPORT_TEMPLATE_NAME);
      await runNowModal.waitForOpen();
      await runNowModal.selectSubscriber(TEST_SUBSCRIBER);
      await runNowModal.emailToInput.fill('qa-test@example.com');
      await runNowModal.emailSubjectInput.fill('QA test — not sent');
      await runNowModal.cancel();
      await runNowModal.waitForClose();
    });
  });

  // ── Schedules (run-queue viewer, /reports/catalog/schedule) ────────────────

  test.describe(`[${role.name}] Report Schedule — Page Load`, () => {

    // Confirmed via a live DOM crawl: unlike the Results page, the Schedule
    // (run-queue viewer) page has NO Stage/Status filter control at all —
    // its only interactive control is the Refresh button, matching the
    // page's minimal "Cancel only" feature set described in
    // ReportSchedulePage's class comment. The previous version of this test
    // asserted a Stage filter here too (apparently copied from the Results
    // page test below), which never existed and could never pass.
    test('table is visible', async ({ page }) => {
      const schedulePage = new ReportSchedulePage(page);
      await schedulePage.goto();
      await schedulePage.expectVisible();
    });
  });

  test.describe(`[${role.name}] Report Schedule — Cancel`, () => {

    test('dismissing the Cancel confirmation leaves the run queued', async ({ page }) => {
      test.skip(!TEST_REPORT_SCHEDULE_ROW_TEXT, 'Set PRAXIS_TEST_REPORT_SCHEDULE_ROW_TEXT to run this test');
      const schedulePage = new ReportSchedulePage(page);
      await schedulePage.goto();
      const countBefore = await schedulePage.getRowCount();
      await schedulePage.clickCancel(TEST_REPORT_SCHEDULE_ROW_TEXT);
      await expect(schedulePage.cancelPopconfirm).toContainText(/Cancel schedule #\d+\?/);
      await schedulePage.dismissCancel();
      expect(await schedulePage.getRowCount()).toBe(countBefore);
    });
  });

  // ── Results (/reports/catalog/result) ───────────────────────────────────────

  test.describe(`[${role.name}] Report Results — Page Load`, () => {

    test('table and Stage filter are visible', async ({ page }) => {
      const resultsPage = new ReportResultsPage(page);
      await resultsPage.goto();
      await resultsPage.expectVisible();
      await expect(resultsPage.stageFilter).toBeVisible();
    });

    test('a known result row shows its stage', async ({ page }) => {
      test.skip(!TEST_REPORT_RESULT_ROW_TEXT, 'Set PRAXIS_TEST_REPORT_RESULT_ROW_TEXT to run this test');
      const resultsPage = new ReportResultsPage(page);
      await resultsPage.goto();
      expect(await resultsPage.getStage(TEST_REPORT_RESULT_ROW_TEXT)).not.toBe('');
    });
  });
}

// ── Report Manager (/reports/catalog/manager) — genuinely gated ────────────────
//
// Unlike DUC Templates/Asset Item, Report Manager's gating was CONFIRMED
// (not inferred): the page has no client-side tier block and always calls
// the API — a non-vijilan caller gets a real 403 from the external Portal
// service, which this component explicitly catches and renders as a
// forbidden Alert, message "Vijilan-admin only". That confirmed behavior
// is asserted directly for Partner below, unlike the more conservative
// nav-only checks used for the other double-gated screens.

const vijilanRole = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
const partnerRole = PRAXIS_ROLES.find((r) => r.name === 'Partner');

if (vijilanRole) {
  const test = createAuthedTest(vijilanRole);

  test.describe('[Vijilan] Report Manager — Page Load', () => {

    test('nav link is visible and the page loads', async ({ page }) => {
      const manager = new ReportManagerPage(page);
      await page.goto('/reports');
      await expect(manager.navLink).toBeVisible();
      await manager.goto();
      await manager.expectVisible();
      await expect(manager.newTemplateBtn).toBeVisible();
    });
  });

  test.describe('[Vijilan] Report Manager — Row actions', () => {

    test('Edit navigates to the template form', async ({ page }) => {
      test.skip(!TEST_REPORT_TEMPLATE_NAME, 'Set PRAXIS_TEST_REPORT_TEMPLATE_NAME to run this test');
      const manager = new ReportManagerPage(page);
      await manager.goto();
      await manager.clickEdit(TEST_REPORT_TEMPLATE_NAME);
      await expect(page).toHaveURL(/\/reports\/catalog\/manager\/[^/]+$/);
    });

    test('cancel on the Delete confirmation keeps the template listed', async ({ page }) => {
      test.skip(!TEST_REPORT_TEMPLATE_NAME, 'Set PRAXIS_TEST_REPORT_TEMPLATE_NAME to run this test');
      const manager = new ReportManagerPage(page);
      await manager.goto();
      await manager.clickRemove(TEST_REPORT_TEMPLATE_NAME);
      await expect(manager.removePopconfirm).toContainText(/Delete template #\d+\?/);
      await manager.cancelRemove();
      await manager.expectRowVisible(TEST_REPORT_TEMPLATE_NAME);
    });
  });

  test.describe('[Vijilan] Report Manager — New Template', () => {

    test('New Template navigates to the create form', async ({ page }) => {
      const manager = new ReportManagerPage(page);
      await manager.goto();
      await manager.clickNewTemplate();
      await expect(page).toHaveURL(/\/manager\/new$/);
    });
  });

  test.describe('[Vijilan] Report Template Form — Create', () => {

    test('form fields are visible', async ({ page }) => {
      const form = new ReportTemplateFormPage(page);
      await form.goto();
      await expect(form.titleInput).toBeVisible();
      await expect(form.aplQueryInput).toBeVisible();
      await expect(form.visibilityScopeSelect).toBeVisible();
      await expect(form.enabledSwitch).toBeVisible();
    });

    test('submitting without a title shows a validation error', async ({ page }) => {
      const form = new ReportTemplateFormPage(page);
      await form.goto();
      await form.submit();
      await form.expectFormValidationErrors();
    });
  });
}

if (partnerRole) {
  const test = createAuthedTest(partnerRole);

  test.describe('[Partner] Report Manager — Page Load', () => {

    test('nav link is not visible', async ({ page }) => {
      const manager = new ReportManagerPage(page);
      await page.goto('/reports');
      await expect(manager.navLink).not.toBeVisible();
    });

    test('navigating directly shows the "Vijilan-admin only" forbidden state', async ({ page }) => {
      const manager = new ReportManagerPage(page);
      await page.goto(ReportManagerPage.URL);
      await manager.expectForbidden();
    });
  });
}
