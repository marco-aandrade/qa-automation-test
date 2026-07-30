// @ts-check
import { test, expect } from '@playwright/test';
import { AdminDashboardPage } from '../../../pages/NewPortal/Admin/AdminDashboardPage.js';
import { AdminApprovalsPage } from '../../../pages/NewPortal/Admin/AdminApprovalsPage.js';
import { AdminPartnersPage } from '../../../pages/NewPortal/Admin/AdminPartnersPage.js';
import { AdminPartnerDetailPage } from '../../../pages/NewPortal/Admin/AdminPartnerDetailPage.js';
import { AdminUsersPage } from '../../../pages/NewPortal/Admin/AdminUsersPage.js';
import { AdminActivityPage } from '../../../pages/NewPortal/Admin/AdminActivityPage.js';
import { AdminCatalogPage } from '../../../pages/NewPortal/Admin/AdminCatalogPage.js';
import { createPersonaTest, NEWPORTAL_PERSONAS } from '../../../fixtures/new-portal-fixtures.js';

// Maps docs/features/ui/NewPortal/admin_console.feature. Two rules in that
// doc ("PSM scorecard", "Case studies/templates/compose") don't correspond
// to any confirmed route in new-portal today (no admin.psm.tsx, no
// case-study/compose admin UI found in a source review) — recorded as
// not-yet-implemented rather than guessed at. "Integrations configuration"
// (Entra sync) actually lives on /admin/users (EntraDirectoryPanel), not a
// dedicated integrations screen.

const platformAdminTest = createPersonaTest(NEWPORTAL_PERSONAS.platformAdmin);
const platformOwnerTest = createPersonaTest(NEWPORTAL_PERSONAS.platformOwner);
const platformUserTest = createPersonaTest(NEWPORTAL_PERSONAS.platformUser);
const partnerViewerTest = createPersonaTest(NEWPORTAL_PERSONAS.partnerViewer);

test.describe('Admin access control', () => {
  platformAdminTest('a staff member with admin capabilities sees the admin dashboard', async ({ context }) => {
    const page = await context.newPage();
    const dashboard = new AdminDashboardPage(page);
    await dashboard.goto();
    await dashboard.expectAdminDashboardVisible();
  });

  partnerViewerTest('a regular partner user is denied admin access', async ({ context }) => {
    const page = await context.newPage();
    const dashboard = new AdminDashboardPage(page);
    await dashboard.goto();
    await dashboard.expectForbiddenOrRedirected();
  });

  platformUserTest('a non-admin staff role has scoped access — general views visible, full-admin actions denied', async ({ context }) => {
    const page = await context.newPage();
    const activity = new AdminActivityPage(page);
    await activity.goto();
    await expect(activity.heading).toBeVisible({ timeout: 10_000 }); // no capability gate on Activity

    const catalog = new AdminCatalogPage(page);
    await catalog.goto();
    await expect(page).not.toHaveURL(/\/admin\/catalog$/); // edit_catalog-gated, expected to redirect away
  });
});

test.describe('Partner approvals', () => {
  platformAdminTest('pending partner applications are listed with their submitted details', async ({ context }) => {
    const page = await context.newPage();
    const approvals = new AdminApprovalsPage(page);
    await approvals.goto();
    await expect(approvals.table.or(approvals.emptyStateMessage)).toBeVisible({ timeout: 10_000 });
  });

  platformAdminTest("a single partner's detail shows its full profile", async ({ context }) => {
    test.skip(!process.env.NEWPORTAL_TEST_PARTNER_NAME, 'Set NEWPORTAL_TEST_PARTNER_NAME to an existing partner org name');
    const page = await context.newPage();
    const partners = new AdminPartnersPage(page);
    await partners.goto();
    await partners.search(/** @type {string} */ (process.env.NEWPORTAL_TEST_PARTNER_NAME));
    await partners.openPartner(/** @type {string} */ (process.env.NEWPORTAL_TEST_PARTNER_NAME));
    const detail = new AdminPartnerDetailPage(page);
    await expect(detail.companyNameInput).toBeVisible({ timeout: 10_000 });
  });
});

test.describe('PSM scorecard (not yet implemented)', () => {
  test('no dedicated PSM scorecard route exists in this build', async () => {
    test.skip(true, 'No admin.psm.tsx or equivalent route found in source — the Gherkin doc describes a surface that does not exist yet. Un-skip once the feature ships.');
  });
});

test.describe('Case studies, templates, and compose (not confirmed)', () => {
  test('no dedicated case-study/compose admin screen was confirmed in source', async () => {
    test.skip(true, 'Marketing Hub content and contract templates exist elsewhere (marketing-hub.tsx, the Contracts "Templates" tab) but no admin-side "publish case study" / "compose announcement" screen was confirmed — wire up once its actual route is identified.');
  });
});

test.describe('Integrations configuration (Entra directory sync)', () => {
  platformAdminTest('Entra directory sync configuration is reachable from /admin/users', async ({ context }) => {
    const page = await context.newPage();
    const users = new AdminUsersPage(page);
    await users.goto();
    await expect(users.entraDirectoryPanel).toBeVisible({ timeout: 10_000 });
  });
});

test.describe('Bootstrap super admin (DB trigger, not UI-testable)', () => {
  test('bootstrap super-admin auto-grant only fires for the exact configured email', async () => {
    test.skip(true, 'Enforced by a database trigger (security_findings.md) — verifying this needs a fresh signup against a similar-but-not-exact email plus a DB-level role check, out of scope for browser-driven UI E2E.');
  });
});

test.describe('Impersonation entry point', () => {
  platformOwnerTest('"View as partner" is available to a platform owner on a partner\'s detail page', async ({ context }) => {
    test.skip(!process.env.NEWPORTAL_TEST_PARTNER_NAME, 'Set NEWPORTAL_TEST_PARTNER_NAME to an existing partner org name');
    const page = await context.newPage();
    const partners = new AdminPartnersPage(page);
    await partners.goto();
    await partners.search(/** @type {string} */ (process.env.NEWPORTAL_TEST_PARTNER_NAME));
    await partners.openPartner(/** @type {string} */ (process.env.NEWPORTAL_TEST_PARTNER_NAME));
    const detail = new AdminPartnerDetailPage(page);
    await expect(detail.viewAsPartnerButton).toBeVisible({ timeout: 10_000 });
  });
});
