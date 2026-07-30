// @ts-check
import { test as base, expect } from '@playwright/test';
import { ExceptionsPage } from '../../../../pages/PraxisPortal/ExceptionsPage.js';
import { ExceptionEditPage } from '../../../../pages/PraxisPortal/ExceptionEditPage.js';
import { RelatedExceptionsModal } from '../../../../pages/PraxisPortal/RelatedExceptionsModal.js';
import { PRAXIS_ROLES, createAuthedTest, getRoleStorageState, BASE_URL } from '../../../../fixtures/praxis-fixtures.js';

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
      // Exclude the collapsible "Detection Use Case" group/summary row
      // (e.g. "Ungrouped 100") from the position-sensitive check below —
      // it has no row actions, whereas every real exception row does;
      // see ExceptionsPage.expandAllGroups() for the full explanation.
      const rows = page.locator('.ant-table-tbody .ant-table-row').filter({
        has: page.locator('button').filter({ has: page.locator('[aria-label="edit"]') }),
      });
      const count = await rows.count();
      if (count > 0) {
        await expect(rows.first()).toContainText(TEST_SUBSCRIBER);
      }
      await exceptionsPage.clearSubscriberFilter();
    });
  });

  // ── New Exception Page ──────────────────────────────────────────────────────
  //
  // Confirmed live: "New Exception" no longer opens an `.ant-modal` — it
  // navigates to the dedicated /exceptions/new route instead (same
  // modal → routed-page redesign already confirmed and handled for DUC
  // Library's Edit/View actions — see ExceptionEditPage.js and
  // DucEditPage.js/DetectionEditPage.js for the equivalent). This is treated
  // as an intentional product redesign, not an app bug (see
  // .qa-run/exceptions/03-bug-reports.md).

  test.describe(`[${role.name}] Exceptions — New Exception Page`, () => {

    test('opens the New Exception page with correct title and Save button', async ({ page }) => {
      const exceptionsPage = new ExceptionsPage(page);
      const exceptionEditPage = new ExceptionEditPage(page);
      await exceptionsPage.goto();
      await exceptionsPage.clickNewException();
      await exceptionEditPage.waitForOpen('create');
      // Unlike the old modal, Save always reads "Save" in both create and
      // edit mode — there is no "Create" vs. "Save" distinction on this page.
      await expect(exceptionEditPage.saveBtn).toBeVisible();
      await exceptionEditPage.cancel();
    });

    test('submitting empty form shows validation errors', async ({ page }) => {
      const exceptionsPage = new ExceptionsPage(page);
      const exceptionEditPage = new ExceptionEditPage(page);
      await exceptionsPage.goto();
      await exceptionsPage.clickNewException();
      await exceptionEditPage.waitForOpen('create');
      await exceptionEditPage.submit();
      await exceptionEditPage.expectFormValidationErrors();
      await exceptionEditPage.cancel();
    });

    test('cancel navigates back to the list without creating an exception', async ({ page }) => {
      const exceptionsPage = new ExceptionsPage(page);
      const exceptionEditPage = new ExceptionEditPage(page);
      await exceptionsPage.goto();
      const countBefore = await exceptionsPage.getRowCount();
      await exceptionsPage.clickNewException();
      await exceptionEditPage.waitForOpen('create');
      await exceptionEditPage.cancel();
      await exceptionEditPage.waitForClose();
      // Cancel navigates back via the SPA router (not a full page load), so
      // there's a race where waitForTableLoad()'s spinner check can run
      // before the list route has even re-mounted/re-fetched — confirmed
      // live: `.ant-spin-spinning` isn't visible yet at that instant, so the
      // "not visible" check passes immediately and expandAllGroups() finds
      // 0 rows to expand, well before the real data (re)arrives. Poll
      // waitForTableLoad()+getRowCount() together so re-collapsed groups
      // keep getting re-expanded until the real row count settles.
      await expect.poll(async () => {
        await exceptionsPage.waitForTableLoad();
        return exceptionsPage.getRowCount();
      }, { timeout: 15_000 }).toBe(countBefore);
    });

    test('Add condition button is clickable and keeps the page open', async ({ page }) => {
      const exceptionsPage = new ExceptionsPage(page);
      const exceptionEditPage = new ExceptionEditPage(page);
      await exceptionsPage.goto();
      await exceptionsPage.clickNewException();
      await exceptionEditPage.waitForOpen('create');
      // The Conditions builder's Attribute options (and therefore the whole
      // builder, including "condition"/"parenthesis ( )") are derived from
      // the chosen Detection's schema, so the builder isn't rendered at all
      // on a blank form — a Detection must be selected first. Confirmed
      // live: choosing any Detection immediately renders the builder with
      // one default condition row already present, and "condition" enabled.
      await exceptionEditPage.selectFirstDetection();
      await expect(exceptionEditPage.addConditionBtn).toBeVisible();
      await expect(exceptionEditPage.addConditionBtn).toBeEnabled();
      const rowsBefore = await exceptionEditPage.conditionValueInputs.count();
      await exceptionEditPage.addCondition();
      await expect(exceptionEditPage.conditionValueInputs).toHaveCount(rowsBefore + 1);
      expect(page.url()).toMatch(/\/exceptions\/new/);
      await exceptionEditPage.cancel();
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

    // Confirmed live: Edit navigates to /exceptions/:id/edit rather than
    // opening an in-place modal — see ExceptionEditPage.js. The old modal's
    // "Detection/Subscriber disabled in edit mode" is now expressed as "no
    // editable Detection/Subscriber fields at all, shown read-only in an
    // info banner instead" — same underlying guarantee (can't reassign
    // scope on an existing exception), different UI.
    test('Edit opens the Exception edit page with Detection/Subscriber shown read-only', async ({ page }) => {
      test.skip(!TEST_EXCEPTION_DETECTION_NAME, 'Set PRAXIS_TEST_EXCEPTION_DETECTION_NAME to run this test');
      const exceptionsPage = new ExceptionsPage(page);
      const exceptionEditPage = new ExceptionEditPage(page);
      await exceptionsPage.goto();
      await exceptionsPage.clickEdit(TEST_EXCEPTION_DETECTION_NAME);
      await exceptionEditPage.waitForOpen('edit');
      await expect(exceptionEditPage.saveBtn).toBeVisible();
      // No editable Scope card/selects on the edit route at all.
      await expect(exceptionEditPage.detectionSelect).toHaveCount(0);
      await expect(exceptionEditPage.subscriberSelect).toHaveCount(0);
      await expect(exceptionEditPage.infoAlert).toContainText(TEST_EXCEPTION_DETECTION_NAME);
      await exceptionEditPage.cancel();
      await exceptionEditPage.waitForClose();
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
        // Exclude the collapsible "Detection Use Case" group/summary row
        // (e.g. "Ungrouped 5") — it has no row actions, whereas every
        // real exception row does; see
        // ExceptionsPage.expandAllGroups() for the full explanation.
        // Without this, rows.nth(0) is that summary row (text like
        // "Ungrouped5"), not an actual exception, which is what made this
        // assertion look like a tenant-scoping leak.
        const rows = page.locator('.ant-table-tbody .ant-table-row').filter({
          has: page.locator('button').filter({ has: page.locator('[aria-label="edit"]') }),
        });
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
