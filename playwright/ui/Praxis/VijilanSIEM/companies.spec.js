// @ts-check
import { test as base, expect } from '@playwright/test';
import { CompaniesPage } from '../../../../pages/PraxisPortal/CompaniesPage.js';
import { CompanyContractsDrawer } from '../../../../pages/PraxisPortal/CompanyContractsDrawer.js';
import { PRAXIS_ROLES, createAuthedTest, getRoleStorageState, BASE_URL } from '../../../../fixtures/praxis-fixtures.js';

const TEST_SUBSCRIBER      = process.env.PRAXIS_TEST_SUBSCRIBER;
const TEST_PARTNER_COMPANY = process.env.PRAXIS_TEST_PARTNER_COMPANY;

// Covers docs/features/ui/Praxis/onboarding_and_portal.feature's "Companies
// management (Portal bridge)" section — but the real implementation
// diverges from it: the backend (portal_companies.py) is confirmed
// READ-ONLY (GET list/filters/export.csv/{id}/products only) — there is NO
// POST route, despite the doc describing "Partner admin creates a new
// customer company". No create form exists anywhere in the frontend; that
// scenario is unimplemented/stale and isn't tested here. Also unlike the
// legacy Revamp Portal doc (companiesFilters.feature), the real filter is
// "Stage" (a richer, different vocabulary) with live/reactive filtering —
// no Status filter matching the legacy terms, and no Apply/Reset buttons.
//
// Every suite below runs once per Praxis user role (Vijilan admin,
// Partner) — see fixtures/praxis-fixtures.js for the session-caching
// rationale. Confirmed: this screen has NO tier gating at all — identical
// UI/component for every role, tenant scoping is purely backend/JWT-side.
for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Page Load ────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Companies — Page Load`, () => {

    test('table and toolbar are visible', async ({ page }) => {
      const companiesPage = new CompaniesPage(page);
      await companiesPage.goto();
      await companiesPage.expectVisible();
      await expect(companiesPage.refreshBtn).toBeVisible();
      await expect(companiesPage.exportCsvBtn).toBeVisible();
    });

    test('search and filter controls are visible', async ({ page }) => {
      const companiesPage = new CompaniesPage(page);
      await companiesPage.goto();
      await expect(companiesPage.searchInput).toBeVisible();
      await expect(companiesPage.partnerFilter).toBeVisible();
      await expect(companiesPage.stageFilter).toBeVisible();
    });

    test('no New/Add Company button exists', async ({ page }) => {
      // Confirmed live: the backend has no POST route for this screen —
      // there is no create UI at all, unlike what the Gherkin doc implies.
      const companiesPage = new CompaniesPage(page);
      await companiesPage.goto();
      await expect(page.getByRole('button', { name: /^(New|Add)/i })).toHaveCount(0);
    });
  });

  // ── Search ─────────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Companies — Search`, () => {

    test('search with no match shows empty state', async ({ page }) => {
      const companiesPage = new CompaniesPage(page);
      await companiesPage.goto();
      await companiesPage.search('__NO_MATCH_XYZ_99999__');
      await companiesPage.expectNoResults();
    });

    test('search by known subscriber narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_SUBSCRIBER, 'Set PRAXIS_TEST_SUBSCRIBER to run this test');
      const companiesPage = new CompaniesPage(page);
      await companiesPage.goto();
      const totalBefore = await companiesPage.getRowCount();
      await companiesPage.search(TEST_SUBSCRIBER);
      await companiesPage.expectRowVisible(TEST_SUBSCRIBER);
      await companiesPage.clearSearch();
      expect(await companiesPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── Filter by Partner and Stage ──────────────────────────────────────────────

  test.describe(`[${role.name}] Companies — Filter by Partner and Stage`, () => {

    test('partner filter narrows or maintains row count', async ({ page }) => {
      const companiesPage = new CompaniesPage(page);
      await companiesPage.goto();
      const totalBefore = await companiesPage.getRowCount();
      await companiesPage.partnerFilter.click();
      const dropdown = page.locator('.ant-select-dropdown:visible');
      const option = dropdown.locator('.ant-select-item-option').first();
      const hasOption = await option.isVisible().catch(() => false);
      test.skip(!hasOption, 'Partner filter has no options in this environment');
      await option.click();
      await companiesPage.waitForTableLoad();
      expect(await companiesPage.getRowCount()).toBeLessThanOrEqual(totalBefore);
      await companiesPage.clearPartnerFilter();
      expect(await companiesPage.getRowCount()).toBe(totalBefore);
    });

    // The exact live Stage vocabulary in a given environment may be a
    // subset of the full STAGE_COLOR map (new/qa/onboarding/ongoing/
    // review/change_request/on-hold/expired/cancel_request/canceling/
    // canceled/cancel_error/deleted), so this picks whatever the first
    // available option is rather than a hardcoded value.
    test('stage filter narrows or maintains row count', async ({ page }) => {
      const companiesPage = new CompaniesPage(page);
      await companiesPage.goto();
      const totalBefore = await companiesPage.getRowCount();
      const picked = await companiesPage.filterByFirstAvailableStage();
      test.skip(picked === null, 'Stage filter has no options in this environment');
      expect(await companiesPage.getRowCount()).toBeLessThanOrEqual(totalBefore);
      await companiesPage.clearStageFilter();
      expect(await companiesPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── Row actions — View contracts ────────────────────────────────────────────

  test.describe(`[${role.name}] Companies — View contracts`, () => {

    test('opens a drawer listing the subscriber\'s contracts', async ({ page }) => {
      test.skip(!TEST_SUBSCRIBER, 'Set PRAXIS_TEST_SUBSCRIBER to run this test');
      const companiesPage = new CompaniesPage(page);
      const drawer = new CompanyContractsDrawer(page);
      await companiesPage.goto();
      // Confirmed live: the target subscriber's row isn't necessarily on the
      // default (unfiltered) first page of results -- for the Vijilan role
      // there are 2,500+ subscribers across many pages, and the row for
      // TEST_SUBSCRIBER genuinely isn't on page 1. row(name)/
      // viewContractsButton(name) only search rows currently rendered, so
      // clicking without narrowing first resolves to 0 elements and the
      // click hangs until timeout. Searching first (as the other suites
      // do before row actions) guarantees the row is rendered before we
      // act on it. (The Partner role's equivalent test happened to pass
      // without this because that role has few enough companies to fit on
      // one page.)
      await companiesPage.search(TEST_SUBSCRIBER);
      await companiesPage.clickViewContracts(TEST_SUBSCRIBER);
      await drawer.waitForOpen();
      expect(await drawer.getContractCount()).toBeGreaterThanOrEqual(0);
      await drawer.close();
      await drawer.waitForClose();
    });
  });

  // ── Export CSV ─────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Companies — Export CSV`, () => {

    test('Export CSV triggers a file download with .csv extension', async ({ page }) => {
      const companiesPage = new CompaniesPage(page);
      await companiesPage.goto();
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        companiesPage.clickExportCsv(),
      ]);
      expect(download.suggestedFilename()).toMatch(/\.csv$/i);
    });
  });

  // ── Refresh ────────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Companies — Refresh`, () => {

    test('refresh button reloads the table', async ({ page }) => {
      const companiesPage = new CompaniesPage(page);
      await companiesPage.goto();
      await companiesPage.refresh();
      await companiesPage.expectVisible();
    });
  });

  if (role.name === 'Partner') {
    test.describe(`[${role.name}] Companies — Tenant Scope`, () => {
      test('every company visible belongs to the partner\'s own company', async ({ page }) => {
        test.skip(!TEST_PARTNER_COMPANY, 'Set PRAXIS_TEST_PARTNER_COMPANY to run this test');
        const companiesPage = new CompaniesPage(page);
        await companiesPage.goto();
        const rows = page.locator('.ant-table-tbody .ant-table-row');
        const count = await rows.count();
        test.skip(count === 0, 'No companies visible to this partner in the environment');
        for (let i = 0; i < count; i++) {
          await expect(rows.nth(i)).toContainText(TEST_PARTNER_COMPANY);
        }
      });
    });
  }
}

// ── Cross-role comparison (Vijilan vs. Partner) ─────────────────────────────────
//
// Same rationale as the equivalent Tickets/Assets/Exceptions/To-Do List
// suites: runs both roles' sessions side by side in one test — Vijilan's
// global view can never be smaller than a Partner's tenant-scoped subset.

base.describe('Companies — Vijilan vs Partner Tenant Scope', () => {

  base('Vijilan sees at least as many companies as Partner', async ({ browser }) => {
    const vijilanRole = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
    const partnerRole = PRAXIS_ROLES.find((r) => r.name === 'Partner');
    base.skip(
      !vijilanRole?.email || !vijilanRole?.password || !partnerRole?.email || !partnerRole?.password,
      'Both PRAXIS_VIJILAN_USER* and PRAXIS_PARTNER_USER* must be set to run this comparison',
    );

    const vijilanContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(vijilanRole, browser) });
    const partnerContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(partnerRole, browser) });

    try {
      const vijilanCompanies = new CompaniesPage(await vijilanContext.newPage());
      await vijilanCompanies.goto();
      const vijilanTotal = await vijilanCompanies.getTotalCount();

      const partnerCompanies = new CompaniesPage(await partnerContext.newPage());
      await partnerCompanies.goto();
      const partnerTotal = await partnerCompanies.getTotalCount();

      expect(vijilanTotal).toBeGreaterThanOrEqual(partnerTotal);
    } finally {
      await vijilanContext.close();
      await partnerContext.close();
    }
  });
});
