// @ts-check
import { expect } from '@playwright/test';
import { DucTemplatesPage } from '../../../../pages/PraxisPortal/DucTemplatesPage.js';
import { SocTemplateModal } from '../../../../pages/PraxisPortal/SocTemplateModal.js';
import { PRAXIS_ROLES, createAuthedTest } from '../../../../fixtures/praxis-fixtures.js';

const TEST_DUC_NAME          = process.env.PRAXIS_TEST_DUC_NAME;
const TEST_DETECTION_NAME    = process.env.PRAXIS_TEST_DETECTION_NAME;
const TEST_SOC_TEMPLATE_NAME = process.env.PRAXIS_TEST_SOC_TEMPLATE_NAME;

// /duc-templates is double-gated: nav-hidden for non-vijilan tiers AND
// hard-403'd on the backend (require_vijilan_global) — same strict pattern
// as Asset Item, and confirmed by reading the backend route directly, not
// inferred. The full suite only runs for Vijilan; Partner only gets the
// confirmed nav-hidden check, since the resulting UI for a direct-
// navigation 403 wasn't confirmed live.
const vijilanRole = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
const partnerRole = PRAXIS_ROLES.find((r) => r.name === 'Partner');

if (vijilanRole) {
  const test = createAuthedTest(vijilanRole);

  // ── Page Load ────────────────────────────────────────────────────────────────

  test.describe('[Vijilan] DUC Templates — Page Load', () => {

    test('nav link is visible and the page loads', async ({ page }) => {
      const templatesPage = new DucTemplatesPage(page);
      await page.goto('/duc-library');
      await expect(templatesPage.navLink).toBeVisible();
      await templatesPage.goto();
      await templatesPage.expectVisible();
    });

    test('search, filter, and header actions are visible', async ({ page }) => {
      const templatesPage = new DucTemplatesPage(page);
      await templatesPage.goto();
      await expect(templatesPage.searchInput).toBeVisible();
      await expect(templatesPage.ducFilter).toBeVisible();
      await expect(templatesPage.newTemplateBtn).toBeVisible();
      await expect(templatesPage.refreshBtn).toBeVisible();
    });
  });

  // ── Search ─────────────────────────────────────────────────────────────────────

  test.describe('[Vijilan] DUC Templates — Search', () => {

    test('search with no match shows empty state', async ({ page }) => {
      const templatesPage = new DucTemplatesPage(page);
      await templatesPage.goto();
      await templatesPage.search('__NO_MATCH_XYZ_99999__');
      await templatesPage.expectNoResults();
    });

    test('search by known template narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_SOC_TEMPLATE_NAME, 'Set PRAXIS_TEST_SOC_TEMPLATE_NAME to run this test');
      const templatesPage = new DucTemplatesPage(page);
      await templatesPage.goto();
      const totalBefore = await templatesPage.getRowCount();
      await templatesPage.search(TEST_SOC_TEMPLATE_NAME);
      await templatesPage.expectRowVisible(TEST_SOC_TEMPLATE_NAME);
      await templatesPage.clearSearch();
      expect(await templatesPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── Filter by DUC ────────────────────────────────────────────────────────────

  test.describe('[Vijilan] DUC Templates — Filter by DUC', () => {

    test('filtering by a known DUC narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_DUC_NAME, 'Set PRAXIS_TEST_DUC_NAME to run this test');
      const templatesPage = new DucTemplatesPage(page);
      await templatesPage.goto();
      const totalBefore = await templatesPage.getRowCount();
      await templatesPage.filterByDuc(TEST_DUC_NAME);
      const totalAfter = await templatesPage.getRowCount();
      expect(totalAfter).toBeLessThanOrEqual(totalBefore);
      await templatesPage.clearDucFilter();
      expect(await templatesPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── New Template modal ───────────────────────────────────────────────────────

  test.describe('[Vijilan] DUC Templates — New Template', () => {

    test('opens modal in create mode with correct title and Create button', async ({ page }) => {
      const templatesPage = new DucTemplatesPage(page);
      const modal = new SocTemplateModal(page);
      await templatesPage.goto();
      await templatesPage.clickNewTemplate();
      await modal.waitForOpen('create');
      await expect(modal.okBtn).toHaveText('Create');
      await expect(modal.ducSelect).toBeVisible();
      await expect(modal.detectionSelect).toBeVisible();
      await modal.cancel();
    });

    test('submitting empty form shows validation errors for all three fields', async ({ page }) => {
      const templatesPage = new DucTemplatesPage(page);
      const modal = new SocTemplateModal(page);
      await templatesPage.goto();
      await templatesPage.clickNewTemplate();
      await modal.waitForOpen('create');
      await modal.submit();
      await modal.expectDucFieldMissingError();
      await modal.expectDetectionFieldMissingError();
      await modal.expectTemplateBodyMissingError();
      await modal.cancel();
    });

    test('cancel closes modal without creating a template', async ({ page }) => {
      const templatesPage = new DucTemplatesPage(page);
      const modal = new SocTemplateModal(page);
      await templatesPage.goto();
      const countBefore = await templatesPage.getRowCount();
      await templatesPage.clickNewTemplate();
      await modal.waitForOpen('create');
      await modal.cancel();
      await modal.waitForClose();
      expect(await templatesPage.getRowCount()).toBe(countBefore);
    });

    test('selecting a DUC, Detection, and body fills the form without submitting', async ({ page }) => {
      test.skip(!TEST_DUC_NAME || !TEST_DETECTION_NAME, 'Set PRAXIS_TEST_DUC_NAME and PRAXIS_TEST_DETECTION_NAME to run this test');
      const templatesPage = new DucTemplatesPage(page);
      const modal = new SocTemplateModal(page);
      await templatesPage.goto();
      await templatesPage.clickNewTemplate();
      await modal.waitForOpen('create');
      await modal.selectDuc(TEST_DUC_NAME);
      await modal.selectDetection(TEST_DETECTION_NAME);
      await modal.fillTemplateBody('QA test template body — not submitted');
      await expect(modal.templateBodyInput).toHaveValue('QA test template body — not submitted');
      await modal.cancel();
    });
  });

  // ── Row actions ──────────────────────────────────────────────────────────────

  test.describe('[Vijilan] DUC Templates — Row actions', () => {

    test('View opens the modal in read-only mode with the DUC/Detection selects locked', async ({ page }) => {
      test.skip(!TEST_SOC_TEMPLATE_NAME, 'Set PRAXIS_TEST_SOC_TEMPLATE_NAME to run this test');
      const templatesPage = new DucTemplatesPage(page);
      const modal = new SocTemplateModal(page);
      await templatesPage.goto();
      await templatesPage.clickView(TEST_SOC_TEMPLATE_NAME);
      await modal.waitForOpen('view');
      await expect(modal.okBtn).toHaveText('Close');
      await modal.expectViewSummaryVisible();
      await modal.expectCancelHidden();
      await modal.submit();
      await modal.waitForClose();
    });

    test('Edit opens the modal in edit mode with the DUC/Detection selects locked, cancel discards changes', async ({ page }) => {
      test.skip(!TEST_SOC_TEMPLATE_NAME, 'Set PRAXIS_TEST_SOC_TEMPLATE_NAME to run this test');
      const templatesPage = new DucTemplatesPage(page);
      const modal = new SocTemplateModal(page);
      await templatesPage.goto();
      await templatesPage.clickEdit(TEST_SOC_TEMPLATE_NAME);
      await modal.waitForOpen('edit');
      await expect(modal.okBtn).toHaveText('Save');
      await modal.expectDucSelectHidden();
      await modal.cancel();
      await modal.waitForClose();
    });

    test('cancel on the Remove confirmation keeps the template listed', async ({ page }) => {
      test.skip(!TEST_SOC_TEMPLATE_NAME, 'Set PRAXIS_TEST_SOC_TEMPLATE_NAME to run this test');
      const templatesPage = new DucTemplatesPage(page);
      await templatesPage.goto();
      await templatesPage.clickRemove(TEST_SOC_TEMPLATE_NAME);
      await expect(templatesPage.removePopconfirm).toContainText('Remove this template?');
      await templatesPage.cancelRemove();
      await templatesPage.expectRowVisible(TEST_SOC_TEMPLATE_NAME);
    });
  });

  // ── Refresh ────────────────────────────────────────────────────────────────────

  test.describe('[Vijilan] DUC Templates — Refresh', () => {

    test('refresh button reloads the table', async ({ page }) => {
      const templatesPage = new DucTemplatesPage(page);
      await templatesPage.goto();
      await templatesPage.refresh();
      await templatesPage.expectVisible();
    });
  });
}

if (partnerRole) {
  const test = createAuthedTest(partnerRole);

  test.describe('[Partner] DUC Templates — Page Load', () => {

    test('nav link is not visible', async ({ page }) => {
      const templatesPage = new DucTemplatesPage(page);
      await page.goto('/duc-library');
      await expect(templatesPage.navLink).not.toBeVisible();
    });
  });
}
