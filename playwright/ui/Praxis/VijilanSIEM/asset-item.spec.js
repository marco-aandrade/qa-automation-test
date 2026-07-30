// @ts-check
import { expect } from '@playwright/test';
import { AssetItemsPage } from '../../../../pages/PraxisPortal/AssetItemsPage.js';
import { PRAXIS_ROLES, createAuthedTest } from '../../../../fixtures/praxis-fixtures.js';

const TEST_ASSET_ITEM_SEARCH_TERM = process.env.PRAXIS_TEST_ASSET_ITEM_SEARCH_TERM;

// /asset-items ("Asset Item") is the strictest-gated Praxis screen crawled
// so far: nav-hidden for non-vijilan tiers AND double-gated on the backend
// (require_vijilan_global + require_vijilan_user — a hard 403, confirmed by
// reading the route definitions directly, not inferred). Unlike DUC
// Library/Exceptions/Assets/Devices (no gating) or even DUC Templates
// (nav + backend gated but that gating was inferred), this is the one
// screen where Partner-tier access is a confirmed, deliberate hard block —
// so the full CRUD-adjacent suite only runs for Vijilan; Partner only gets
// the confirmed nav-hidden check.
const vijilanRole = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
const partnerRole = PRAXIS_ROLES.find((r) => r.name === 'Partner');

if (vijilanRole) {
  const test = createAuthedTest(vijilanRole);

  // ── Page Load ────────────────────────────────────────────────────────────────

  test.describe('[Vijilan] Asset Item — Page Load', () => {

    test('nav link is visible and the page loads', async ({ page }) => {
      const assetItemsPage = new AssetItemsPage(page);
      await page.goto('/assets');
      await expect(assetItemsPage.navLink).toBeVisible();
      await assetItemsPage.goto();
      await assetItemsPage.expectVisible();
    });

    test('search and filter controls are visible; no create/row-action controls exist', async ({ page }) => {
      const assetItemsPage = new AssetItemsPage(page);
      await assetItemsPage.goto();
      await expect(assetItemsPage.searchInput).toBeVisible();
      await expect(assetItemsPage.assetTypeFilter).toBeVisible();
      await expect(assetItemsPage.vendorFilter).toBeVisible();
      await expect(assetItemsPage.familyFilter).toBeVisible();
      await expect(assetItemsPage.technologyFilter).toBeVisible();
      await expect(assetItemsPage.supportLevelFilter).toBeVisible();
      await expect(assetItemsPage.refreshBtn).toBeVisible();
      // Read-only screen — confirmed no New/Add/Import/Export button and no
      // row-level actions exist, unlike every other Praxis list screen.
      await expect(page.getByRole('button', { name: /^(New|Add|Import|Export)/i })).toHaveCount(0);
    });
  });

  // ── Search ─────────────────────────────────────────────────────────────────────

  test.describe('[Vijilan] Asset Item — Search', () => {

    test('search with no match shows empty state', async ({ page }) => {
      const assetItemsPage = new AssetItemsPage(page);
      await assetItemsPage.goto();
      await assetItemsPage.search('__NO_MATCH_XYZ_99999__');
      await assetItemsPage.expectNoResults();
    });

    test('search by a known term narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_ASSET_ITEM_SEARCH_TERM, 'Set PRAXIS_TEST_ASSET_ITEM_SEARCH_TERM to run this test');
      const assetItemsPage = new AssetItemsPage(page);
      await assetItemsPage.goto();
      const totalBefore = await assetItemsPage.getRowCount();
      await assetItemsPage.search(TEST_ASSET_ITEM_SEARCH_TERM);
      const totalAfter = await assetItemsPage.getRowCount();
      expect(totalAfter).toBeLessThanOrEqual(totalBefore);
      await assetItemsPage.clearSearch();
      expect(await assetItemsPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── Filters ────────────────────────────────────────────────────────────────────
  //
  // The exact option vocabulary for these five filters wasn't confirmed
  // against the live app, so these pick whatever the first available
  // option is rather than a guessed catalog — same rationale as
  // AssetsPage.filterByFirstAvailable().

  test.describe('[Vijilan] Asset Item — Filters', () => {

    for (const [label, getFilter] of [
      ['Asset Type', (p) => p.assetTypeFilter],
      ['Vendor', (p) => p.vendorFilter],
      ['Family', (p) => p.familyFilter],
      ['Technology', (p) => p.technologyFilter],
      ['Support level', (p) => p.supportLevelFilter],
    ]) {
      test(`${label} filter narrows or maintains row count`, async ({ page }) => {
        const assetItemsPage = new AssetItemsPage(page);
        await assetItemsPage.goto();
        const totalBefore = await assetItemsPage.getRowCount();
        const filter = getFilter(assetItemsPage);
        const picked = await assetItemsPage.filterByFirstAvailable(filter);
        test.skip(picked === null, `${label} filter has no options in this environment`);
        expect(await assetItemsPage.getRowCount()).toBeLessThanOrEqual(totalBefore);
        await assetItemsPage.clearFilter(filter);
        expect(await assetItemsPage.getRowCount()).toBe(totalBefore);
      });
    }
  });

  // ── Refresh ────────────────────────────────────────────────────────────────────

  test.describe('[Vijilan] Asset Item — Refresh', () => {

    test('refresh button reloads the table', async ({ page }) => {
      const assetItemsPage = new AssetItemsPage(page);
      await assetItemsPage.goto();
      await assetItemsPage.refresh();
      await assetItemsPage.expectVisible();
    });
  });
}

if (partnerRole) {
  const test = createAuthedTest(partnerRole);

  test.describe('[Partner] Asset Item — Page Load', () => {

    test('nav link is not visible', async ({ page }) => {
      const assetItemsPage = new AssetItemsPage(page);
      await page.goto('/assets');
      await expect(assetItemsPage.navLink).not.toBeVisible();
    });
  });
}
