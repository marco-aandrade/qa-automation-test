// @ts-check
import { test as base, expect } from '@playwright/test';
import { AssetsPage } from '../../../../pages/PraxisPortal/AssetsPage.js';
import { AssetBulkActionModal } from '../../../../pages/PraxisPortal/AssetBulkActionModal.js';
import { AssetDiscoverModal } from '../../../../pages/PraxisPortal/AssetDiscoverModal.js';
import { AssetDetailPage } from '../../../../pages/PraxisPortal/AssetDetailPage.js';
import { AssetEventsPage } from '../../../../pages/PraxisPortal/AssetEventsPage.js';
import { DevicesPage } from '../../../../pages/PraxisPortal/DevicesPage.js';
import { DeviceModal } from '../../../../pages/PraxisPortal/DeviceModal.js';
import { PRAXIS_ROLES, createAuthedTest, getRoleStorageState, BASE_URL } from '../../../../fixtures/praxis-fixtures.js';

const TEST_SUBSCRIBER            = process.env.PRAXIS_TEST_SUBSCRIBER;
const TEST_PARTNER_COMPANY       = process.env.PRAXIS_TEST_PARTNER_COMPANY;
const TEST_ASSET_INFO_SOURCE     = process.env.PRAXIS_TEST_ASSET_INFO_SOURCE;
const TEST_ASSET_ID              = process.env.PRAXIS_TEST_ASSET_ID;
const TEST_ASSET_EVENTS_ELIGIBLE_ID = process.env.PRAXIS_TEST_ASSET_EVENTS_ELIGIBLE_ID;
const TEST_ASSET_OUT_OF_SCOPE_ID = process.env.PRAXIS_TEST_ASSET_OUT_OF_SCOPE_ID;
const TEST_DEVICE_NAME           = process.env.PRAXIS_TEST_DEVICE_NAME;

// Every suite below runs once per Praxis user role (Vijilan admin, Partner)
// — see fixtures/praxis-fixtures.js for the session-caching rationale.
for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Assets — Page Load ─────────────────────────────────────────────────────

  test.describe(`[${role.name}] Assets — Page Load`, () => {

    test('table, stat cards, and toolbar are visible', async ({ page }) => {
      const assetsPage = new AssetsPage(page);
      await assetsPage.goto();
      await assetsPage.expectVisible();
      await expect(assetsPage.discoverBtn).toBeVisible();
      await expect(assetsPage.refreshBtn).toBeVisible();
      await expect(assetsPage.exportCsvBtn).toBeVisible();
      expect(await assetsPage.statCards.count()).toBeGreaterThan(0);
    });

    test('search and filter controls are visible', async ({ page }) => {
      const assetsPage = new AssetsPage(page);
      await assetsPage.goto();
      await expect(assetsPage.searchInput).toBeVisible();
      await expect(assetsPage.statusFilter).toBeVisible();
      await expect(assetsPage.typeFilter).toBeVisible();
      await expect(assetsPage.vendorFilter).toBeVisible();
      await expect(assetsPage.subscriberFilter).toBeVisible();
    });
  });

  // ── Assets — Search ────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Assets — Search`, () => {

    test('search with no match shows empty state', async ({ page }) => {
      const assetsPage = new AssetsPage(page);
      await assetsPage.goto();
      await assetsPage.search('__NO_MATCH_XYZ_99999__');
      await assetsPage.expectNoResults();
    });

    test('search by known asset narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_ASSET_INFO_SOURCE, 'Set PRAXIS_TEST_ASSET_INFO_SOURCE to run this test');
      const assetsPage = new AssetsPage(page);
      await assetsPage.goto();
      const totalBefore = await assetsPage.getRowCount();
      await assetsPage.search(TEST_ASSET_INFO_SOURCE);
      await assetsPage.expectRowVisible(TEST_ASSET_INFO_SOURCE);
      await assetsPage.clearSearch();
      expect(await assetsPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── Assets — Filter by Status, Type, Vendor ─────────────────────────────────
  //
  // The exact option vocabulary for these filters wasn't confirmed against
  // the live app (only the stat cards' keys were, e.g. "Awaiting
  // Activation" / "Unmanaged" — which may not match the filter's rendered
  // labels 1:1). Rather than hardcode a guessed catalog, these tests pick
  // whatever the first available option is and assert the mechanism works
  // (narrows or maintains, restores on clear), skipping cleanly if a filter
  // has no options in this environment.

  test.describe(`[${role.name}] Assets — Filter by Status, Type, Vendor`, () => {

    test('status filter narrows or maintains row count', async ({ page }) => {
      const assetsPage = new AssetsPage(page);
      await assetsPage.goto();
      const totalBefore = await assetsPage.getRowCount();
      const picked = await assetsPage.filterByFirstAvailable(assetsPage.statusFilter);
      test.skip(picked === null, 'Status filter has no options in this environment');
      expect(await assetsPage.getRowCount()).toBeLessThanOrEqual(totalBefore);
      await assetsPage.clearStatusFilter();
      expect(await assetsPage.getRowCount()).toBe(totalBefore);
    });

    test('type filter narrows or maintains row count', async ({ page }) => {
      const assetsPage = new AssetsPage(page);
      await assetsPage.goto();
      const totalBefore = await assetsPage.getRowCount();
      const picked = await assetsPage.filterByFirstAvailable(assetsPage.typeFilter);
      test.skip(picked === null, 'Type filter has no options in this environment');
      expect(await assetsPage.getRowCount()).toBeLessThanOrEqual(totalBefore);
      await assetsPage.clearTypeFilter();
      expect(await assetsPage.getRowCount()).toBe(totalBefore);
    });

    test('vendor filter narrows or maintains row count', async ({ page }) => {
      const assetsPage = new AssetsPage(page);
      await assetsPage.goto();
      const totalBefore = await assetsPage.getRowCount();
      const picked = await assetsPage.filterByFirstAvailable(assetsPage.vendorFilter);
      test.skip(picked === null, 'Vendor filter has no options in this environment');
      expect(await assetsPage.getRowCount()).toBeLessThanOrEqual(totalBefore);
      await assetsPage.clearVendorFilter();
      expect(await assetsPage.getRowCount()).toBe(totalBefore);
    });

    test('subscriber filter scopes to that subscriber only', async ({ page }) => {
      test.skip(!TEST_SUBSCRIBER, 'Set PRAXIS_TEST_SUBSCRIBER to run this test');
      const assetsPage = new AssetsPage(page);
      await assetsPage.goto();
      await assetsPage.filterBySubscriber(TEST_SUBSCRIBER);
      const rows = page.locator('.ant-table-tbody .ant-table-row');
      const count = await rows.count();
      if (count > 0) {
        await expect(rows.first()).toContainText(TEST_SUBSCRIBER);
      }
      await assetsPage.clearSubscriberFilter();
    });
  });

  // ── Assets — Row actions ────────────────────────────────────────────────────

  test.describe(`[${role.name}] Assets — Row actions`, () => {

    test('view button navigates to the asset detail page', async ({ page }) => {
      test.skip(!TEST_ASSET_INFO_SOURCE, 'Set PRAXIS_TEST_ASSET_INFO_SOURCE to run this test');
      const assetsPage = new AssetsPage(page);
      await assetsPage.goto();
      // Narrow to the target row first: the unfiltered list can span many
      // pages (e.g. thousands of assets for the Vijilan role), and the
      // known asset is not guaranteed to land on the first page.
      await assetsPage.search(TEST_ASSET_INFO_SOURCE);
      await assetsPage.openAsset(TEST_ASSET_INFO_SOURCE);
      await expect(page).toHaveURL(/\/assets\/[^/]+$/);
    });

    test('check events button navigates to the asset events page', async ({ page }) => {
      test.skip(!TEST_ASSET_INFO_SOURCE, 'Set PRAXIS_TEST_ASSET_INFO_SOURCE to run this test');
      const assetsPage = new AssetsPage(page);
      await assetsPage.goto();
      // See comment above: narrow via search before locating the row.
      await assetsPage.search(TEST_ASSET_INFO_SOURCE);
      await assetsPage.clickCheckEvents(TEST_ASSET_INFO_SOURCE);
      await expect(page).toHaveURL(/\/events$/);
    });

    test('cancel on the Remove confirmation keeps the asset listed with status unchanged', async ({ page }) => {
      test.skip(!TEST_ASSET_INFO_SOURCE, 'Set PRAXIS_TEST_ASSET_INFO_SOURCE to run this test');
      const assetsPage = new AssetsPage(page);
      await assetsPage.goto();
      // See comment above: narrow via search before locating the row.
      await assetsPage.search(TEST_ASSET_INFO_SOURCE);
      const statusBefore = await assetsPage.getStatus(TEST_ASSET_INFO_SOURCE);
      await assetsPage.clickRemove(TEST_ASSET_INFO_SOURCE);
      await expect(assetsPage.removePopconfirm).toContainText(`Remove ${TEST_ASSET_INFO_SOURCE}?`);
      await assetsPage.cancelRemove();
      await assetsPage.expectRowVisible(TEST_ASSET_INFO_SOURCE);
      expect(await assetsPage.getStatus(TEST_ASSET_INFO_SOURCE)).toBe(statusBefore);
    });
  });

  // ── Assets — Bulk Action ─────────────────────────────────────────────────────
  //
  // Never actually applies Activate/Remove (would mutate real environment
  // data) — only confirms the modal opens with the right selection count and
  // options, matching the cancel-only convention used for every other
  // destructive/mutating flow in this suite (Connectors, Credentials, Cribl).

  test.describe(`[${role.name}] Assets — Bulk Action`, () => {

    test('selecting a row and opening Bulk Action shows both options for that one asset', async ({ page }) => {
      test.skip(!TEST_ASSET_INFO_SOURCE, 'Set PRAXIS_TEST_ASSET_INFO_SOURCE to run this test');
      const assetsPage = new AssetsPage(page);
      const bulkModal = new AssetBulkActionModal(page);
      await assetsPage.goto();
      // See comment in "Row actions" above: narrow via search before
      // locating the row (unfiltered list can span many pages).
      await assetsPage.search(TEST_ASSET_INFO_SOURCE);
      await assetsPage.selectRow(TEST_ASSET_INFO_SOURCE);
      await assetsPage.clickBulkAction();
      await bulkModal.waitForOpen(1);
      await expect(bulkModal.activateOption).toBeVisible();
      await expect(bulkModal.removeOption).toBeVisible();
      await bulkModal.cancel();
    });
  });

  // ── Assets — Discover ────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Assets — Discover`, () => {

    test('Discover opens a modal that can be cancelled', async ({ page }) => {
      const assetsPage = new AssetsPage(page);
      const discoverModal = new AssetDiscoverModal(page);
      await assetsPage.goto();
      await assetsPage.clickDiscover();
      await discoverModal.waitForOpen();
      await discoverModal.cancel();
      await discoverModal.waitForClose();
    });
  });

  // ── Assets — Export CSV ──────────────────────────────────────────────────────

  test.describe(`[${role.name}] Assets — Export CSV`, () => {

    test('Export CSV triggers a file download with .csv extension', async ({ page }) => {
      const assetsPage = new AssetsPage(page);
      await assetsPage.goto();
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        assetsPage.clickExportCsv(),
      ]);
      expect(download.suggestedFilename()).toMatch(/\.csv$/i);
    });
  });

  // ── Assets — Refresh ──────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Assets — Refresh`, () => {

    test('refresh button reloads the table', async ({ page }) => {
      const assetsPage = new AssetsPage(page);
      await assetsPage.goto();
      await assetsPage.refresh();
      await assetsPage.expectVisible();
    });
  });

  // ── Asset Detail ─────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Asset Detail`, () => {

    test('detail page loads for a known asset id', async ({ page }) => {
      test.skip(!TEST_ASSET_ID, 'Set PRAXIS_TEST_ASSET_ID to run this test');
      const detailPage = new AssetDetailPage(page);
      await detailPage.goto(TEST_ASSET_ID);
      await detailPage.waitForLoaded();
      await detailPage.expectVisible();
    });

    test('Edit button is disabled (known placeholder, not yet implemented)', async ({ page }) => {
      test.skip(!TEST_ASSET_ID, 'Set PRAXIS_TEST_ASSET_ID to run this test');
      const detailPage = new AssetDetailPage(page);
      await detailPage.goto(TEST_ASSET_ID);
      await detailPage.waitForLoaded();
      await detailPage.expectEditDisabled();
    });

    test('Check Events is enabled for an eligible asset type and navigates to its events page', async ({ page }) => {
      test.skip(!TEST_ASSET_EVENTS_ELIGIBLE_ID, 'Set PRAXIS_TEST_ASSET_EVENTS_ELIGIBLE_ID to run this test');
      const detailPage = new AssetDetailPage(page);
      await detailPage.goto(TEST_ASSET_EVENTS_ELIGIBLE_ID);
      await detailPage.waitForLoaded();
      await detailPage.expectCheckEventsEnabled();
      await detailPage.clickCheckEvents();
      await expect(page).toHaveURL(/\/events$/);
    });

    test('History tab is reachable', async ({ page }) => {
      test.skip(!TEST_ASSET_ID, 'Set PRAXIS_TEST_ASSET_ID to run this test');
      const detailPage = new AssetDetailPage(page);
      await detailPage.goto(TEST_ASSET_ID);
      await detailPage.waitForLoaded();
      await detailPage.openHistoryTab();
    });

    test('cancel on the Remove confirmation keeps the asset detail page unchanged', async ({ page }) => {
      test.skip(!TEST_ASSET_ID, 'Set PRAXIS_TEST_ASSET_ID to run this test');
      const detailPage = new AssetDetailPage(page);
      await detailPage.goto(TEST_ASSET_ID);
      await detailPage.waitForLoaded();
      await detailPage.clickRemove();
      await expect(detailPage.removePopconfirm).toBeVisible();
      await detailPage.cancelRemove();
      await detailPage.expectVisible();
    });
  });

  // ── Asset Detail — Tenant scope (role-differentiated) ───────────────────────
  //
  // Same convention established for Tickets: PRAXIS_TEST_ASSET_OUT_OF_SCOPE_ID
  // names a real asset belonging to a different partner than the Partner-role
  // test account. Vijilan has no tenant restriction (assets_and_devices.feature:
  // "Vijilan-tier user can see assets across all partners") and opens it
  // normally; Partner is expected to hit the same load-error surface as an
  // inaccessible ticket. That error surface is NOT confirmed live for Assets
  // specifically — see the caveat on AssetDetailPage.expectLoadError().

  if (role.name === 'Vijilan') {
    test.describe(`[${role.name}] Asset Detail — Tenant Scope`, () => {
      test('Vijilan can open an asset that belongs to a different partner tenant', async ({ page }) => {
        test.skip(!TEST_ASSET_OUT_OF_SCOPE_ID, 'Set PRAXIS_TEST_ASSET_OUT_OF_SCOPE_ID to run this test');
        const detailPage = new AssetDetailPage(page);
        await detailPage.goto(TEST_ASSET_OUT_OF_SCOPE_ID);
        await detailPage.expectVisible();
      });
    });
  }

  if (role.name === 'Partner') {
    test.describe(`[${role.name}] Asset Detail — Tenant Scope`, () => {
      test('Partner cannot open an asset that belongs to a different partner tenant', async ({ page }) => {
        test.skip(!TEST_ASSET_OUT_OF_SCOPE_ID, 'Set PRAXIS_TEST_ASSET_OUT_OF_SCOPE_ID to run this test');
        const detailPage = new AssetDetailPage(page);
        await detailPage.goto(TEST_ASSET_OUT_OF_SCOPE_ID);
        await detailPage.expectLoadError();
      });

      test('every asset visible in the list belongs to the partner\'s own company', async ({ page }) => {
        test.skip(!TEST_PARTNER_COMPANY, 'Set PRAXIS_TEST_PARTNER_COMPANY to run this test');
        const assetsPage = new AssetsPage(page);
        await assetsPage.goto();
        const rows = page.locator('.ant-table-tbody .ant-table-row');
        const count = await rows.count();
        test.skip(count === 0, 'No assets visible to this partner in the environment');
        for (let i = 0; i < count; i++) {
          await expect(rows.nth(i)).toContainText(TEST_PARTNER_COMPANY);
        }
      });
    });
  }

  // ── Asset Events page ────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Asset Events`, () => {

    test('events page loads directly by asset id and can be refreshed', async ({ page }) => {
      test.skip(!TEST_ASSET_ID, 'Set PRAXIS_TEST_ASSET_ID to run this test');
      const eventsPage = new AssetEventsPage(page);
      await eventsPage.goto(TEST_ASSET_ID);
      await eventsPage.expectVisible();
      await eventsPage.refresh();
      await eventsPage.expectVisible();
    });
  });

  // ── Devices — Page Load ──────────────────────────────────────────────────────

  test.describe(`[${role.name}] Devices — Page Load`, () => {

    test('table and toolbar are visible', async ({ page }) => {
      const devicesPage = new DevicesPage(page);
      await devicesPage.goto();
      await devicesPage.expectVisible();
      await expect(devicesPage.newDeviceBtn).toBeVisible();
      await expect(devicesPage.importCsvBtn).toBeVisible();
      await expect(devicesPage.refreshBtn).toBeVisible();
    });

    test('search and filter controls are visible', async ({ page }) => {
      const devicesPage = new DevicesPage(page);
      await devicesPage.goto();
      await expect(devicesPage.searchInput).toBeVisible();
      await expect(devicesPage.statusFilter).toBeVisible();
      await expect(devicesPage.typeFilter).toBeVisible();
      await expect(devicesPage.vendorFilter).toBeVisible();
      await expect(devicesPage.subscriberFilter).toBeVisible();
    });
  });

  // ── Devices — Search & Filter ────────────────────────────────────────────────

  test.describe(`[${role.name}] Devices — Search`, () => {

    test('search with no match shows empty state', async ({ page }) => {
      const devicesPage = new DevicesPage(page);
      await devicesPage.goto();
      await devicesPage.search('__NO_MATCH_XYZ_99999__');
      await devicesPage.expectNoResults();
    });

    test('search by known device narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_DEVICE_NAME, 'Set PRAXIS_TEST_DEVICE_NAME to run this test');
      const devicesPage = new DevicesPage(page);
      await devicesPage.goto();
      const totalBefore = await devicesPage.getRowCount();
      await devicesPage.search(TEST_DEVICE_NAME);
      await devicesPage.expectRowVisible(TEST_DEVICE_NAME);
      await devicesPage.clearSearch();
      expect(await devicesPage.getRowCount()).toBe(totalBefore);
    });
  });

  test.describe(`[${role.name}] Devices — Filter by Status, Type, Vendor`, () => {

    test('status filter narrows or maintains row count', async ({ page }) => {
      const devicesPage = new DevicesPage(page);
      await devicesPage.goto();
      const totalBefore = await devicesPage.getRowCount();
      const picked = await devicesPage.filterByFirstAvailable(devicesPage.statusFilter);
      test.skip(picked === null, 'Status filter has no options in this environment');
      expect(await devicesPage.getRowCount()).toBeLessThanOrEqual(totalBefore);
      await devicesPage.clearStatusFilter();
      expect(await devicesPage.getRowCount()).toBe(totalBefore);
    });

    test('vendor filter narrows or maintains row count', async ({ page }) => {
      const devicesPage = new DevicesPage(page);
      await devicesPage.goto();
      const totalBefore = await devicesPage.getRowCount();
      const picked = await devicesPage.filterByFirstAvailable(devicesPage.vendorFilter);
      test.skip(picked === null, 'Vendor filter has no options in this environment');
      expect(await devicesPage.getRowCount()).toBeLessThanOrEqual(totalBefore);
      await devicesPage.clearVendorFilter();
      expect(await devicesPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── Devices — New Device / Import CSV modals ────────────────────────────────

  test.describe(`[${role.name}] Devices — New Device`, () => {

    test('opens a modal that shows validation errors on empty submit and can be cancelled', async ({ page }) => {
      const devicesPage = new DevicesPage(page);
      const deviceModal = new DeviceModal(page);
      await devicesPage.goto();
      await devicesPage.clickNewDevice();
      await deviceModal.waitForOpen();
      await deviceModal.submit();
      await deviceModal.expectFormValidationErrors();
      await deviceModal.cancel();
      await deviceModal.waitForClose();
    });
  });

  test.describe(`[${role.name}] Devices — Import CSV`, () => {

    test('opens a modal that can be cancelled without importing', async ({ page }) => {
      const devicesPage = new DevicesPage(page);
      const deviceModal = new DeviceModal(page);
      await devicesPage.goto();
      const countBefore = await devicesPage.getRowCount();
      await devicesPage.clickImportCsv();
      await deviceModal.waitForOpen();
      await deviceModal.cancel();
      await deviceModal.waitForClose();
      expect(await devicesPage.getRowCount()).toBe(countBefore);
    });
  });

  // ── Devices — Row actions ────────────────────────────────────────────────────

  test.describe(`[${role.name}] Devices — Row actions`, () => {

    test('edit button opens a modal for the device', async ({ page }) => {
      test.skip(!TEST_DEVICE_NAME, 'Set PRAXIS_TEST_DEVICE_NAME to run this test');
      const devicesPage = new DevicesPage(page);
      const deviceModal = new DeviceModal(page);
      await devicesPage.goto();
      await devicesPage.clickEdit(TEST_DEVICE_NAME);
      await deviceModal.waitForOpen();
      await deviceModal.cancel();
    });

    test('cancel on the Remove confirmation keeps the device listed', async ({ page }) => {
      test.skip(!TEST_DEVICE_NAME, 'Set PRAXIS_TEST_DEVICE_NAME to run this test');
      const devicesPage = new DevicesPage(page);
      await devicesPage.goto();
      await devicesPage.clickRemove(TEST_DEVICE_NAME);
      await expect(devicesPage.removePopconfirm).toContainText('Remove this device?');
      await devicesPage.cancelRemove();
      await devicesPage.expectRowVisible(TEST_DEVICE_NAME);
    });
  });

  // ── Devices — Refresh ─────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Devices — Refresh`, () => {

    test('refresh button reloads the table', async ({ page }) => {
      const devicesPage = new DevicesPage(page);
      await devicesPage.goto();
      await devicesPage.refresh();
      await devicesPage.expectVisible();
    });
  });

  if (role.name === 'Partner') {
    test.describe(`[${role.name}] Devices — Tenant Scope`, () => {
      test('every device visible in the list belongs to the partner\'s own company', async ({ page }) => {
        test.skip(!TEST_PARTNER_COMPANY, 'Set PRAXIS_TEST_PARTNER_COMPANY to run this test');
        const devicesPage = new DevicesPage(page);
        await devicesPage.goto();
        const rows = page.locator('.ant-table-tbody .ant-table-row');
        const count = await rows.count();
        test.skip(count === 0, 'No devices visible to this partner in the environment');
        for (let i = 0; i < count; i++) {
          await expect(rows.nth(i)).toContainText(TEST_PARTNER_COMPANY);
        }
      });
    });
  }

  // Asset Item (/asset-items) now has its own dedicated, fuller suite —
  // see asset-item.spec.js — which supersedes the light nav-visibility-only
  // coverage that used to live here.
}

// ── Cross-role comparison (Vijilan vs. Partner) ─────────────────────────────────
//
// Same rationale as the equivalent Tickets suite: runs both roles' sessions
// side by side in one test to check the actual business rule directly —
// Vijilan's global view can never be smaller than a Partner's tenant-scoped
// subset of it, for both Assets and Devices.

base.describe('Assets and Devices — Vijilan vs Partner Tenant Scope', () => {

  base('Vijilan sees at least as many assets as Partner', async ({ browser }) => {
    const vijilanRole = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
    const partnerRole = PRAXIS_ROLES.find((r) => r.name === 'Partner');
    base.skip(
      !vijilanRole?.email || !vijilanRole?.password || !partnerRole?.email || !partnerRole?.password,
      'Both PRAXIS_VIJILAN_USER* and PRAXIS_PARTNER_USER* must be set to run this comparison',
    );

    const vijilanContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(vijilanRole, browser) });
    const partnerContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(partnerRole, browser) });

    try {
      const vijilanAssets = new AssetsPage(await vijilanContext.newPage());
      await vijilanAssets.goto();
      const vijilanTotal = await vijilanAssets.getTotalCount();

      const partnerAssets = new AssetsPage(await partnerContext.newPage());
      await partnerAssets.goto();
      const partnerTotal = await partnerAssets.getTotalCount();

      expect(vijilanTotal).toBeGreaterThanOrEqual(partnerTotal);
    } finally {
      await vijilanContext.close();
      await partnerContext.close();
    }
  });

  base('Vijilan sees at least as many devices as Partner', async ({ browser }) => {
    const vijilanRole = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
    const partnerRole = PRAXIS_ROLES.find((r) => r.name === 'Partner');
    base.skip(
      !vijilanRole?.email || !vijilanRole?.password || !partnerRole?.email || !partnerRole?.password,
      'Both PRAXIS_VIJILAN_USER* and PRAXIS_PARTNER_USER* must be set to run this comparison',
    );

    const vijilanContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(vijilanRole, browser) });
    const partnerContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(partnerRole, browser) });

    try {
      const vijilanDevices = new DevicesPage(await vijilanContext.newPage());
      await vijilanDevices.goto();
      const vijilanTotal = await vijilanDevices.getTotalCount();

      const partnerDevices = new DevicesPage(await partnerContext.newPage());
      await partnerDevices.goto();
      const partnerTotal = await partnerDevices.getTotalCount();

      expect(vijilanTotal).toBeGreaterThanOrEqual(partnerTotal);
    } finally {
      await vijilanContext.close();
      await partnerContext.close();
    }
  });
});
