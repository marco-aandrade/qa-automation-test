// @ts-check
import { test as base, expect } from '@playwright/test';
import { ExceptionsPage } from '../../../pages/PraxisPortal/ExceptionsPage.js';
import { ExceptionModal } from '../../../pages/PraxisPortal/ExceptionModal.js';
import { RelatedExceptionsModal } from '../../../pages/PraxisPortal/RelatedExceptionsModal.js';
import { PRAXIS_ROLES, createAuthedTest, getRoleStorageState, BASE_URL } from '../../../fixtures/praxis-fixtures.js';

const TEST_SUBSCRIBER       = process.env.PRAXIS_TEST_SUBSCRIBER;
const TEST_PARTNER_COMPANY  = process.env.PRAXIS_TEST_PARTNER_COMPANY;
const TEST_EXCEPTION_DETECTION_NAME = process.env.PRAXIS_TEST_EXCEPTION_DETECTION_NAME;

// Every suite below runs once per Praxis user role (Vijilan admin, Partner)
// — see fixtures/praxis-fixtures.js for the session-caching rationale.
// /exceptions has NO backend tier gating (confirmed) — any authenticated
// tier can view/CRUD it, same no-gating pattern as Cribl/PSA/Assets/DUC
// Library, so unlike DUC Templates this runs fully dual-role.
for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Page Load ────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Exceptions — Page Load`, () => {

    test('table and toolbar are visible', async ({ page }) => {
      const exceptionsPage = new ExceptionsPage(page);
      await exceptionsPage.goto();
      await exceptionsPage.expectVisible();
      await expect(exceptionsPage.newExceptionBtn).toBeVisible();
      await expect(exceptionsPage.refreshBtn).toBeVisible();
      await expect(exceptionsPage.exportCsvBtn).toBeVisible();
    });

    test('search and filter controls are visible', async ({ page }) => {
      const exceptionsPage = new ExceptionsPage(page);
      await exceptionsPage.goto();
      await expect(exceptionsPage.searchInput).toBeVisible();
      await expect(exceptionsPage.detectionFilter).toBeVisible();
      await expect(exceptionsPage.subscriberFilter).toBeVisible();
    });
  });

  // ── Search ─────────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Exceptions — Search`, () => {

    test('search with no match shows empty state', async ({ page }) => {
      const exceptionsPage = new ExceptionsPage(page);
      await exceptionsPage.goto();
      await exceptionsPage.search('__NO_MATCH_XYZ_99999__');
      await exceptionsPage.expectNoResults();
    });

    test('search by known detection narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_EXCEPTION_DETECTION_NAME, 'Set PRAXIS_TEST_EXCEPTION_DETECTION_NAME to run this test');
      const exceptionsPage = new ExceptionsPage(page);
      await exceptionsPage.goto();
      const totalBefore = await exceptionsPage.getRowCount();
      await exceptionsPage.search(TEST_EXCEPTION_DETECTION_NAME);
      await exceptionsPage.expectRowVisible(TEST_EXCEPTION_DETECTION_NAME);
      await exceptionsPage.clearSearch();
      expect(await exceptionsPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── Filter by Detection & Subscriber ─────────────────────────────────────────

  test.describe(`[${role.name}] Exceptions — Filter by Detection and Subscriber`, () => {

    test('filter by detection narrows or maintains row count', async ({ page }) => {
      test.skip(!TEST_EXCEPTION_DETECTION_NAME, 'Set PRAXIS_TEST_EXCEPTION_DETECTION_NAME to run this test');
      const exceptionsPage = new ExceptionsPage(page);
      await exceptionsPage.goto();
      const totalBefore = await exceptionsPage.getRowCount();
      await exceptionsPage.filterByDetection(TEST_EXCEPTION_DETECTION_NAME);
      const totalAfter = await exceptionsPage.getRowCount();
      expect(totalAfter).toBeLessThanOrEqual(totalBefore);
      await exceptionsPage.clearDetectionFilter();
      expect(await exceptionsPage.getRowCount()).toBe(totalBefore);
    });

    test('filter by subscriber scopes to that subscriber only', async ({ page }) => {
      test.skip(!TEST_SUBSCRIBER, 'Set PRAXIS_TEST_SUBSCRIBER to run this test');
      const exceptionsPage = new ExceptionsPage(page);
      await exceptionsPage.goto();
      await exceptionsPage.filterBySubscriber(TEST_SUBSCRIBER);
      const rows = page.locator('.ant-table-tbody .ant-table-row');
      const count = await rows.count();
      if (count > 0) {
        await expect(rows.first()).toContainText(TEST_SUBSCRIBER);
      }
      await exceptionsPage.clearSubscriberFilter();
    });
  });

  // ── New Exception Modal ──────────────────────────────────────────────────────

  test.describe(`[${role.name}] Exceptions — New Exception Modal`, () => {

    test('opens modal in create mode with correct title and button', async ({ page }) => {
      const exceptionsPage = new ExceptionsPage(page);
      const modal = new ExceptionModal(page);
      await exceptionsPage.goto();
      await exceptionsPage.clickNewException();
      await modal.waitForOpen('create');
      await expect(modal.okBtn).toHaveText('Create');
      await modal.cancel();
    });

    test('submitting empty form shows validation errors', async ({ page }) => {
      const exceptionsPage = new ExceptionsPage(page);
      const modal = new ExceptionModal(page);
      await exceptionsPage.goto();
      await exceptionsPage.clickNewException();
      await modal.waitForOpen('create');
      await modal.submit();
      await modal.expectFormValidationErrors();
      await modal.cancel();
    });

    test('cancel closes modal without creating an exception', async ({ page }) => {
      const exceptionsPage = new ExceptionsPage(page);
      const modal = new ExceptionModal(page);
      await exceptionsPage.goto();
      const countBefore = await exceptionsPage.getRowCount();
      await exceptionsPage.clickNewException();
      await modal.waitForOpen('create');
      await modal.cancel();
      await modal.waitForClose();
      expect(await exceptionsPage.getRowCount()).toBe(countBefore);
    });

    test('Add condition button is clickable and keeps the modal open', async ({ page }) => {
      const exceptionsPage = new ExceptionsPage(page);
      const modal = new ExceptionModal(page);
      await exceptionsPage.goto();
      await exceptionsPage.clickNewException();
      await modal.waitForOpen('create');
      await expect(modal.addConditionBtn).toBeVisible();
      await modal.addCondition();
      await expect(modal.modal).toBeVisible();
      await modal.cancel();
    });
  });

  // ── Row actions ──────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Exceptions — Row actions`, () => {

    test('Related exceptions opens a modal', async ({ page }) => {
      test.skip(!TEST_EXCEPTION_DETECTION_NAME, 'Set PRAXIS_TEST_EXCEPTION_DETECTION_NAME to run this test');
      const exceptionsPage = new ExceptionsPage(page);
      const relatedModal = new RelatedExceptionsModal(page);
      await exceptionsPage.goto();
      await exceptionsPage.clickRelatedExceptions(TEST_EXCEPTION_DETECTION_NAME);
      await relatedModal.waitForOpen();
      await relatedModal.close();
      await relatedModal.waitForClose();
    });

    test('Edit opens the modal in edit mode with Detection/Subscriber disabled', async ({ page }) => {
      test.skip(!TEST_EXCEPTION_DETECTION_NAME, 'Set PRAXIS_TEST_EXCEPTION_DETECTION_NAME to run this test');
      const exceptionsPage = new ExceptionsPage(page);
      const modal = new ExceptionModal(page);
      await exceptionsPage.goto();
      await exceptionsPage.clickEdit(TEST_EXCEPTION_DETECTION_NAME);
      await modal.waitForOpen('edit');
      await expect(modal.okBtn).toHaveText('Save');
      await modal.expectDetectionFieldDisabled();
      await modal.expectSubscriberFieldDisabled();
      await modal.cancel();
      await modal.waitForClose();
    });

    test('cancel on the Remove confirmation keeps the exception listed', async ({ page }) => {
      test.skip(!TEST_EXCEPTION_DETECTION_NAME, 'Set PRAXIS_TEST_EXCEPTION_DETECTION_NAME to run this test');
      const exceptionsPage = new ExceptionsPage(page);
      await exceptionsPage.goto();
      await exceptionsPage.clickRemove(TEST_EXCEPTION_DETECTION_NAME);
      await expect(exceptionsPage.removePopconfirm).toContainText('Remove this exception?');
      await exceptionsPage.cancelRemove();
      await exceptionsPage.expectRowVisible(TEST_EXCEPTION_DETECTION_NAME);
    });
  });

  // ── Export CSV ─────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Exceptions — Export CSV`, () => {

    test('Export CSV triggers a file download with .csv extension', async ({ page }) => {
      const exceptionsPage = new ExceptionsPage(page);
      await exceptionsPage.goto();
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        exceptionsPage.clickExportCsv(),
      ]);
      expect(download.suggestedFilename()).toMatch(/\.csv$/i);
    });
  });

  // ── Refresh ────────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Exceptions — Refresh`, () => {

    test('refresh button reloads the table', async ({ page }) => {
      const exceptionsPage = new ExceptionsPage(page);
      await exceptionsPage.goto();
      await exceptionsPage.refresh();
      await exceptionsPage.expectVisible();
    });
  });

  if (role.name === 'Partner') {
    test.describe(`[${role.name}] Exceptions — Tenant Scope`, () => {
      test('every exception visible in the list belongs to the partner\'s own company', async ({ page }) => {
        test.skip(!TEST_PARTNER_COMPANY, 'Set PRAXIS_TEST_PARTNER_COMPANY to run this test');
        const exceptionsPage = new ExceptionsPage(page);
        await exceptionsPage.goto();
        const rows = page.locator('.ant-table-tbody .ant-table-row');
        const count = await rows.count();
        test.skip(count === 0, 'No exceptions visible to this partner in the environment');
        for (let i = 0; i < count; i++) {
          await expect(rows.nth(i)).toContainText(TEST_PARTNER_COMPANY);
        }
      });
    });
  }
}

// ── Cross-role comparison (Vijilan vs. Partner) ─────────────────────────────────
//
// Same rationale as the equivalent Tickets/Assets suites: runs both roles'
// sessions side by side in one test — Vijilan's global view can never be
// smaller than a Partner's tenant-scoped subset of it.

base.describe('Exceptions — Vijilan vs Partner Tenant Scope', () => {

  base('Vijilan sees at least as many exceptions as Partner', async ({ browser }) => {
    const vijilanRole = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
    const partnerRole = PRAXIS_ROLES.find((r) => r.name === 'Partner');
    base.skip(
      !vijilanRole?.email || !vijilanRole?.password || !partnerRole?.email || !partnerRole?.password,
      'Both PRAXIS_VIJILAN_USER* and PRAXIS_PARTNER_USER* must be set to run this comparison',
    );

    const vijilanContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(vijilanRole, browser) });
    const partnerContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(partnerRole, browser) });

    try {
      const vijilanExceptions = new ExceptionsPage(await vijilanContext.newPage());
      await vijilanExceptions.goto();
      const vijilanTotal = await vijilanExceptions.getTotalCount();

      const partnerExceptions = new ExceptionsPage(await partnerContext.newPage());
      await partnerExceptions.goto();
      const partnerTotal = await partnerExceptions.getTotalCount();

      expect(vijilanTotal).toBeGreaterThanOrEqual(partnerTotal);
    } finally {
      await vijilanContext.close();
      await partnerContext.close();
    }
  });
});
