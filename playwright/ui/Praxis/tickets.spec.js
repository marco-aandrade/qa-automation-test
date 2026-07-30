// @ts-check
import { test as base, expect } from '@playwright/test';
import { TicketsPage, TICKET_STATUSES, TICKET_SEVERITIES, TICKET_TYPES } from '../../../pages/PraxisPortal/TicketsPage.js';
import { TicketDetailPage } from '../../../pages/PraxisPortal/TicketDetailPage.js';
import { PRAXIS_ROLES, createAuthedTest, getRoleStorageState } from '../../../fixtures/praxis-fixtures.js';

// Covers docs/features/ui/Praxis/tickets.feature (Vijilan-SIEM Portal Bridge).
// Scope: happy-path flows (listing, filtering, detail actions) and
// unhappy-path flows (validation errors, empty states, out-of-scope 404s).

// Fixture data — set these to exercise scenarios that require a specific
// ticket in a known state. Tests skip themselves when the var is unset.
const TEST_TICKET_ID              = process.env.PRAXIS_TEST_TICKET_ID;
const TEST_TICKET_RESOLVED_ID     = process.env.PRAXIS_TEST_TICKET_RESOLVED_ID;
const TEST_TICKET_OUT_OF_SCOPE_ID = process.env.PRAXIS_TEST_TICKET_OUT_OF_SCOPE_ID;
// The company/subscriber the PRAXIS_PARTNER_USER account belongs to — used to
// assert the Partner role's ticket list is scoped to that company only.
const TEST_PARTNER_COMPANY        = process.env.PRAXIS_TEST_PARTNER_COMPANY;

// Every suite below runs once per Praxis user role (Vijilan admin, Partner)
// — see fixtures/praxis-fixtures.js for the session-caching rationale.
for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Page Load ──────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Tickets — Page Load`, () => {

    test('heading and table are visible', async ({ page }) => {
      const ticketsPage = new TicketsPage(page);
      await ticketsPage.goto();
      await expect(ticketsPage.pageSubtitle).toBeVisible();
      await ticketsPage.expectVisible();
    });

    test('toolbar and filter dropdowns are visible', async ({ page }) => {
      const ticketsPage = new TicketsPage(page);
      await ticketsPage.goto();
      await expect(ticketsPage.refreshBtn).toBeVisible();
      await expect(ticketsPage.searchInput).toBeVisible();
      await expect(ticketsPage.statusFilter).toBeVisible();
      await expect(ticketsPage.severityFilter).toBeVisible();
      await expect(ticketsPage.typeFilter).toBeVisible();
    });
  });

  // ── Search (happy + unhappy) ───────────────────────────────────────────────────

  test.describe(`[${role.name}] Tickets — Search`, () => {

    test('search by keyword narrows the result set', async ({ page }) => {
      const ticketsPage = new TicketsPage(page);
      await ticketsPage.goto();
      const totalBefore = await ticketsPage.getRowCount();
      test.skip(totalBefore === 0, 'No tickets in environment');
      await ticketsPage.search('brute force');
      const totalAfter = await ticketsPage.getRowCount();
      expect(totalAfter).toBeLessThanOrEqual(totalBefore);
    });

    test('search with no matching keyword shows the empty state', async ({ page }) => {
      const ticketsPage = new TicketsPage(page);
      await ticketsPage.goto();
      await ticketsPage.search('__NO_MATCH_XYZ_99999__');
      await ticketsPage.expectNoResults();
    });

    test('clearing search restores the full result set', async ({ page }) => {
      const ticketsPage = new TicketsPage(page);
      await ticketsPage.goto();
      const totalBefore = await ticketsPage.getRowCount();
      await ticketsPage.search('brute force');
      await ticketsPage.clearSearch();
      expect(await ticketsPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── Filters — Status, Severity, Type (happy + unhappy) ─────────────────────────

  test.describe(`[${role.name}] Tickets — Filter by Status`, () => {

    for (const status of TICKET_STATUSES) {
      test(`filter by status: "${status}" shows only matching rows`, async ({ page }) => {
        const ticketsPage = new TicketsPage(page);
        await ticketsPage.goto();
        await ticketsPage.filterByStatus(status);
        const tags = page.locator('.ant-table-tbody .ant-tag');
        const count = await tags.count();
        if (count === 0) {
          await ticketsPage.expectNoResults();
        } else {
          for (let i = 0; i < Math.min(count, 5); i++) {
            await expect(tags.nth(i)).toContainText(status);
          }
        }
        await ticketsPage.clearStatusFilter();
      });
    }

    test('multi-status filter shows rows for all selected statuses', async ({ page }) => {
      const ticketsPage = new TicketsPage(page);
      await ticketsPage.goto();
      await ticketsPage.filterByStatus('New', 'Open');
      const tags = page.locator('.ant-table-tbody .ant-tag');
      const count = await tags.count();
      if (count > 0) {
        const firstTagText = (await tags.first().textContent()) ?? '';
        expect(['New', 'Open']).toContain(firstTagText.trim());
      }
      await ticketsPage.clearStatusFilter();
    });

    test('an unsupported status value is not offered in the dropdown', async ({ page }) => {
      const ticketsPage = new TicketsPage(page);
      await ticketsPage.goto();
      await ticketsPage.statusFilter.click();
      const dropdown = page.locator('.ant-select-dropdown:visible');
      await expect(dropdown.getByTitle('NotARealStatus')).toHaveCount(0);
      await page.keyboard.press('Escape');
    });
  });

  test.describe(`[${role.name}] Tickets — Filter by Severity`, () => {

    // Runs through every severity level TicketsPage exposes, same pattern as
    // the Status loop above, instead of only testing "High (7-8)".
    for (const severity of TICKET_SEVERITIES) {
      test(`filter by severity: "${severity}" shows only matching rows`, async ({ page }) => {
        const ticketsPage = new TicketsPage(page);
        await ticketsPage.goto();
        const totalBefore = await ticketsPage.getRowCount();
        test.skip(totalBefore === 0, 'No tickets in environment');
        await ticketsPage.filterBySeverity(severity);
        const tags = page.locator('.ant-table-tbody .ant-tag');
        const count = await tags.count();
        if (count === 0) {
          await ticketsPage.expectNoResults();
        } else {
          for (let i = 0; i < Math.min(count, 5); i++) {
            await expect(tags.nth(i)).toContainText(severity);
          }
        }
        await ticketsPage.clearSeverityFilter();
        expect(await ticketsPage.getRowCount()).toBe(totalBefore);
      });
    }
  });

  test.describe(`[${role.name}] Tickets — Filter by Type`, () => {

    // Runs through every ticket type TicketsPage exposes, same pattern as
    // the Status loop above, instead of only testing "Incident".
    for (const type of TICKET_TYPES) {
      test(`filter by type: "${type}" shows only matching rows`, async ({ page }) => {
        const ticketsPage = new TicketsPage(page);
        await ticketsPage.goto();
        const totalBefore = await ticketsPage.getRowCount();
        test.skip(totalBefore === 0, 'No tickets in environment');
        await ticketsPage.filterByType(type);
        const tags = page.locator('.ant-table-tbody .ant-tag');
        const count = await tags.count();
        if (count === 0) {
          await ticketsPage.expectNoResults();
        } else {
          for (let i = 0; i < Math.min(count, 5); i++) {
            await expect(tags.nth(i)).toContainText(type);
          }
        }
        await ticketsPage.clearTypeFilter();
        expect(await ticketsPage.getRowCount()).toBe(totalBefore);
      });
    }
  });

  // ── Pagination ─────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Tickets — Pagination`, () => {

    test('page size 50 is selectable', async ({ page }) => {
      const ticketsPage = new TicketsPage(page);
      await ticketsPage.goto();
      const count = await ticketsPage.getRowCount();
      test.skip(count === 0, 'No rows to test pagination');
      await ticketsPage.setPageSize(50);
      await ticketsPage.waitForTableLoad();
    });

    test('next page loads a different slice of tickets', async ({ page }) => {
      const ticketsPage = new TicketsPage(page);
      await ticketsPage.goto();
      const nextBtn = ticketsPage.pagination.getByRole('button', { name: /next page/i });
      test.skip(!(await nextBtn.isEnabled().catch(() => false)), 'Not enough tickets for a second page');
      const firstRowBefore = await page.locator('.ant-table-tbody .ant-table-row').first().textContent();
      await ticketsPage.goToNextPage();
      const firstRowAfter = await page.locator('.ant-table-tbody .ant-table-row').first().textContent();
      expect(firstRowAfter).not.toBe(firstRowBefore);
    });
  });

  // ── Bookmarked filter (happy) ────────────────────────────────────────────────────

  test.describe(`[${role.name}] Tickets — Bookmarked Filter`, () => {

    test('toggling the Bookmarked toolbar filter narrows the list', async ({ page }) => {
      const ticketsPage = new TicketsPage(page);
      await ticketsPage.goto();
      const totalBefore = await ticketsPage.getRowCount();
      await ticketsPage.toggleBookmarkedFilter();
      const totalAfter = await ticketsPage.getRowCount();
      expect(totalAfter).toBeLessThanOrEqual(totalBefore);
      await ticketsPage.toggleBookmarkedFilter();
      expect(await ticketsPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── Ticket Detail (happy + unhappy) ─────────────────────────────────────────────

  test.describe(`[${role.name}] Tickets — Ticket Detail`, () => {

    test('opening a ticket from the list shows its detail view', async ({ page }) => {
      const ticketsPage = new TicketsPage(page);
      const detailPage = new TicketDetailPage(page);
      await ticketsPage.goto();
      const count = await ticketsPage.getRowCount();
      test.skip(count === 0, 'No tickets in environment');
      await ticketsPage.clickFirstRow();
      await detailPage.expectVisible();
    });

    test('opening a known ticket by id navigates directly to its detail view', async ({ page }) => {
      test.skip(!TEST_TICKET_ID, 'Set PRAXIS_TEST_TICKET_ID to run this test');
      const detailPage = new TicketDetailPage(page);
      await detailPage.goto(TEST_TICKET_ID);
      await detailPage.expectVisible();
    });

    test('opening a non-existent ticket id surfaces a load error', async ({ page }) => {
      // Confirmed live: this app has no dedicated 404 view — an inaccessible
      // ticket renders the page shell with placeholder values plus this toast.
      // Deliberately NOT falling back to TEST_TICKET_OUT_OF_SCOPE_ID here: that
      // ID belongs to a real ticket in a different tenant, which a Vijilan
      // user CAN legitimately open (see "Tickets — Tenant Scope" below) — this
      // test is only about an ID that doesn't exist at all, for any role.
      const detailPage = new TicketDetailPage(page);
      await detailPage.goto('999999999');
      await detailPage.expectLoadError();
    });
  });

  // ── Ticket Actions (happy + unhappy) ────────────────────────────────────────────

  test.describe(`[${role.name}] Tickets — Actions`, () => {

    test('bookmark toggles on the detail page', async ({ page }) => {
      test.skip(!TEST_TICKET_ID, 'Set PRAXIS_TEST_TICKET_ID to run this test');
      const detailPage = new TicketDetailPage(page);
      await detailPage.goto(TEST_TICKET_ID);
      await detailPage.waitForLoaded();
      await detailPage.toggleBookmark();
      // Toggle back to leave fixture data unchanged for subsequent runs.
      await detailPage.toggleBookmark();
    });

    test('start investigation moves an open ticket to "Investigating"', async ({ page }) => {
      test.skip(!TEST_TICKET_ID, 'Set PRAXIS_TEST_TICKET_ID to run this test');
      const detailPage = new TicketDetailPage(page);
      await detailPage.goto(TEST_TICKET_ID);
      await detailPage.waitForLoaded();
      await detailPage.startInvestigation();
      await detailPage.expectStatus('Investigating');
    });

    test('escalate a ticket marks it as escalated', async ({ page }) => {
      test.skip(!TEST_TICKET_ID, 'Set PRAXIS_TEST_TICKET_ID to run this test');
      const detailPage = new TicketDetailPage(page);
      await detailPage.goto(TEST_TICKET_ID);
      await detailPage.waitForLoaded();
      await detailPage.escalate('Suspected lateral movement, needs Tier 2 review');
      await expect(page.getByText(/escalated/i).first()).toBeVisible();
    });

    test('convert ticket to incident links a new incident', async ({ page }) => {
      test.skip(!TEST_TICKET_ID, 'Set PRAXIS_TEST_TICKET_ID to run this test');
      const detailPage = new TicketDetailPage(page);
      await detailPage.goto(TEST_TICKET_ID);
      await detailPage.waitForLoaded();
      await detailPage.convertToIncident();
      await expect(page.getByText(/incident/i).first()).toBeVisible();
    });

    test('close a ticket with a resolution note sets status to "Resolved"', async ({ page }) => {
      test.skip(!TEST_TICKET_ID, 'Set PRAXIS_TEST_TICKET_ID to run this test');
      const detailPage = new TicketDetailPage(page);
      await detailPage.goto(TEST_TICKET_ID);
      await detailPage.waitForLoaded();
      await detailPage.closeWithResolution('Confirmed false positive — whitelisted IP');
      await detailPage.expectStatus('Resolved');
    });

    test('closing a ticket without a resolution note shows a validation error', async ({ page }) => {
      test.skip(!TEST_TICKET_ID, 'Set PRAXIS_TEST_TICKET_ID to run this test');
      const detailPage = new TicketDetailPage(page);
      await detailPage.goto(TEST_TICKET_ID);
      await detailPage.waitForLoaded();
      await detailPage.submitCloseWithoutResolution();
      await detailPage.expectValidationError(/resolution.*required/i);
      await detailPage.cancelModal();
    });

    test('reopen a resolved ticket returns its status to "Open"', async ({ page }) => {
      test.skip(!TEST_TICKET_RESOLVED_ID, 'Set PRAXIS_TEST_TICKET_RESOLVED_ID to run this test');
      const detailPage = new TicketDetailPage(page);
      await detailPage.goto(TEST_TICKET_RESOLVED_ID);
      await detailPage.waitForLoaded();
      await detailPage.expectStatus('Resolved');
      await detailPage.reopen();
      await detailPage.expectStatus('Open');
    });
  });

  // ── Notes (happy + unhappy) ──────────────────────────────────────────────────────

  test.describe(`[${role.name}] Tickets — Notes`, () => {

    test('adding a note appends it to the note list', async ({ page }) => {
      test.skip(!TEST_TICKET_ID, 'Set PRAXIS_TEST_TICKET_ID to run this test');
      const detailPage = new TicketDetailPage(page);
      await detailPage.goto(TEST_TICKET_ID);
      await detailPage.waitForLoaded();
      await detailPage.openNotesTab();
      const countBefore = await detailPage.getNoteCount();
      await detailPage.addNote('Checked logs, no lateral movement found');
      await expect(detailPage.noteItems.filter({ hasText: 'Checked logs, no lateral movement found' })).toBeVisible();
      expect(await detailPage.getNoteCount()).toBe(countBefore + 1);
    });

    test('submitting an empty note is rejected', async ({ page }) => {
      test.skip(!TEST_TICKET_ID, 'Set PRAXIS_TEST_TICKET_ID to run this test');
      const detailPage = new TicketDetailPage(page);
      await detailPage.goto(TEST_TICKET_ID);
      await detailPage.waitForLoaded();
      await detailPage.openNotesTab();
      const countBefore = await detailPage.getNoteCount();
      await detailPage.submitEmptyNote();
      expect(await detailPage.getNoteCount()).toBe(countBefore);
    });
  });

  // ── Detections tab (happy) ───────────────────────────────────────────────────────

  test.describe(`[${role.name}] Tickets — Linked Detections`, () => {

    test('detections tab lists detections linked to the ticket', async ({ page }) => {
      test.skip(!TEST_TICKET_ID, 'Set PRAXIS_TEST_TICKET_ID to run this test');
      const detailPage = new TicketDetailPage(page);
      await detailPage.goto(TEST_TICKET_ID);
      await detailPage.waitForLoaded();
      await detailPage.openDetectionsTab();
      await expect(detailPage.activeTabPanel).toBeVisible();
    });
  });

  // ── Attachments (happy + unhappy) ────────────────────────────────────────────────

  test.describe(`[${role.name}] Tickets — Attachments`, () => {

    test('uploading an attachment adds it to the attachment list', async ({ page }) => {
      test.skip(!TEST_TICKET_ID, 'Set PRAXIS_TEST_TICKET_ID to run this test');
      const detailPage = new TicketDetailPage(page);
      await detailPage.goto(TEST_TICKET_ID);
      await detailPage.waitForLoaded();
      await detailPage.openAttachmentsTab();
      const countBefore = await detailPage.getAttachmentCount();
      await detailPage.uploadAttachment('fixtures/files/sample.pdf');
      await expect(detailPage.attachmentItems.filter({ hasText: 'sample.pdf' })).toBeVisible();
      expect(await detailPage.getAttachmentCount()).toBe(countBefore + 1);
    });

    test('a ticket with no attachments shows the empty state', async ({ page }) => {
      test.skip(!TEST_TICKET_ID, 'Set PRAXIS_TEST_TICKET_ID to run this test');
      const detailPage = new TicketDetailPage(page);
      await detailPage.goto(TEST_TICKET_ID);
      await detailPage.waitForLoaded();
      await detailPage.openAttachmentsTab();
      const count = await detailPage.getAttachmentCount();
      test.skip(count > 0, 'Ticket already has attachments');
      await expect(page.locator('.ant-empty')).toBeVisible();
    });
  });

  // ── Tenant scope enforcement (role-differentiated) ────────────────────────────
  //
  // Vijilan sees every ticket in the database, with no tenant restriction —
  // PRAXIS_TEST_TICKET_OUT_OF_SCOPE_ID names a real ticket that belongs to a
  // *different* partner than the Partner-role test account, so the two roles
  // are expected to diverge on this exact ticket: Vijilan opens it normally,
  // Partner gets the same load-error UI as a non-existent ticket. An earlier
  // version of this suite asserted the load-error outcome for both roles,
  // which was wrong for Vijilan — fixed here instead of carried forward.

  if (role.name === 'Vijilan') {
    test.describe(`[${role.name}] Tickets — Tenant Scope`, () => {

      test('Vijilan can open a ticket that belongs to a different partner tenant', async ({ page }) => {
        test.skip(!TEST_TICKET_OUT_OF_SCOPE_ID, 'Set PRAXIS_TEST_TICKET_OUT_OF_SCOPE_ID to run this test');
        const detailPage = new TicketDetailPage(page);
        await detailPage.goto(TEST_TICKET_OUT_OF_SCOPE_ID);
        await detailPage.expectVisible();
      });
    });
  }

  if (role.name === 'Partner') {
    test.describe(`[${role.name}] Tickets — Tenant Scope`, () => {

      test('Partner cannot open a ticket that belongs to a different partner tenant', async ({ page }) => {
        test.skip(!TEST_TICKET_OUT_OF_SCOPE_ID, 'Set PRAXIS_TEST_TICKET_OUT_OF_SCOPE_ID to run this test');
        const detailPage = new TicketDetailPage(page);
        await detailPage.goto(TEST_TICKET_OUT_OF_SCOPE_ID);
        await detailPage.expectLoadError();
      });

      test('every ticket visible in the list belongs to the partner\'s own company', async ({ page }) => {
        test.skip(!TEST_PARTNER_COMPANY, 'Set PRAXIS_TEST_PARTNER_COMPANY to run this test');
        const ticketsPage = new TicketsPage(page);
        await ticketsPage.goto();
        const rows = page.locator('.ant-table-tbody .ant-table-row');
        const count = await rows.count();
        test.skip(count === 0, 'No tickets visible to this partner in the environment');
        for (let i = 0; i < count; i++) {
          await expect(rows.nth(i)).toContainText(TEST_PARTNER_COMPANY);
        }
      });
    });
  }
}

// ── Cross-role comparison (Vijilan vs. Partner) ─────────────────────────────────
//
// The per-role suites above each run against only their own login and can't
// see the other role's data. This runs both roles' sessions side by side in
// one test to check the actual business rule directly: Vijilan's global view
// can never be smaller than a Partner's tenant-scoped subset of it.

base.describe('Tickets — Vijilan vs Partner Tenant Scope', () => {

  base('Vijilan sees at least as many tickets as Partner', async ({ browser }) => {
    const vijilanRole = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
    const partnerRole = PRAXIS_ROLES.find((r) => r.name === 'Partner');
    base.skip(
      !vijilanRole?.email || !vijilanRole?.password || !partnerRole?.email || !partnerRole?.password,
      'Both PRAXIS_VIJILAN_USER* and PRAXIS_PARTNER_USER* must be set to run this comparison',
    );

    const vijilanContext = await browser.newContext({
      baseURL: process.env.PRAXIS_BASE_URL,
      storageState: await getRoleStorageState(vijilanRole, browser),
    });
    const partnerContext = await browser.newContext({
      baseURL: process.env.PRAXIS_BASE_URL,
      storageState: await getRoleStorageState(partnerRole, browser),
    });

    try {
      const vijilanTickets = new TicketsPage(await vijilanContext.newPage());
      await vijilanTickets.goto();
      const vijilanTotal = await vijilanTickets.getTotalCount();

      const partnerTickets = new TicketsPage(await partnerContext.newPage());
      await partnerTickets.goto();
      const partnerTotal = await partnerTickets.getTotalCount();

      expect(vijilanTotal).toBeGreaterThanOrEqual(partnerTotal);
    } finally {
      await vijilanContext.close();
      await partnerContext.close();
    }
  });
});
