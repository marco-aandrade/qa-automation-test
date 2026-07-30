// @ts-check
import { test as base, expect } from '@playwright/test';
import { CasesPage } from '../../../../pages/PraxisPortal/CasesPage.js';
import { CaseDetailPage } from '../../../../pages/PraxisPortal/CaseDetailPage.js';
import { NewCasePage } from '../../../../pages/PraxisPortal/NewCasePage.js';
import { PRAXIS_ROLES, createAuthedTest, getRoleStorageState, BASE_URL } from '../../../../fixtures/praxis-fixtures.js';

// Covers docs/features/ui/Praxis/cases.feature (native Praxis "Cases"
// investigation UI, internally the "Case Cinema") — UI-observable scenarios
// only. Pure backend scenarios (exact HTTP status codes, 409 conflict on a
// duplicate link, idempotency) are out of scope, per the Gherkin's own
// framing as an API-level document.
//
// Cross-checked against the live frontend (ai-soc-platform/frontend). Several
// scenarios in the Gherkin have NO corresponding UI control at all in this
// build and are written below as documented `test.skip()`s rather than
// invented selectors:
//   - Manually adding an observable (Evidence tab is read-only; the only
//     mutating control there is a file upload, "Attach Evidence File").
//   - Linking/unlinking an incident from the case detail page (linking
//     happens from the Detections page, and there is no unlink control
//     anywhere in the app).
//   - Triggering the full AI pipeline (`run-pipeline`) or a workflow
//     (`run-workflow`) — no button posts to either endpoint from Case Cinema.
//   - The Cases list has NO pagination control whatsoever (renders the full
//     filtered array in one pass), unlike Tickets.
//   - An internal/customer-visible toggle on the comment compose box (it
//     always posts a public comment) and any customer-tier comment
//     visibility check (no customer-tier login exists in PRAXIS_ROLES).
//
// Every consequential/mutating action below (bulk status change, case
// creation, status change, escalation, running an agent) is opened and
// asserted, then cancelled — nothing is ever actually submitted. This is
// doubly important for the AI-triggering actions (Run agent, Regenerate
// summary): those have real inference-cost implications and must never be
// clicked through in an automated run.

const TEST_CASE_ID               = process.env.PRAXIS_TEST_CASE_ID;
const TEST_CASE_TITLE            = process.env.PRAXIS_TEST_CASE_TITLE;
const TEST_CASE_WITH_APPROVALS_ID = process.env.PRAXIS_TEST_CASE_WITH_APPROVALS_ID;
const TEST_CASE_OUT_OF_SCOPE_ID  = process.env.PRAXIS_TEST_CASE_OUT_OF_SCOPE_ID;

// Confirmed live (frontend/app/cases/page.tsx): the only priority vocabulary
// offered by the list's filter Select.
const CASE_PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];

for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Cases — Page Load ────────────────────────────────────────────────────

  test.describe(`[${role.name}] Cases — Page Load`, () => {

    test('heading, list, and toolbar are visible', async ({ page }) => {
      const casesPage = new CasesPage(page);
      await casesPage.goto();
      await casesPage.expectCasesPageVisible();
      await expect(casesPage.newCaseButton).toBeVisible();
      await expect(casesPage.searchInput).toBeVisible();
      await expect(casesPage.statusFilter).toBeVisible();
      await expect(casesPage.priorityFilter).toBeVisible();
      const count = await casesPage.getRowCount();
      if (count === 0) {
        await casesPage.expectNoResults();
      } else {
        expect(count).toBeGreaterThan(0);
      }
    });
  });

  // ── Cases — Search ───────────────────────────────────────────────────────

  test.describe(`[${role.name}] Cases — Search`, () => {

    test('search with no match shows the empty state', async ({ page }) => {
      const casesPage = new CasesPage(page);
      await casesPage.goto();
      await casesPage.search('__NO_MATCH_XYZ_99999__');
      await casesPage.expectNoResults();
    });

    test('search by known case narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_CASE_TITLE, 'Set PRAXIS_TEST_CASE_TITLE to run this test');
      const casesPage = new CasesPage(page);
      await casesPage.goto();
      const totalBefore = await casesPage.getRowCount();
      await casesPage.search(TEST_CASE_TITLE);
      await casesPage.expectRowVisible(TEST_CASE_TITLE);
      await casesPage.clearSearch();
      expect(await casesPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── Cases — Filter by Priority ───────────────────────────────────────────

  test.describe(`[${role.name}] Cases — Filter by Priority`, () => {

    for (const priority of CASE_PRIORITIES) {
      test(`filter by priority: "${priority}" narrows or maintains row count`, async ({ page }) => {
        const casesPage = new CasesPage(page);
        await casesPage.goto();
        const totalBefore = await casesPage.getRowCount();
        test.skip(totalBefore === 0, 'No cases in environment');
        await casesPage.filterByPriority(priority);
        expect(await casesPage.getRowCount()).toBeLessThanOrEqual(totalBefore);
        await casesPage.clearPriorityFilter();
        expect(await casesPage.getRowCount()).toBe(totalBefore);
      });
    }
  });

  // ── Cases — Pagination ───────────────────────────────────────────────────
  //
  // Confirmed live (frontend/app/cases/page.tsx): the list renders the
  // entire filtered array in one pass — there is no `.ant-pagination`, page
  // size control, or "next page" affordance anywhere on this page (unlike
  // Tickets). Nothing to test here; documented rather than silently omitted.

  test.describe(`[${role.name}] Cases — Pagination`, () => {
    test('Cases list has no pagination control in the current frontend', async () => {
      test.skip(true, 'Cases list renders the full filtered result set with no pagination UI — see file header comment');
    });
  });

  // ── Cases — Bulk Action ──────────────────────────────────────────────────
  //
  // Never actually applies Assign/Resolve/Close (would mutate real case
  // data) — Assign-to-me and Resolve fire immediately with no confirmation
  // step at all in this UI, so they are only asserted visible, never
  // clicked. Close is the one bulk action gated behind a Popconfirm, so it's
  // the one exercised end-to-end, cancel-only, matching the convention used
  // for every other destructive/mutating flow in this suite.

  test.describe(`[${role.name}] Cases — Bulk Action`, () => {

    test('selecting a row shows the bulk toolbar; Close can be opened and cancelled', async ({ page }) => {
      test.skip(!TEST_CASE_TITLE, 'Set PRAXIS_TEST_CASE_TITLE to run this test');
      const casesPage = new CasesPage(page);
      await casesPage.goto();
      // Narrow via search first — the unfiltered list can be long and the
      // known case isn't guaranteed to be first in DOM order.
      await casesPage.search(TEST_CASE_TITLE);
      await casesPage.selectRowByText(TEST_CASE_TITLE);
      await expect(casesPage.selectedCountLabel).toContainText('1 selected');
      await expect(casesPage.bulkAssignButton).toBeVisible();
      await expect(casesPage.bulkResolveButton).toBeVisible();
      await expect(casesPage.bulkCloseButton).toBeVisible();
      await casesPage.clickBulkClose();
      await expect(casesPage.bulkClosePopconfirm).toContainText('Close selected cases?');
      await casesPage.cancelBulkClose();
      // Row is still there, untouched.
      await casesPage.expectRowVisible(TEST_CASE_TITLE);
    });
  });

  // ── New Case ──────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Cases — New Case`, () => {

    test('submitting an empty title shows a required-field warning', async ({ page }) => {
      const newCasePage = new NewCasePage(page);
      await newCasePage.goto();
      await newCasePage.expectFormVisible();
      await newCasePage.submitEmpty();
      await expect(newCasePage.warningToast).toContainText(/title is required/i);
      // Never actually navigated away — still on the form.
      await expect(page).toHaveURL(/\/cases\/new$/);
    });

    test('"Back to Cases" discards the draft without creating a case', async ({ page }) => {
      const casesPage = new CasesPage(page);
      const newCasePage = new NewCasePage(page);
      await casesPage.goto();
      const totalBefore = await casesPage.getRowCount();
      await newCasePage.goto();
      await newCasePage.fillTitle(`Draft case — never submitted (${Date.now()})`);
      await newCasePage.fillDescription('Should never be created — Back to Cases is clicked instead of Create.');
      await newCasePage.goBackToCases();
      await expect(page).toHaveURL(/\/cases$/);
      await casesPage.expectCasesPageVisible();
      expect(await casesPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── Case Detail ───────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Case Detail`, () => {

    test('detail page loads for a known case id with key metadata visible', async ({ page }) => {
      test.skip(!TEST_CASE_ID, 'Set PRAXIS_TEST_CASE_ID to run this test');
      const detailPage = new CaseDetailPage(page);
      await detailPage.goto(TEST_CASE_ID);
      await detailPage.expectCaseDetailVisible();
      await expect(detailPage.severityBadge).toBeVisible();
      await expect(detailPage.statusTag).toBeVisible();
      await expect(detailPage.assigneeLabel).toBeVisible();
      // CaseSLAStrip renders nothing at all when the case has no SLA policy
      // attached (worst_status === "no_policy") — soft-check only.
      if (await detailPage.slaStrip.isVisible().catch(() => false)) {
        await expect(detailPage.slaStrip).toBeVisible();
      }
    });

    test('opening a non-existent case id surfaces a load error', async ({ page }) => {
      const detailPage = new CaseDetailPage(page);
      await detailPage.goto('999999999');
      await detailPage.expectLoadError();
    });
  });

  // ── Case Detail — Update metadata (Change Status) ────────────────────────

  test.describe(`[${role.name}] Case Detail — Update Metadata`, () => {

    test('Change Status opens a modal that can be cancelled, leaving status unchanged', async ({ page }) => {
      test.skip(!TEST_CASE_ID, 'Set PRAXIS_TEST_CASE_ID to run this test');
      const detailPage = new CaseDetailPage(page);
      await detailPage.goto(TEST_CASE_ID);
      const statusBefore = await detailPage.statusTag.textContent();
      await detailPage.changeStatusButton.click();
      await detailPage.waitForModal();
      await expect(detailPage.modal).toBeVisible();
      await detailPage.cancelModal();
      expect(await detailPage.statusTag.textContent()).toBe(statusBefore);
    });
  });

  // ── Case Detail — Timeline & Comments ────────────────────────────────────

  test.describe(`[${role.name}] Case Detail — Timeline`, () => {

    test('Timeline tab shows the comment composer and any recorded events', async ({ page }) => {
      test.skip(!TEST_CASE_ID, 'Set PRAXIS_TEST_CASE_ID to run this test');
      const detailPage = new CaseDetailPage(page);
      await detailPage.goto(TEST_CASE_ID);
      await detailPage.openTimelineTab();
      await detailPage.expectTabActive(detailPage.tabTimeline);
      await expect(detailPage.commentInput).toBeVisible();
      await expect(detailPage.commentSubmitButton).toBeVisible();
      // Status changes / comments / agent runs / approvals all render as
      // entries on this same unified timeline (TimelineTab.tsx) — assert
      // whichever the case actually has: either populated entries or the
      // documented empty state, never neither.
      const hasEmptyMessage = await page.getByText(/no timeline events recorded yet/i).isVisible().catch(() => false);
      const hasEntries = await page.getByText('Add Public Comment').isVisible().catch(() => false);
      expect(hasEmptyMessage || hasEntries).toBeTruthy();
    });

    // A comment is posted here for real — same "low-risk, non-destructive
    // addition" rationale as Notes/attachments elsewhere in this suite
    // (tickets.spec.js's "adding a note" test): posting a public comment
    // only appends a row, it never changes case status/links, and costs
    // nothing (no AI/agent spend involved).
    test('posting a comment appends it to the timeline', async ({ page }) => {
      test.skip(!TEST_CASE_ID, 'Set PRAXIS_TEST_CASE_ID to run this test');
      const detailPage = new CaseDetailPage(page);
      await detailPage.goto(TEST_CASE_ID);
      await detailPage.openTimelineTab();
      const commentText = `QA automated comment — safe to ignore (${Date.now()})`;
      await detailPage.commentInput.fill(commentText);
      await detailPage.commentSubmitButton.click();
      await expect(page.getByText(commentText)).toBeVisible({ timeout: 10_000 });
    });

    test('there is no internal/customer-visible toggle on the comment composer', async () => {
      test.skip(true, 'Confirmed against TimelineTab.tsx: the compose box always posts is_internal:false ("Add Public Comment") — no toggle exists in this UI. Customer-tier visibility gating can\'t be verified either, since PRAXIS_ROLES has no customer-tier login.');
    });
  });

  // ── Case Detail — Linking/Unlinking Incidents ────────────────────────────

  test.describe(`[${role.name}] Case Detail — Linked Incidents`, () => {

    test('linking/unlinking an incident from the case detail page has no UI control', async () => {
      test.skip(true, 'Confirmed against components/cases/cinema/**: linking a detection to a case happens from the Detections page (app/detections/[id]/page.tsx), not from Case Cinema, and there is no "unlink" control anywhere in the frontend at all.');
    });
  });

  // ── Case Detail — Evidence / Observables ─────────────────────────────────

  test.describe(`[${role.name}] Case Detail — Evidence`, () => {

    test('Evidence tab lists linked detections and observables', async ({ page }) => {
      test.skip(!TEST_CASE_ID, 'Set PRAXIS_TEST_CASE_ID to run this test');
      const detailPage = new CaseDetailPage(page);
      await detailPage.goto(TEST_CASE_ID);
      await detailPage.openEvidenceTab();
      await detailPage.expectTabActive(detailPage.tabEvidence);
      await expect(detailPage.attachEvidenceFileButton).toBeVisible();
    });

    test('manually adding an observable has no UI control', async () => {
      test.skip(true, 'Confirmed against EvidenceTab.tsx: observables are read-only here (auto-extracted from linked detections) — the only mutating control is a file upload ("Attach Evidence File"), there is no "add observable" modal or type selector anywhere in this UI.');
    });
  });

  // ── Case Detail — Pending Approvals & Playbook Audit ─────────────────────

  test.describe(`[${role.name}] Case Detail — Approvals & Audit`, () => {

    test('Response tab surfaces the pending-approvals strip when the case has any', async ({ page }) => {
      test.skip(!TEST_CASE_WITH_APPROVALS_ID, 'Set PRAXIS_TEST_CASE_WITH_APPROVALS_ID to run this test');
      const detailPage = new CaseDetailPage(page);
      await detailPage.goto(TEST_CASE_WITH_APPROVALS_ID);
      await detailPage.openResponseTab();
      await detailPage.expectTabActive(detailPage.tabResponse);
      await expect(detailPage.proposedActionsHeading).toBeVisible();
      await expect(detailPage.pendingApprovalsStrip).toBeVisible();
      await expect(detailPage.goToApprovalsQueueButton).toBeVisible();
    });

    test('Audit tab shows the playbook execution audit trail', async ({ page }) => {
      test.skip(!TEST_CASE_ID, 'Set PRAXIS_TEST_CASE_ID to run this test');
      const detailPage = new CaseDetailPage(page);
      await detailPage.goto(TEST_CASE_ID);
      await detailPage.openAuditTab();
      await detailPage.expectTabActive(detailPage.tabAudit);
      // AuditTab.tsx renders either unified rows (actions + agent runs) or
      // an AntD <Empty> with this exact description — assert one or the
      // other, matching the "Timeline" test's soft-check pattern above.
      const hasEmpty = await page.getByText(/no actions executed and no agent runs linked/i).isVisible().catch(() => false);
      const hasRows = (await page.locator('.ant-tag', { hasText: /^(ACTION|AGENT)$/ }).count()) > 0;
      expect(hasEmpty || hasRows).toBeTruthy();
    });
  });

  // ── Case Detail — Consequential Actions (assert-then-cancel only) ────────
  //
  // Escalate / Run agent are consequential (escalation bumps priority and
  // notifies a recipient; Run agent queues a real, billable AI agent run).
  // Every test below only opens the control and asserts its contents, then
  // cancels out of the modal — nothing is ever actually escalated or run.

  test.describe(`[${role.name}] Case Detail — Escalate`, () => {

    test('Escalate to Partner opens a modal that can be cancelled without escalating', async ({ page }) => {
      test.skip(!TEST_CASE_ID, 'Set PRAXIS_TEST_CASE_ID to run this test');
      const detailPage = new CaseDetailPage(page);
      await detailPage.goto(TEST_CASE_ID);
      await expect(detailPage.escalateToCustomerButton).toBeVisible();
      await detailPage.escalateToPartnerButton.click();
      await detailPage.waitForModal();
      await expect(detailPage.escalateReasonInput).toBeVisible();
      await detailPage.cancelModal();
    });
  });

  test.describe(`[${role.name}] Case Detail — AI Actions (never executed)`, () => {

    test('Regenerate narrative control is only offered once a summary exists, and is never clicked', async ({ page }) => {
      test.skip(!TEST_CASE_ID, 'Set PRAXIS_TEST_CASE_ID to run this test');
      const detailPage = new CaseDetailPage(page);
      await detailPage.goto(TEST_CASE_ID);
      await detailPage.openNarrativeTab();
      await detailPage.expectTabActive(detailPage.tabNarrative);
      const hasSummary = await detailPage.regenerateSummaryButton.isVisible().catch(() => false);
      if (hasSummary) {
        await expect(detailPage.regenerateSummaryButton).toBeVisible();
      } else {
        await expect(detailPage.noSummaryYetMessage).toBeVisible();
      }
      // Deliberately never clicked either way — see file header comment.
    });

    test('Run agent opens a modal that can be cancelled without queuing a run', async ({ page }) => {
      test.skip(!TEST_CASE_ID, 'Set PRAXIS_TEST_CASE_ID to run this test');
      const detailPage = new CaseDetailPage(page);
      await detailPage.goto(TEST_CASE_ID);
      await detailPage.runAgentButton.click();
      await detailPage.waitForModal();
      await expect(detailPage.runAgentSelect).toBeVisible();
      await detailPage.cancelModal();
    });

    test('triggering the full AI pipeline or a workflow has no UI control', async () => {
      test.skip(true, 'Confirmed against components/cases/cinema/**: no button anywhere in Case Cinema posts to /run-pipeline or /run-workflow — these are backend-only in the current build.');
    });
  });

  // ── Case Detail — Tenant scope (role-differentiated) ─────────────────────
  //
  // Same convention established for Tickets/Assets: PRAXIS_TEST_CASE_OUT_OF_SCOPE_ID
  // names a real case belonging to a different partner than the Partner-role
  // test account. Vijilan has no tenant restriction and opens it normally;
  // Partner is expected to hit the same load-error surface as a
  // non-existent case.

  if (role.name === 'Vijilan') {
    test.describe(`[${role.name}] Case Detail — Tenant Scope`, () => {
      test('Vijilan can open a case that belongs to a different partner tenant', async ({ page }) => {
        test.skip(!TEST_CASE_OUT_OF_SCOPE_ID, 'Set PRAXIS_TEST_CASE_OUT_OF_SCOPE_ID to run this test');
        const detailPage = new CaseDetailPage(page);
        await detailPage.goto(TEST_CASE_OUT_OF_SCOPE_ID);
        await detailPage.expectCaseDetailVisible();
      });
    });
  }

  if (role.name === 'Partner') {
    test.describe(`[${role.name}] Case Detail — Tenant Scope`, () => {
      test('Partner cannot open a case that belongs to a different partner tenant', async ({ page }) => {
        test.skip(!TEST_CASE_OUT_OF_SCOPE_ID, 'Set PRAXIS_TEST_CASE_OUT_OF_SCOPE_ID to run this test');
        const detailPage = new CaseDetailPage(page);
        await detailPage.goto(TEST_CASE_OUT_OF_SCOPE_ID);
        await detailPage.expectLoadError();
      });

      test('per-row tenant-scope check is not possible on the Cases list', async () => {
        test.skip(true, 'Confirmed against frontend/app/cases/page.tsx: the case-row grid has no company/subscriber column at all (Key/Title/Priority/Status/Detections/Age only) — unlike Tickets/Assets/Devices, there is no per-row text to assert against PRAXIS_TEST_PARTNER_COMPANY. Scope is instead checked via the cross-role row-count comparison below.');
      });
    });
  }
}

// ── Cross-role comparison (Vijilan vs. Partner) ─────────────────────────────
//
// Same rationale as the equivalent Tickets/Assets suites: runs both roles'
// sessions side by side to check the actual business rule directly —
// Vijilan's global view can never be smaller than a Partner's tenant-scoped
// subset of it.

base.describe('Cases — Vijilan vs Partner Tenant Scope', () => {

  base('Vijilan sees at least as many cases as Partner', async ({ browser }) => {
    const vijilanRole = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
    const partnerRole = PRAXIS_ROLES.find((r) => r.name === 'Partner');
    base.skip(
      !vijilanRole?.email || !vijilanRole?.password || !partnerRole?.email || !partnerRole?.password,
      'Both PRAXIS_VIJILAN_USER* and PRAXIS_PARTNER_USER* must be set to run this comparison',
    );

    const vijilanContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(vijilanRole, browser) });
    const partnerContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(partnerRole, browser) });

    try {
      const vijilanCases = new CasesPage(await vijilanContext.newPage());
      await vijilanCases.goto();
      const vijilanTotal = await vijilanCases.getTotalCount();

      const partnerCases = new CasesPage(await partnerContext.newPage());
      await partnerCases.goto();
      const partnerTotal = await partnerCases.getTotalCount();

      expect(vijilanTotal).toBeGreaterThanOrEqual(partnerTotal);
    } finally {
      await vijilanContext.close();
      await partnerContext.close();
    }
  });
});
