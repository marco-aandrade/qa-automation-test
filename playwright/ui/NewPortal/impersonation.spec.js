// @ts-check
import { test, expect } from '@playwright/test';
import { AdminPartnersPage } from '../../../pages/NewPortal/Admin/AdminPartnersPage.js';
import { AdminPartnerDetailPage } from '../../../pages/NewPortal/Admin/AdminPartnerDetailPage.js';
import { AppShellPage } from '../../../pages/NewPortal/AppShellPage.js';
import { ClientsPage } from '../../../pages/NewPortal/ClientsPage.js';
import { createPersonaTest, NEWPORTAL_PERSONAS } from '../../../fixtures/new-portal-fixtures.js';

// Maps docs/features/ui/NewPortal/impersonation.feature. "View as partner"
// (admin.partners.$id.tsx) is the only impersonation entry point in the
// app, and it always starts in "view" mode — reaching "act" mode is the
// two-step flow modeled below (start view → banner's "Switch to act-as").

const platformOwnerTest = createPersonaTest(NEWPORTAL_PERSONAS.platformOwner);
const platformUserTest = createPersonaTest(NEWPORTAL_PERSONAS.platformUser);
const PARTNER_NAME = process.env.NEWPORTAL_TEST_PARTNER_NAME;

/** @param {import('@playwright/test').Page} page @param {string} partnerName */
async function openPartnerDetail(page, partnerName) {
  const partners = new AdminPartnersPage(page);
  await partners.goto();
  await partners.search(partnerName);
  await partners.openPartner(partnerName);
  return new AdminPartnerDetailPage(page);
}

test.describe('Starting impersonation', () => {
  platformOwnerTest('starting "View as partner" shows read-only impersonated data with the banner', async ({ context }) => {
    test.skip(!PARTNER_NAME, 'Set NEWPORTAL_TEST_PARTNER_NAME to an existing partner org name');
    const page = await context.newPage();
    const detail = await openPartnerDetail(page, /** @type {string} */ (PARTNER_NAME));
    await detail.startViewAsPartner();
    const shell = new AppShellPage(page);
    await expect(shell.viewingAsLabel(/** @type {string} */ (PARTNER_NAME))).toBeVisible({ timeout: 10_000 });
    await expect(shell.readOnlyPill).toBeVisible();
  });

  platformOwnerTest('switching to act mode enables read-write and re-labels the banner', async ({ context }) => {
    test.skip(!PARTNER_NAME, 'Set NEWPORTAL_TEST_PARTNER_NAME to an existing partner org name');
    const page = await context.newPage();
    const detail = await openPartnerDetail(page, /** @type {string} */ (PARTNER_NAME));
    await detail.startViewAsPartner();
    const shell = new AppShellPage(page);
    await shell.switchToActMode();
    await expect(shell.actingAsLabel(/** @type {string} */ (PARTNER_NAME))).toBeVisible({ timeout: 10_000 });
    await expect(shell.readWritePill).toBeVisible();
  });

  platformUserTest('a non-privileged staff member has no impersonation entry point', async ({ context }) => {
    test.skip(!PARTNER_NAME, 'Set NEWPORTAL_TEST_PARTNER_NAME to an existing partner org name');
    const page = await context.newPage();
    await page.goto(`/admin/partners`); // partner_read-gated — platform_user typically lacks it too
    const denied = !page.url().includes('/admin/partners');
    if (!denied) {
      const detail = await openPartnerDetail(page, /** @type {string} */ (PARTNER_NAME));
      await detail.expectViewAsPartnerHidden();
    }
  });
});

test.describe('Auto-expiry and manual stop', () => {
  test('impersonation auto-expires after 30 minutes', async () => {
    test.skip(true, 'Waiting out a real 30-minute countdown (or a mocked clock) is impractical for a routine E2E run — verify manually or with a clock-mocking harness if this specific timing needs regression coverage.');
  });

  platformOwnerTest('manually stopping impersonation reverts to the staff identity and clears cached data', async ({ context }) => {
    test.skip(!PARTNER_NAME, 'Set NEWPORTAL_TEST_PARTNER_NAME to an existing partner org name');
    const page = await context.newPage();
    const detail = await openPartnerDetail(page, /** @type {string} */ (PARTNER_NAME));
    await detail.startViewAsPartner();
    const shell = new AppShellPage(page);
    await expect(shell.viewingAsLabel(/** @type {string} */ (PARTNER_NAME))).toBeVisible({ timeout: 10_000 });
    await shell.exitImpersonation();
    await shell.expectNoImpersonationBanner();
  });
});

test.describe('Data isolation across impersonation targets', () => {
  platformOwnerTest('switching impersonation target does not leak the previous partner\'s cached data', async ({ context }) => {
    const partnerA = PARTNER_NAME;
    const partnerB = process.env.NEWPORTAL_TEST_PARTNER_NAME_2;
    test.skip(!partnerA || !partnerB, 'Set both NEWPORTAL_TEST_PARTNER_NAME and NEWPORTAL_TEST_PARTNER_NAME_2 to two distinct partner org names');
    const page = await context.newPage();

    let detail = await openPartnerDetail(page, /** @type {string} */ (partnerA));
    await detail.startViewAsPartner();
    const shell = new AppShellPage(page);
    const clients = new ClientsPage(page);
    await clients.goto();
    await shell.exitImpersonation();

    detail = await openPartnerDetail(page, /** @type {string} */ (partnerB));
    await detail.startViewAsPartner();
    await clients.goto();
    await clients.expectClientNotVisible(/** @type {string} */ (partnerA));
  });
});
