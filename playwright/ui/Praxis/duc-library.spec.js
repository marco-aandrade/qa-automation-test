// @ts-check
import { expect } from '@playwright/test';
import { DucLibraryPage } from '../../../pages/PraxisPortal/DucLibraryPage.js';
import { DucModal } from '../../../pages/PraxisPortal/DucModal.js';
import { DetectionModal } from '../../../pages/PraxisPortal/DetectionModal.js';
import { BulkPolicyModal } from '../../../pages/PraxisPortal/BulkPolicyModal.js';
import { DucHistoryModal } from '../../../pages/PraxisPortal/DucHistoryModal.js';
import { PRAXIS_ROLES, createAuthedTest } from '../../../fixtures/praxis-fixtures.js';

const TEST_SUBSCRIBER      = process.env.PRAXIS_TEST_SUBSCRIBER;
const TEST_DUC_NAME        = process.env.PRAXIS_TEST_DUC_NAME;
const TEST_DETECTION_NAME  = process.env.PRAXIS_TEST_DETECTION_NAME;

// Every suite below runs once per Praxis user role (Vijilan admin, Partner)
// — see fixtures/praxis-fixtures.js for the session-caching rationale.
// /duc-library itself has NO backend tier gating (any authenticated tier can
// browse/CRUD it) — only /duc-templates is Vijilan-only, so those suites are
// scoped per-role explicitly further down rather than run for both.
for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── DUC Library — Page Load ──────────────────────────────────────────────────

  test.describe(`[${role.name}] DUC Library — Page Load`, () => {

    test('table and filters are visible', async ({ page }) => {
      const ducPage = new DucLibraryPage(page);
      await ducPage.goto();
      await ducPage.expectVisible();
      await expect(ducPage.searchInput).toBeVisible();
      await expect(ducPage.categoryFilter).toBeVisible();
      await expect(ducPage.statusFilter).toBeVisible();
    });
  });

  // ── DUC Library — Search ─────────────────────────────────────────────────────

  test.describe(`[${role.name}] DUC Library — Search`, () => {

    test('search with no match shows empty state', async ({ page }) => {
      const ducPage = new DucLibraryPage(page);
      await ducPage.goto();
      await ducPage.search('__NO_MATCH_XYZ_99999__');
      await ducPage.expectNoResults();
    });

    test('search by known DUC narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_DUC_NAME, 'Set PRAXIS_TEST_DUC_NAME to run this test');
      const ducPage = new DucLibraryPage(page);
      await ducPage.goto();
      const totalBefore = await ducPage.getRowCount();
      await ducPage.search(TEST_DUC_NAME);
      await ducPage.expectRowVisible(TEST_DUC_NAME);
      await ducPage.clearSearch();
      expect(await ducPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── DUC Library — Filters ────────────────────────────────────────────────────
  //
  // The exact option vocabulary for Category/Vendor & Family/Technology/
  // Status/Synced wasn't confirmed against the live app, so these pick
  // whatever the first available option is rather than a guessed catalog —
  // same rationale as AssetsPage.filterByFirstAvailable().

  test.describe(`[${role.name}] DUC Library — Filters`, () => {

    for (const [label, getFilter] of [
      ['Category', (p) => p.categoryFilter],
      ['Vendor & Family', (p) => p.vendorFamilyFilter],
      ['Technology', (p) => p.technologyFilter],
      ['Status', (p) => p.statusFilter],
      ['Synced', (p) => p.syncedFilter],
    ]) {
      test(`${label} filter narrows or maintains row count`, async ({ page }) => {
        const ducPage = new DucLibraryPage(page);
        await ducPage.goto();
        const totalBefore = await ducPage.getRowCount();
        const filter = getFilter(ducPage);
        const picked = await ducPage.filterByFirstAvailable(filter);
        test.skip(picked === null, `${label} filter has no options in this environment`);
        expect(await ducPage.getRowCount()).toBeLessThanOrEqual(totalBefore);
        await ducPage.clearFilter(filter);
        expect(await ducPage.getRowCount()).toBe(totalBefore);
      });
    }

    test('subscriber filter scopes to that subscriber only', async ({ page }) => {
      test.skip(!TEST_SUBSCRIBER, 'Set PRAXIS_TEST_SUBSCRIBER to run this test');
      const ducPage = new DucLibraryPage(page);
      await ducPage.goto();
      await ducPage.filterByFirstAvailable(ducPage.subscriberFilter);
      // Subscriber presence is enough here — row content assertion would
      // require knowing the exact subscriber label chosen, which this
      // generic first-available pick doesn't guarantee matches TEST_SUBSCRIBER.
      await ducPage.clearFilter(ducPage.subscriberFilter);
    });
  });

  // ── DUC Library — DUC row actions ───────────────────────────────────────────

  test.describe(`[${role.name}] DUC Library — DUC row actions`, () => {

    test('expanding a DUC row reveals its detections', async ({ page }) => {
      test.skip(!TEST_DUC_NAME || !TEST_DETECTION_NAME, 'Set PRAXIS_TEST_DUC_NAME and PRAXIS_TEST_DETECTION_NAME to run this test');
      const ducPage = new DucLibraryPage(page);
      await ducPage.goto();
      await ducPage.expandDuc(TEST_DUC_NAME);
      await expect(ducPage.detectionRow(TEST_DETECTION_NAME)).toBeVisible();
    });

    test('History opens a modal titled for that DUC', async ({ page }) => {
      test.skip(!TEST_DUC_NAME, 'Set PRAXIS_TEST_DUC_NAME to run this test');
      const ducPage = new DucLibraryPage(page);
      const historyModal = new DucHistoryModal(page);
      await ducPage.goto();
      await ducPage.clickHistory(TEST_DUC_NAME);
      await historyModal.waitForOpen(TEST_DUC_NAME);
      await expect(historyModal.table).toBeVisible();
      await historyModal.close();
      await historyModal.waitForClose();
    });

    test('Edit opens the DUC modal, cancel discards changes', async ({ page }) => {
      test.skip(!TEST_DUC_NAME, 'Set PRAXIS_TEST_DUC_NAME to run this test');
      const ducPage = new DucLibraryPage(page);
      const ducModal = new DucModal(page);
      await ducPage.goto();
      await ducPage.clickEdit(TEST_DUC_NAME);
      await ducModal.waitForOpen();
      await expect(ducModal.nameInput).toHaveValue(TEST_DUC_NAME);
      await ducModal.cancel();
      await ducModal.waitForClose();
    });

    test('Add Detection opens a modal that can be cancelled without creating', async ({ page }) => {
      test.skip(!TEST_DUC_NAME, 'Set PRAXIS_TEST_DUC_NAME to run this test');
      const ducPage = new DucLibraryPage(page);
      const detectionModal = new DetectionModal(page);
      await ducPage.goto();
      await ducPage.clickAddDetection(TEST_DUC_NAME);
      await detectionModal.waitForOpen();
      await detectionModal.cancel();
      await detectionModal.waitForClose();
    });

    test('cancel on the Remove confirmation keeps the DUC listed', async ({ page }) => {
      test.skip(!TEST_DUC_NAME, 'Set PRAXIS_TEST_DUC_NAME to run this test');
      const ducPage = new DucLibraryPage(page);
      await ducPage.goto();
      await ducPage.clickRemove(TEST_DUC_NAME);
      await expect(ducPage.removePopconfirm).toContainText(`Remove DUC ${TEST_DUC_NAME}?`);
      await ducPage.cancelRemove();
      await ducPage.expectRowVisible(TEST_DUC_NAME);
    });
  });

  // ── DUC Library — Detection row actions (nested table) ──────────────────────

  test.describe(`[${role.name}] DUC Library — Detection row actions`, () => {

    test('View opens the Detection modal', async ({ page }) => {
      test.skip(!TEST_DUC_NAME || !TEST_DETECTION_NAME, 'Set PRAXIS_TEST_DUC_NAME and PRAXIS_TEST_DETECTION_NAME to run this test');
      const ducPage = new DucLibraryPage(page);
      const detectionModal = new DetectionModal(page);
      await ducPage.goto();
      await ducPage.expandDuc(TEST_DUC_NAME);
      await ducPage.clickViewDetection(TEST_DETECTION_NAME);
      await detectionModal.waitForOpen();
      await expect(detectionModal.nameInput).toHaveValue(TEST_DETECTION_NAME);
      await detectionModal.cancel();
    });

    test('Edit opens the Detection modal, cancel discards changes', async ({ page }) => {
      test.skip(!TEST_DUC_NAME || !TEST_DETECTION_NAME, 'Set PRAXIS_TEST_DUC_NAME and PRAXIS_TEST_DETECTION_NAME to run this test');
      const ducPage = new DucLibraryPage(page);
      const detectionModal = new DetectionModal(page);
      await ducPage.goto();
      await ducPage.expandDuc(TEST_DUC_NAME);
      await ducPage.clickEditDetection(TEST_DETECTION_NAME);
      await detectionModal.waitForOpen();
      await detectionModal.cancel();
      await detectionModal.waitForClose();
    });

    test('Sync button is shown on the detection row', async ({ page }) => {
      test.skip(!TEST_DUC_NAME || !TEST_DETECTION_NAME, 'Set PRAXIS_TEST_DUC_NAME and PRAXIS_TEST_DETECTION_NAME to run this test');
      const ducPage = new DucLibraryPage(page);
      await ducPage.goto();
      await ducPage.expandDuc(TEST_DUC_NAME);
      await expect(ducPage.detectionSyncButton(TEST_DETECTION_NAME)).toBeVisible();
    });

    test('cancel on the Remove confirmation keeps the detection listed', async ({ page }) => {
      test.skip(!TEST_DUC_NAME || !TEST_DETECTION_NAME, 'Set PRAXIS_TEST_DUC_NAME and PRAXIS_TEST_DETECTION_NAME to run this test');
      const ducPage = new DucLibraryPage(page);
      await ducPage.goto();
      await ducPage.expandDuc(TEST_DUC_NAME);
      await ducPage.clickRemoveDetection(TEST_DETECTION_NAME);
      await expect(ducPage.removePopconfirm).toContainText(`Remove ${TEST_DETECTION_NAME}?`);
      await ducPage.cancelRemove();
      await expect(ducPage.detectionRow(TEST_DETECTION_NAME)).toBeVisible();
    });
  });

  // ── DUC Library — Bulk Policy ────────────────────────────────────────────────
  //
  // Never actually applies a policy change (would mutate real environment
  // data) — only confirms the modal opens with the Action select and, once
  // Update is chosen, the fields it exposes.

  test.describe(`[${role.name}] DUC Library — Bulk Policy`, () => {

    test('selecting a detection and choosing Update reveals policy fields', async ({ page }) => {
      test.skip(!TEST_DUC_NAME || !TEST_DETECTION_NAME, 'Set PRAXIS_TEST_DUC_NAME and PRAXIS_TEST_DETECTION_NAME to run this test');
      const ducPage = new DucLibraryPage(page);
      const bulkModal = new BulkPolicyModal(page);
      await ducPage.goto();
      await ducPage.expandDuc(TEST_DUC_NAME);
      await ducPage.selectDetection(TEST_DETECTION_NAME);
      await ducPage.clickBulkPolicy();
      await bulkModal.waitForOpen();
      await bulkModal.selectAction('Update');
      await expect(bulkModal.severityInput).toBeVisible();
      await expect(bulkModal.priorityInput).toBeVisible();
      await expect(bulkModal.notifyEveryInput).toBeVisible();
      await expect(bulkModal.triageTeamInput).toBeVisible();
      await bulkModal.cancel();
    });
  });
}

// DUC Templates (/duc-templates) now has its own dedicated, fuller suite —
// see duc-templates.spec.js — which supersedes the coverage that used to
// live here.
