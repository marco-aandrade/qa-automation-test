// @ts-check
import { test as base, expect } from '@playwright/test';
import { ApprovalsPage } from '../../../../pages/PraxisPortal/ApprovalsPage.js';
import { QueuePage } from '../../../../pages/PraxisPortal/QueuePage.js';
import { AppShellPage } from '../../../../pages/PraxisPortal/AppShellPage.js';
import { PRAXIS_ROLES, createAuthedTest } from '../../../../fixtures/praxis-fixtures.js';

// Every suite below runs once per Praxis user role (Vijilan admin, Partner)
// — see fixtures/praxis-fixtures.js for the session-caching rationale.
//
// Neither /approvals nor /queue exposes tenant/company text per row (unlike
// Assets/Devices/Exceptions), so the usual "every row contains
// PRAXIS_TEST_PARTNER_COMPANY" tenant-scope assertion isn't possible here.
// Role differentiation is instead checked via the MSSP by-tenant rollup
// panel, which is the one piece of UI that visibly differs between tiers
// (see the "Grouped-by-tenant view" / "Tenant Scope" suites below).
//
// Approve/Reject/Bulk-decide are consequential, potentially irreversible
// actions (they queue or cancel a real ActionExecution) — every test below
// only opens and asserts the decision controls, then cancels. Nothing is
// ever actually approved, rejected, or bulk-decided.
for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Approvals — Page Load ───────────────────────────────────────────────────

  test.describe(`[${role.name}] Approvals — Page Load`, () => {

    test('heading, list, and toolbar are visible', async ({ page }) => {
      const approvalsPage = new ApprovalsPage(page);
      await approvalsPage.goto();
      await approvalsPage.expectApprovalCenterVisible();
      await expect(approvalsPage.showAllToggleBtn).toBeVisible();
      await expect(approvalsPage.pendingCountText).toBeVisible();
      const rowCount = await approvalsPage.approvalRows.count();
      if (rowCount === 0) {
        await expect(approvalsPage.emptyState).toBeVisible();
      } else {
        await expect(approvalsPage.approvalRows.first()).toBeVisible();
      }
    });

    // AppShell.tsx renders a live pending-count Badge on the "Approvals" nav
    // item (Respond group) whenever pendingApprovals > 0 — a good
    // UI-observable signal that the badge reflects real backend state.
    test('Approvals nav item reflects the pending count as a live badge', async ({ page }) => {
      const approvalsPage = new ApprovalsPage(page);
      const appShell = new AppShellPage(page);
      await approvalsPage.goto();
      const headerText = (await approvalsPage.pendingCountText.textContent()) ?? '';
      const pendingCount = Number(headerText.match(/(\d+)\s+pending/)?.[1] ?? 0);
      const navBadge = appShell.navApprovals.locator('.ant-badge-count');
      if (pendingCount > 0) {
        await expect(navBadge.first()).toBeVisible();
      } else {
        await expect(navBadge).toHaveCount(0);
      }
    });

    test('toggling "Show all" / "Pending only" changes the toolbar label', async ({ page }) => {
      const approvalsPage = new ApprovalsPage(page);
      await approvalsPage.goto();
      const labelBefore = await approvalsPage.showAllToggleBtn.textContent();
      await approvalsPage.toggleShowAll();
      await expect(approvalsPage.showAllToggleBtn).not.toHaveText(labelBefore ?? '');
      // restore original state
      await approvalsPage.toggleShowAll();
    });
  });

  // ── Approvals — Grouped-by-tenant / Tenant scope (role-differentiated) ──────
  //
  // /api/v1/approvals/by-tenant is fetched for every role, but the frontend
  // only renders the rollup panel when it returns more than one tenant
  // (frontend/app/approvals/page.tsx) — in practice that only ever happens
  // for a platform/MSSP-wide view (Vijilan), never for a single-tenant
  // Partner account, and errors (e.g. a 403 for Partner) are swallowed and
  // simply hide the panel.

  if (role.name === 'Vijilan') {
    test.describe(`[${role.name}] Approvals — Grouped-by-tenant view`, () => {
      test('MSSP admin sees a per-tenant pending rollup when more than one tenant has pending approvals', async ({ page }) => {
        const approvalsPage = new ApprovalsPage(page);
        await approvalsPage.goto();
        const visible = await approvalsPage.byTenantRollup.isVisible().catch(() => false);
        test.skip(!visible, 'Rollup only renders when the by-tenant endpoint returns more than one tenant with pending approvals — not the case in this environment right now');
        await approvalsPage.expectTenantRollupContainsTotalPending();
      });
    });
  }

  if (role.name === 'Partner') {
    test.describe(`[${role.name}] Approvals — Tenant Scope`, () => {
      test('Partner-tier user does not see the multi-tenant rollup panel', async ({ page }) => {
        const approvalsPage = new ApprovalsPage(page);
        await approvalsPage.goto();
        await expect(approvalsPage.byTenantRollup).toHaveCount(0);
      });
    });
  }

  // ── Approvals — Blast Radius Review ─────────────────────────────────────────
  //
  // Any pending row can be expanded in place (no specific known ID needed —
  // clicking whichever row is currently pending is both simpler and more
  // durable than pinning a specific approval ID, which would go stale the
  // moment that approval is actually decided in the live environment).

  test.describe(`[${role.name}] Approvals — Blast Radius Review`, () => {

    test('expanding a pending approval reveals its blast-radius detail', async ({ page }) => {
      const approvalsPage = new ApprovalsPage(page);
      await approvalsPage.goto();
      const count = await approvalsPage.approvalRows.count();
      test.skip(count === 0, 'No pending approvals visible in this environment right now');
      await approvalsPage.expandRow(approvalsPage.approvalRows.first());
      await expect(approvalsPage.blastRadiusCard.or(approvalsPage.blastRadiusEmpty)).toBeVisible();
    });
  });

  // ── Approvals — Approve / Reject (cancel-only) ──────────────────────────────
  //
  // Never actually approves or rejects — these queue or cancel a real
  // ActionExecution. Only the controls are asserted, then the confirmation
  // modal is cancelled.

  test.describe(`[${role.name}] Approvals — Approve (cancel only)`, () => {

    test('Approve opens a confirmation with an optional note and can be cancelled without deciding', async ({ page }) => {
      const approvalsPage = new ApprovalsPage(page);
      await approvalsPage.goto();
      const count = await approvalsPage.approvalRows.count();
      test.skip(count === 0, 'No pending approvals visible in this environment right now');
      const row = approvalsPage.approvalRows.first();
      await approvalsPage.approveBtn(row).click();
      await approvalsPage.decisionModal.waitFor({ state: 'visible' });
      await expect(approvalsPage.decisionConfirmBtn).toBeVisible();
      await expect(approvalsPage.decisionNoteInput).toBeVisible();
      await approvalsPage.cancelDecisionModal();
      // Cancelling must not decide anything — the row is still pending with
      // its Approve control intact.
      await expect(approvalsPage.approveBtn(row)).toBeVisible();
    });
  });

  test.describe(`[${role.name}] Approvals — Reject (cancel only)`, () => {

    test('Reject opens a confirmation with a reason field and can be cancelled without deciding', async ({ page }) => {
      const approvalsPage = new ApprovalsPage(page);
      await approvalsPage.goto();
      const count = await approvalsPage.approvalRows.count();
      test.skip(count === 0, 'No pending approvals visible in this environment right now');
      const row = approvalsPage.approvalRows.first();
      await approvalsPage.rejectBtn(row).click();
      await approvalsPage.decisionModal.waitFor({ state: 'visible' });
      await expect(approvalsPage.decisionConfirmBtn).toBeVisible();
      await expect(approvalsPage.decisionNoteInput).toBeVisible();
      // Confirmed live: the reason/note field is optional for both Approve
      // and Reject — the Confirm button is never disabled based on note
      // content, so there is no "reason required to reject" gate to
      // validate. Verifying that would require actually submitting a
      // decision, which is forbidden here — documented instead of asserted.
      await approvalsPage.decisionNoteInput.fill('Test-only note, not submitted');
      await approvalsPage.cancelDecisionModal();
      await expect(approvalsPage.rejectBtn(row)).toBeVisible();
    });
  });

  // ── Approvals — Bulk Decide ──────────────────────────────────────────────────

  test.describe(`[${role.name}] Approvals — Bulk Decide`, () => {

    test('bulk-approve/bulk-reject with a shared note (not yet exposed in the UI)', async () => {
      test.skip(
        true,
        'No bulk-select/bulk-decide UI exists on /approvals in the current app — confirmed against '
        + 'frontend/app/approvals/page.tsx: rows have no selection checkbox and there is no bulk-decide '
        + 'button anywhere on the page. The backend bulk-decide endpoint exists '
        + '(docs/features/ui/Praxis/approvals_and_actions.feature) but nothing in the UI surfaces it yet '
        + '— flagged as a product/page-object gap, not a test gap.',
      );
    });
  });

  // ── Approvals — Blocked Policy ───────────────────────────────────────────────

  test.describe(`[${role.name}] Approvals — Blocked Policy`, () => {

    test('a blocked-policy action shows a disabled/absent approve control (not observable from this list)', async () => {
      test.skip(
        true,
        '"blocked" policy actions never create an approval record at all '
        + '(approvals_and_actions.feature: "no approval record is created"), so a blocked item can never '
        + 'appear as a pending row on /approvals, and the row payload returned by /api/v1/approvals carries '
        + 'no policy-tier/impact field to render a "blocked" tag on regardless. The recommend_only/blocked/'
        + 'execute/approval_required policy surfaces instead on the Case Cinema Response/Audit tabs '
        + '(components/cases/cinema/tabs/ResponseTab.tsx, AuditTab.tsx) — out of scope for this spec.',
      );
    });
  });

  // ── My Queue — Page Load ─────────────────────────────────────────────────────

  test.describe(`[${role.name}] My Queue — Page Load`, () => {

    test('heading, toolbar, and case list are visible', async ({ page }) => {
      const queuePage = new QueuePage(page);
      await queuePage.goto();
      await queuePage.expectQueuePageVisible();
      await expect(queuePage.refreshButton).toBeVisible();
      await expect(queuePage.searchInput).toBeVisible();
      await expect(queuePage.filterRadio('All Cases')).toBeVisible();
      const count = await queuePage.queueItems.count();
      if (count === 0) {
        await expect(queuePage.emptyState).toBeVisible();
      } else {
        await expect(queuePage.queueItems.first()).toBeVisible();
      }
    });
  });

  // ── My Queue — Search ────────────────────────────────────────────────────────

  test.describe(`[${role.name}] My Queue — Search`, () => {

    test('search with no match shows the empty state', async ({ page }) => {
      const queuePage = new QueuePage(page);
      await queuePage.goto();
      await queuePage.search('__NO_MATCH_XYZ_99999__');
      await expect(queuePage.emptyState).toBeVisible();
    });

    test('clearing the search restores the full list', async ({ page }) => {
      const queuePage = new QueuePage(page);
      await queuePage.goto();
      const totalBefore = await queuePage.queueItems.count();
      await queuePage.search('__NO_MATCH_XYZ_99999__');
      await expect(queuePage.emptyState).toBeVisible();
      await queuePage.search('');
      await expect.poll(() => queuePage.queueItems.count()).toBe(totalBefore);
    });
  });

  // ── My Queue — Filter by case bucket ─────────────────────────────────────────

  test.describe(`[${role.name}] My Queue — Filter by case bucket`, () => {

    for (const label of ['My Cases', 'Unassigned', 'Critical / High']) {
      test(`"${label}" filter narrows or maintains the list`, async ({ page }) => {
        const queuePage = new QueuePage(page);
        await queuePage.goto();
        const totalBefore = await queuePage.queueItems.count();
        await queuePage.filterBy(label);
        await expect.poll(() => queuePage.queueItems.count()).toBeLessThanOrEqual(totalBefore);
        // restore
        await queuePage.filterBy('All Cases');
        await expect.poll(() => queuePage.queueItems.count()).toBe(totalBefore);
      });
    }
  });

  // ── My Queue — Refresh ────────────────────────────────────────────────────────

  test.describe(`[${role.name}] My Queue — Refresh`, () => {

    test('refresh button reloads the list', async ({ page }) => {
      const queuePage = new QueuePage(page);
      await queuePage.goto();
      await queuePage.refresh();
      await queuePage.expectQueuePageVisible();
    });
  });
}
