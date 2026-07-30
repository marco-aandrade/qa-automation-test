// @ts-check
import { expect } from '@playwright/test';
import { CriblPage, CRIBL_STATUS_OPTIONS } from '../../../../pages/PraxisPortal/CriblPage.js';
import { CriblWorkerModal } from '../../../../pages/PraxisPortal/CriblWorkerModal.js';
import { CriblWorkspacesPage } from '../../../../pages/PraxisPortal/CriblWorkspacesPage.js';
import { CriblPacksPage } from '../../../../pages/PraxisPortal/CriblPacksPage.js';
import { PRAXIS_ROLES, createAuthedTest } from '../../../../fixtures/praxis-fixtures.js';

// Data-dependent tests — skipped when unset rather than assumed present,
// same convention as PRAXIS_TEST_CONNECTOR_NAME in connectors.spec.js.
const TEST_WORKER          = process.env.PRAXIS_TEST_CRIBL_WORKER_NAME;
const TEST_MISMATCH_WORKER = process.env.PRAXIS_TEST_CRIBL_MISMATCH_WORKER;
const TEST_WORKSPACE       = process.env.PRAXIS_TEST_CRIBL_WORKSPACE;

// Every suite below runs once per Praxis user role (Vijilan admin, Partner)
// — see fixtures/praxis-fixtures.js for the session-caching rationale.
for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Page Load ────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Cribl Workers — Page Load`, () => {

    test('workers table and toolbar are visible', async ({ page }) => {
      const criblPage = new CriblPage(page);
      await criblPage.goto();
      await criblPage.expectVisible();
      await expect(criblPage.newWorkerBtn).toBeVisible();
      await expect(criblPage.refreshBtn).toBeVisible();
    });

    test('search, status filter, and export controls are visible', async ({ page }) => {
      const criblPage = new CriblPage(page);
      await criblPage.goto();
      await expect(criblPage.searchInput).toBeVisible();
      await expect(criblPage.statusFilter).toBeVisible();
      await expect(criblPage.exportBtn).toBeVisible();
    });

    test('worker row shows status, worker name, and version columns', async ({ page }) => {
      const criblPage = new CriblPage(page);
      await criblPage.goto();
      test.skip(!TEST_WORKER, 'Set PRAXIS_TEST_CRIBL_WORKER_NAME to run this test');
      await criblPage.expectRowVisible(TEST_WORKER);
      expect(await criblPage.getStatus(TEST_WORKER)).not.toBe('');
      expect(await criblPage.getVersion(TEST_WORKER)).not.toBe('');
    });
  });

  // ── Search & Filter ────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Cribl Workers — Search`, () => {

    test('search by worker name narrows results', async ({ page }) => {
      const criblPage = new CriblPage(page);
      await criblPage.goto();
      test.skip(!TEST_WORKER, 'Set PRAXIS_TEST_CRIBL_WORKER_NAME to run this test');
      await criblPage.search(TEST_WORKER);
      await criblPage.expectRowVisible(TEST_WORKER);
    });

    test('search with no match shows empty state', async ({ page }) => {
      const criblPage = new CriblPage(page);
      await criblPage.goto();
      await criblPage.search('__NO_MATCH_XYZ_99999__');
      await criblPage.expectNoResults();
    });

    test('clearing search restores full result set', async ({ page }) => {
      const criblPage = new CriblPage(page);
      await criblPage.goto();
      const totalBefore = await criblPage.getRowCount();
      await criblPage.search('__NO_MATCH_XYZ_99999__');
      await criblPage.clearSearch();
      expect(await criblPage.getRowCount()).toBe(totalBefore);
    });
  });

  test.describe(`[${role.name}] Cribl Workers — Filter by Status`, () => {

    for (const status of CRIBL_STATUS_OPTIONS) {
      test(`filter by status: "${status}" shows only matching rows`, async ({ page }) => {
        const criblPage = new CriblPage(page);
        await criblPage.goto();
        await criblPage.filterByStatus(status);
        const rows = page.locator('.ant-table-tbody .ant-table-row');
        const count = await rows.count();
        if (count === 0) {
          await criblPage.expectNoResults();
        } else {
          for (let i = 0; i < Math.min(count, 5); i++) {
            await expect(rows.nth(i).locator('td').nth(1)).toContainText(status);
          }
        }
        await criblPage.clearStatusFilter();
      });
    }
  });

  // ── Version comparison (streamer vs leader) ───────────────────────────────
  //
  // The originating Gherkin (CRUD-cribl-worker.feature) describes a green/red
  // color comparison per direction (greater/lower/equal). The implemented
  // Praxis UI does not do that: it shows a single orange mismatch indicator
  // (row class `cribl-row-mismatch` + a warning icon with tooltip "Worker
  // version differs from leader version") when versions differ, and no
  // highlight at all when they match. These tests assert the actual behavior.

  test.describe(`[${role.name}] Cribl Workers — Version mismatch highlighting`, () => {

    test('worker with a version mismatch is highlighted', async ({ page }) => {
      test.skip(!TEST_MISMATCH_WORKER, 'Set PRAXIS_TEST_CRIBL_MISMATCH_WORKER to run this test');
      const criblPage = new CriblPage(page);
      await criblPage.goto();
      expect(await criblPage.hasVersionMismatchHighlight(TEST_MISMATCH_WORKER)).toBe(true);
      await expect(criblPage.versionMismatchIcon(TEST_MISMATCH_WORKER)).toBeVisible();
    });

    test('worker with matching version has no mismatch highlight', async ({ page }) => {
      test.skip(!TEST_WORKER, 'Set PRAXIS_TEST_CRIBL_WORKER_NAME to run this test');
      const criblPage = new CriblPage(page);
      await criblPage.goto();
      expect(await criblPage.hasVersionMismatchHighlight(TEST_WORKER)).toBe(false);
    });
  });

  // ── Create Worker Modal ────────────────────────────────────────────────────

  test.describe(`[${role.name}] Cribl Workers — Create Worker Modal`, () => {

    test('opens modal with workspace field and Create button', async ({ page }) => {
      const criblPage = new CriblPage(page);
      const modal = new CriblWorkerModal(page);
      await criblPage.goto();
      await criblPage.clickNewWorker();
      await modal.waitForOpen();
      await modal.expectOpenForCreate();
      await modal.expectWorkspaceFieldVisible();
      await modal.cancel();
    });

    test('submitting without a workspace shows validation errors', async ({ page }) => {
      const criblPage = new CriblPage(page);
      const modal = new CriblWorkerModal(page);
      await criblPage.goto();
      await criblPage.clickNewWorker();
      await modal.waitForOpen();
      await modal.submit();
      await modal.expectFormValidationErrors();
      await modal.cancel();
    });

    test('cancel closes modal without creating a worker', async ({ page }) => {
      const criblPage = new CriblPage(page);
      const modal = new CriblWorkerModal(page);
      await criblPage.goto();
      const countBefore = await criblPage.getRowCount();
      await criblPage.clickNewWorker();
      await modal.waitForOpen();
      await modal.cancel();
      await modal.waitForClose();
      expect(await criblPage.getRowCount()).toBe(countBefore);
    });

    test('worker name and collector ID fields are optional and editable', async ({ page }) => {
      const criblPage = new CriblPage(page);
      const modal = new CriblWorkerModal(page);
      await criblPage.goto();
      await criblPage.clickNewWorker();
      await modal.waitForOpen();
      await modal.fillWorkerName('qa-worker-optional-name');
      await modal.fillCollectorId('qa-collector-id');
      await expect(modal.workerNameInput).toHaveValue('qa-worker-optional-name');
      await expect(modal.collectorIdInput).toHaveValue('qa-collector-id');
      await modal.cancel();
    });
  });

  // ── Remove Worker ──────────────────────────────────────────────────────────
  //
  // Removal marks a real worker as removed and can deprovision its pairing in
  // Cribl Manage — never confirmed here (would mutate/destroy real
  // environment data). Only the visibility and cancel paths are exercised,
  // matching the Delete coverage pattern in connectors.spec.js.
  //
  // CRUD-cribl-worker.feature ("[Partner] Not show remove Cribl worker
  // Button") expects the Remove action hidden for partner-tier users. The
  // implemented frontend (app/cribl/page.tsx) renders it unconditionally for
  // any authenticated user who can reach /cribl — no tier/role check gates it
  // client-side. Running this suite under the Partner role therefore
  // documents that actual, currently ungated behavior (the button IS
  // visible) rather than the doc's expectation — a future fix (or
  // confirmation that the backend enforces authorization independently of
  // the UI) should show up here as a changed result, not a silently-passing
  // assumption.

  test.describe(`[${role.name}] Cribl Workers — Remove`, () => {

    test('Remove button is shown on worker rows', async ({ page }) => {
      test.skip(!TEST_WORKER, 'Set PRAXIS_TEST_CRIBL_WORKER_NAME to run this test');
      const criblPage = new CriblPage(page);
      await criblPage.goto();
      await expect(criblPage.removeButton(TEST_WORKER)).toBeVisible();
    });

    test('cancel on the Remove confirmation keeps the worker listed with status unchanged', async ({ page }) => {
      test.skip(!TEST_WORKER, 'Set PRAXIS_TEST_CRIBL_WORKER_NAME to run this test');
      const criblPage = new CriblPage(page);
      await criblPage.goto();
      const statusBefore = await criblPage.getStatus(TEST_WORKER);
      await criblPage.clickRemove(TEST_WORKER);
      await expect(criblPage.removePopconfirm).toContainText(`Remove worker ${TEST_WORKER}?`);
      await criblPage.cancelRemove();
      await criblPage.expectRowVisible(TEST_WORKER);
      expect(await criblPage.getStatus(TEST_WORKER)).toBe(statusBefore);
    });
  });

  // ── Refresh ────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Cribl Workers — Refresh`, () => {

    test('refresh button reloads the table', async ({ page }) => {
      const criblPage = new CriblPage(page);
      await criblPage.goto();
      await criblPage.refresh();
      await criblPage.expectVisible();
    });
  });

  // ── Export ─────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Cribl Workers — Export`, () => {

    test('export menu offers CSV and TSV options', async ({ page }) => {
      const criblPage = new CriblPage(page);
      await criblPage.goto();
      await criblPage.openExportMenu();
      await expect(criblPage.exportCsvOption).toBeVisible();
      await expect(criblPage.exportTsvOption).toBeVisible();
    });
  });

  // ── Workspaces page ────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Cribl Workspaces — Page Load`, () => {

    test('workspaces table is visible', async ({ page }) => {
      const workspacesPage = new CriblWorkspacesPage(page);
      await workspacesPage.goto();
      await workspacesPage.expectVisible();
    });

    test('workspace row shows a per-status worker summary', async ({ page }) => {
      test.skip(!TEST_WORKSPACE, 'Set PRAXIS_TEST_CRIBL_WORKSPACE to run this test');
      const workspacesPage = new CriblWorkspacesPage(page);
      await workspacesPage.goto();
      await workspacesPage.expectRowVisible(TEST_WORKSPACE);
      expect(await workspacesPage.workersSummaryTags(TEST_WORKSPACE).count()).toBeGreaterThan(0);
    });
  });

  // ── Packs page ─────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Cribl Packs — Page Load`, () => {

    test('packs table is visible', async ({ page }) => {
      const packsPage = new CriblPacksPage(page);
      await packsPage.goto();
      await packsPage.expectVisible();
    });
  });
}
