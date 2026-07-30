// @ts-check
import { test as base, expect } from '@playwright/test';
import { TicketsPage, TICKET_STATUSES, TICKET_SEVERITIES, TICKET_TYPES } from '../../../../pages/PraxisPortal/TicketsPage.js';
import { TicketDetailPage } from '../../../../pages/PraxisPortal/TicketDetailPage.js';
import { PRAXIS_ROLES, createAuthedTest, getRoleStorageState } from '../../../../fixtures/praxis-fixtures.js';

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
      // The app's search debounce can still be settling a stale, previously
      // in-flight "brute force"-filtered request when clearSearch() returns
      // (the spinner toggles too quickly around this second request to
      // reliably observe), so the row count briefly reads the filtered total
      // even after clearSearch() resolves — confirmed flaky (T-045). Same
      // fix already applied in credentials.spec.js's equivalent test: poll
      // for the real end state instead of reading getRowCount() once. Still
      // asserts the exact same value, it just tolerates the extra in-flight
      // round-trip.
      await expect.poll(() => ticketsPage.getRowCount(), { timeout: 10_000 }).toBe(totalBefore);
    });
  });

  // ── Filters — Status, Severity, Type (happy + unhappy) ─────────────────────────

  test.describe(`[${role.name}] Tickets — Filter by Status`, () => {

    for (const status of TICKET_STATUSES) {
      test(`filter by status: "${status}" shows only matching rows`, async ({ page }) => {
        const ticketsPage = new TicketsPage(page);
        await ticketsPage.goto();
        await ticketsPage.filterByStatus(status);
        // Scoped to the Status column — a bare '.ant-table-tbody .ant-tag'
        // also matches the Severity column's tag, which sits earlier in DOM
        // order and was winning `.first()`/`.nth()` lookups here (confirmed
        // live: filtering by status "New" read back "Low2", the Severity
        // tag's text, instead of the Status tag). See
        // TicketsPage.statusTags doc for the column-order details.
        const tags = ticketsPage.statusTags;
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
      const tags = ticketsPage.statusTags;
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
        // Scoped to the Severity column (see TicketsPage.statusTags doc for
        // why a bare '.ant-tag' locator is unsafe here too). The rendered
        // tag text is the bare level plus its numeric score concatenated,
        // e.g. "Low2" or "Critical9" (confirmed live) — it never contains
        // the "(1-3)"-style range suffix from the filter's own label, so
        // match on the level word only.
        const tags = ticketsPage.severityTags;
        const count = await tags.count();
        const severityLevel = severity.split(' ')[0];
        if (count === 0) {
          await ticketsPage.expectNoResults();
        } else {
          for (let i = 0; i < Math.min(count, 5); i++) {
            await expect(tags.nth(i)).toContainText(severityLevel);
          }
        }
        await ticketsPage.clearSeverityFilter();
        // Same debounced-reload race as the search-clear flake (T-045): the
        // clear can resolve while a stale, still-in-flight filtered request
        // is settling, so a single getRowCount() read briefly sees the
        // filtered total. Poll for the same exact expected value.
        await expect.poll(() => ticketsPage.getRowCount(), { timeout: 10_000 }).toBe(totalBefore);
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
        // The Type column renders as plain text, not an `.ant-tag` at all
        // (confirmed live) — a bare '.ant-tag' locator here was matching the
        // Severity/Status columns' tags instead and comparing their text
        // against the Type label (e.g. expected "Alert", got "Low2"). Read
        // the Type column's own cell text instead.
        const cells = ticketsPage.typeCells;
        const count = await cells.count();
        if (count === 0) {
          await ticketsPage.expectNoResults();
        } else {
          for (let i = 0; i < Math.min(count, 5); i++) {
            await expect(cells.nth(i)).toContainText(type);
          }
        }
        await ticketsPage.clearTypeFilter();
        // Same debounced-reload race noted on the Severity filter test above.
        await expect.poll(() => ticketsPage.getRowCount(), { timeout: 10_000 }).toBe(totalBefore);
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

    // TEST_TICKET_ID is a single shared, mutable ticket reused by every test
    // below across every run of this suite — a prior run's "close"/"start
    // investigation" actions leave it in whatever status that run ended on
    // (confirmed live: found "Closed" here from an earlier run), which
    // disables the Start Investigation action below and breaks its "an open
    // ticket" precondition (T-029/T-069 failures were exactly this). Reset
    // it to "Open" before each test instead of assuming a fixed starting
    // status, so this suite doesn't depend on run order/history.
    test.beforeEach(async ({ page }) => {
      test.skip(!TEST_TICKET_ID, 'Set PRAXIS_TEST_TICKET_ID to run this test');
      const detailPage = new TicketDetailPage(page);
      await detailPage.goto(TEST_TICKET_ID);
      await detailPage.waitForLoaded();
      if (await detailPage.reopenBtn.isVisible().catch(() => false) && await detailPage.reopenBtn.isEnabled()) {
        await detailPage.reopen();
        await detailPage.expectStatus('Open');
      }
    });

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
      // "Set Resolution" is a classification dropdown, not a free-text note
      // field (see TicketDetailPage.closeWithResolution doc) — pass one of
      // its actual options.
      await detailPage.closeWithResolution('False Positive');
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
      // TEST_TICKET_ID is a shared fixture reused by every run — a hardcoded
      // note body accumulates duplicate notes across runs (confirmed live:
      // two prior runs' notes with this exact same text were both still
      // present), which turns the `.filter({ hasText })` lookup below into a
      // strict-mode violation (matches >1 element) instead of a single
      // unique match. Make the body unique per run so this assertion stays
      // unambiguous regardless of run history.
      const noteText = `Checked logs, no lateral movement found (${Date.now()})`;
      await detailPage.addNote(noteText);
      await expect(detailPage.noteItems.filter({ hasText: noteText })).toBeVisible();
      // A one-shot getNoteCount() right after the note becomes visible can
      // still catch a transient extra render (confirmed live: briefly reads
      // countBefore + 2 before settling) — poll for the same exact expected
      // value instead, same pattern already used for the debounced-reload
      // race noted on the filter tests above (T-045).
      await expect.poll(() => detailPage.getNoteCount(), { timeout: 10_000 }).toBe(countBefore + 1);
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
