// @ts-check
import { test as base, expect } from '@playwright/test';
import { DashboardPage } from '../../../../pages/PraxisPortal/DashboardPage.js';
import { MissionControlPage } from '../../../../pages/PraxisPortal/MissionControlPage.js';
import { CustomerHealthPage } from '../../../../pages/PraxisPortal/CustomerHealthPage.js';
import { PRAXIS_ROLES, createAuthedTest, getRoleStorageState, BASE_URL } from '../../../../fixtures/praxis-fixtures.js';

// Covers the "Respond" nav group's Dashboard + Mission Control screens —
// see docs/features/ui/Praxis/dashboard.feature for the framework-agnostic
// business-logic reference. Backend/API-contract-only scenarios from that
// feature (raw /api/v1/dashboard and /api/v1/mission-control payload shape,
// customer-health scoring math) are intentionally out of scope here; they
// belong to a backend test suite.

// Every suite below runs once per Praxis user role (Vijilan admin, Partner)
// — see fixtures/praxis-fixtures.js for the session-caching rationale.
for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Dashboard — Page Load ───────────────────────────────────────────────────

  test.describe(`[${role.name}] Dashboard — Page Load`, () => {

    test('heading and default SecOps tab tiles are visible', async ({ page }) => {
      const dashboardPage = new DashboardPage(page);
      await dashboardPage.goto();
      await dashboardPage.expectDashboardVisible();
      await expect(dashboardPage.roleTabs).toBeVisible();
      // "secops" is the default active tab (DashboardTabs reads ?tab=, falls
      // back to "secops") — its KPI row includes these two real, literal tiles.
      await expect(dashboardPage.openDetectionsCard).toBeVisible();
      await expect(dashboardPage.mttrCard).toBeVisible();
    });

    test('Overview, AI Autonomy, and Platform tabs are reachable', async ({ page }) => {
      const dashboardPage = new DashboardPage(page);
      await dashboardPage.goto();

      await dashboardPage.switchToOverviewTab();
      await expect(dashboardPage.tabOverview).toHaveAttribute('aria-selected', 'true');

      await dashboardPage.switchToAiTab();
      await expect(dashboardPage.tabAi).toHaveAttribute('aria-selected', 'true');

      await dashboardPage.switchToPlatformTab();
      await expect(dashboardPage.tabPlatform).toHaveAttribute('aria-selected', 'true');
      // Platform tab is not tenant-scoped for either role — "Platform Dashboard"
      // heading identifies it loaded rather than crashed.
      await expect(page.getByRole('heading', { name: 'Platform Dashboard' })).toBeVisible();

      await dashboardPage.switchToSecOpsTab();
      await expect(dashboardPage.tabSecOps).toHaveAttribute('aria-selected', 'true');
    });
  });

  // ── Dashboard — Role-differentiated metrics ─────────────────────────────────

  test.describe(`[${role.name}] Dashboard — Role-differentiated metrics`, () => {

    test('Open Detections tile shows a non-negative count for this role\'s scope', async ({ page }) => {
      const dashboardPage = new DashboardPage(page);
      await dashboardPage.goto();
      const count = await dashboardPage.getOpenDetectionsCount();
      expect(count).toBeGreaterThanOrEqual(0);
    });
  });

  // ── Mission Control — Page Load ──────────────────────────────────────────────

  test.describe(`[${role.name}] Mission Control — Page Load`, () => {

    test('bento grid and Right-Now strip are visible', async ({ page }) => {
      const missionControl = new MissionControlPage(page);
      await missionControl.goto();
      await missionControl.expectBentoGridVisible();
      await expect(missionControl.rightNowStrip).toBeVisible();
    });

    test('Right-Now strip shows a near-real-time activity summary', async ({ page }) => {
      const missionControl = new MissionControlPage(page);
      await missionControl.goto();
      // Renders immediately with either a live summary or "Listening for
      // swarm activity…" while the first poll resolves — never blank.
      await expect(missionControl.rightNowStrip).not.toBeEmpty();
    });

    test('refresh (reload) restores the bento grid', async ({ page }) => {
      const missionControl = new MissionControlPage(page);
      await missionControl.goto();
      await missionControl.refresh();
      await missionControl.expectBentoGridVisible();
    });
  });

  // ── Mission Control — Customize ──────────────────────────────────────────────
  //
  // The main /dashboard page (SecOps/Overview/AI/Platform tabs) has no
  // tile-customization UI at all — add/reorder/remove/reset-to-default lives
  // entirely on Mission Control's bento grid (CustomizeDrawer.tsx). Zone
  // reordering is native HTML5 drag-and-drop only, so — same convention as
  // the Assets Bulk Action / Discover modals — this only asserts the
  // mechanisms exist and work mechanically, never a persisted mutation:
  // Save (the only control that calls the backend, via syncToServer()) is
  // never clicked in this suite.

  test.describe(`[${role.name}] Mission Control — Customize`, () => {

    test('customize drawer opens with Reset, Save, and per-zone controls', async ({ page }) => {
      const missionControl = new MissionControlPage(page);
      await missionControl.goto();
      await missionControl.openCustomizeDrawer();

      await expect(missionControl.resetLayoutBtn).toBeVisible();
      await expect(missionControl.saveLayoutBtn).toBeVisible();
      // Save starts disabled ("Saved") until something is changed — dirty-state
      // gating on the one control that actually persists.
      await expect(missionControl.saveLayoutBtn).toBeDisabled();

      const rowCount = await missionControl.zoneRows.count();
      expect(rowCount).toBeGreaterThan(0);
      // Each zone row exposes a visibility switch (add/remove-tile equivalent)
      // and 1x/2x/3x row-height buttons (resize/reorder-adjacent control) —
      // asserting they exist without exercising the drag-to-reorder handle.
      await expect(missionControl.zoneRows.first().getByRole('switch')).toBeVisible();
      await expect(missionControl.zoneRows.first().getByRole('button', { name: '1×' })).toBeVisible();

      await missionControl.closeDrawer();
    });

    test('Reset reverts to the default layout without persisting (Save stays untouched)', async ({ page }) => {
      const missionControl = new MissionControlPage(page);
      await missionControl.goto();
      await missionControl.openCustomizeDrawer();

      await missionControl.resetLayoutToDefault();
      // Reset is a pure client-side store action (no backend call) — the
      // drawer should still be fully functional afterward.
      expect(await missionControl.zoneRows.count()).toBeGreaterThan(0);

      // Never click Save — closing here means nothing was persisted server-side.
      await missionControl.closeDrawer();
    });

    // "Per-user layouts are isolated" (dashboard.feature) would need two
    // distinct real user sessions loading Mission Control and comparing
    // layouts — the role loop above already authenticates Vijilan and
    // Partner separately, but their layouts aren't expected to differ by
    // role (isolation is per-user, not per-role), so there's no reliable
    // signal to assert on within a single role-parameterized spec run.
    // Skipped rather than asserting something we can't actually verify.
    test.skip('per-user dashboard layout isolation', async () => {
      // Not practically verifiable here — needs two distinct real user
      // sessions with independently customized layouts to compare.
    });
  });

  // ── Mission Control — Vijilan vs Partner tenant scope ────────────────────────
  //
  // Tenant Pulse only renders for MSSP/platform-admin users (mission-control
  // /page.tsx: `z.visible || isMSSP`, isMSSP from /api/v1/auth/me.is_platform_admin).
  // NOT confirmed live that the Vijilan test account is flagged platform-admin —
  // same caveat as the Asset Detail tenant-scope tests in assets-and-devices.spec.js.

  if (role.name === 'Vijilan') {
    test.describe(`[${role.name}] Mission Control — Tenant Scope`, () => {
      test('Tenant Pulse (cross-partner rollup) zone is visible for a Vijilan admin', async ({ page }) => {
        const missionControl = new MissionControlPage(page);
        await missionControl.goto();
        await missionControl.expectTenantPulseVisible();
      });
    });
  }

  if (role.name === 'Partner') {
    test.describe(`[${role.name}] Mission Control — Tenant Scope`, () => {
      test('Tenant Pulse zone is not shown for a Partner-tier user', async ({ page }) => {
        const missionControl = new MissionControlPage(page);
        await missionControl.goto();
        await expect(missionControl.zoneTenantPulse).toHaveCount(0);
      });
    });
  }

  // ── Customer Health (admin) ──────────────────────────────────────────────────
  //
  // dashboard.feature describes "Platform admin views customer health scores"
  // as an API scenario (GET /api/v1/customer-health) — out of scope here.
  // The /admin/customer-health route itself is currently a redirect stub in
  // the real frontend (see CustomerHealthPage.js) with no dedicated UI, so
  // this only documents that current (pre-feature) behavior for the
  // Vijilan/platform-admin role rather than a real customer-health screen.

  if (role.name === 'Vijilan') {
    test.describe(`[${role.name}] Customer Health`, () => {
      test('/admin/customer-health currently redirects to /admin/iam (no dedicated UI yet)', async ({ page }) => {
        const customerHealthPage = new CustomerHealthPage(page);
        await customerHealthPage.goto();
        await customerHealthPage.expectRedirectedToIam();
      });
    });
  }
}

// ── Cross-role comparison (Vijilan vs. Partner) ─────────────────────────────────
//
// Same rationale as the equivalent Assets/Devices/Tickets suites: runs both
// roles' sessions side by side in one test to check the actual business rule
// directly — Vijilan's cross-tenant Open Detections count can never be
// smaller than a Partner's tenant-scoped subset of it.

base.describe('Dashboard — Vijilan vs Partner Tenant Scope', () => {

  base('Vijilan sees at least as many open detections as Partner', async ({ browser }) => {
    const vijilanRole = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
    const partnerRole = PRAXIS_ROLES.find((r) => r.name === 'Partner');
    base.skip(
      !vijilanRole?.email || !vijilanRole?.password || !partnerRole?.email || !partnerRole?.password,
      'Both PRAXIS_VIJILAN_USER* and PRAXIS_PARTNER_USER* must be set to run this comparison',
    );

    const vijilanContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(vijilanRole, browser) });
    const partnerContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(partnerRole, browser) });

    try {
      const vijilanDashboard = new DashboardPage(await vijilanContext.newPage());
      await vijilanDashboard.goto();
      const vijilanCount = await vijilanDashboard.getOpenDetectionsCount();

      const partnerDashboard = new DashboardPage(await partnerContext.newPage());
      await partnerDashboard.goto();
      const partnerCount = await partnerDashboard.getOpenDetectionsCount();

      expect(vijilanCount).toBeGreaterThanOrEqual(partnerCount);
    } finally {
      await vijilanContext.close();
      await partnerContext.close();
    }
  });
});
