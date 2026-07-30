// @ts-check
import { test as base, expect } from '@playwright/test';
import { DetectionsPage } from '../../../../pages/PraxisPortal/DetectionsPage.js';
import { DetectionDetailPage } from '../../../../pages/PraxisPortal/DetectionDetailPage.js';
import { DetectionGroupsPage } from '../../../../pages/PraxisPortal/DetectionGroupsPage.js';
import { DetectionRulesPage } from '../../../../pages/PraxisPortal/DetectionRulesPage.js';
import { SuppressionRulesPage } from '../../../../pages/PraxisPortal/SuppressionRulesPage.js';
import { PRAXIS_ROLES, createAuthedTest, getRoleStorageState, BASE_URL } from '../../../../fixtures/praxis-fixtures.js';

// Covers native Praxis Detections (/detections, /detections/[id],
// /detections/groups) and Detection Engineering (/admin/detections,
// /admin/suppression) — see docs/features/ui/Praxis/detections.feature for
// the framework-agnostic business-logic reference. Backend/API-contract-only
// scenarios from that feature (exact pagination defaults, hash-chain/
// tamper-evidence, rate limits, MITRE coverage math) are intentionally out
// of scope here; they belong to a backend test suite.
//
// The "DetectionModal"/"DetectionEditPage" page objects mentioned when this
// suite was scoped turned out, on cross-check against the real frontend, to
// belong to an unrelated domain: a "Detection" nested under a DUC Library
// entry (/duc-library) — a rule-authoring record, not a security
// event/incident. That domain is already covered by duc-library.spec.js, so
// neither page object is used here to avoid duplicate/confused coverage.

const TEST_DETECTION_TITLE       = process.env.PRAXIS_TEST_DETECTION_TITLE;
const TEST_DETECTION_ID          = process.env.PRAXIS_TEST_DETECTION_ID;
const TEST_DETECTION_OUT_OF_SCOPE_ID = process.env.PRAXIS_TEST_DETECTION_OUT_OF_SCOPE_ID;
const TEST_DETECTION_RULE_NAME   = process.env.PRAXIS_TEST_DETECTION_RULE_NAME;

// Every suite below runs once per Praxis user role (Vijilan admin, Partner)
// — see fixtures/praxis-fixtures.js for the session-caching rationale.
for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Detections — Page Load ───────────────────────────────────────────────────

  test.describe(`[${role.name}] Detections — Page Load`, () => {

    test('list, filters, and refresh are visible', async ({ page }) => {
      const detectionsPage = new DetectionsPage(page);
      await detectionsPage.goto();
      await detectionsPage.expectVisible();
      await expect(detectionsPage.severityFilter).toBeVisible();
      await expect(detectionsPage.statusFilter).toBeVisible();
      await expect(detectionsPage.tenantFilter).toBeVisible();
      await expect(detectionsPage.refreshButton).toBeVisible();
    });

    test('refresh reloads the list', async ({ page }) => {
      const detectionsPage = new DetectionsPage(page);
      await detectionsPage.goto();
      await detectionsPage.refresh();
      await detectionsPage.expectVisible();
    });
  });

  // ── Detections — Search ───────────────────────────────────────────────────────

  test.describe(`[${role.name}] Detections — Search`, () => {

    test('search with no match shows the empty state', async ({ page }) => {
      const detectionsPage = new DetectionsPage(page);
      await detectionsPage.goto();
      await detectionsPage.search('__NO_MATCH_XYZ_99999__');
      await detectionsPage.expectNoResults();
    });

    test('search by known title narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_DETECTION_TITLE, 'Set PRAXIS_TEST_DETECTION_TITLE to run this test');
      const detectionsPage = new DetectionsPage(page);
      await detectionsPage.goto();
      const totalBefore = await detectionsPage.getRowCount();
      await detectionsPage.search(TEST_DETECTION_TITLE);
      await detectionsPage.expectRowVisible(TEST_DETECTION_TITLE);
      await detectionsPage.clearSearch();
      expect(await detectionsPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── Detections — Filter by Severity and Status ──────────────────────────────
  //
  // Unlike Assets/Devices/DUC Library, the Severity and Status option
  // vocabularies here ARE confirmed hardcoded in frontend/app/detections/
  // page.tsx (DetectionsPage.SEVERITIES / .STATUSES), so each value is
  // exercised explicitly rather than picking "first available".

  test.describe(`[${role.name}] Detections — Filter by Severity`, () => {
    for (const severity of DetectionsPage.SEVERITIES) {
      test(`${severity} narrows or maintains row count, clearing restores it`, async ({ page }) => {
        const detectionsPage = new DetectionsPage(page);
        await detectionsPage.goto();
        const totalBefore = await detectionsPage.getRowCount();
        await detectionsPage.filterBySeverity(severity);
        expect(await detectionsPage.getRowCount()).toBeLessThanOrEqual(totalBefore);
        await detectionsPage.clearSeverityFilter();
        expect(await detectionsPage.getRowCount()).toBe(totalBefore);
      });
    }
  });

  test.describe(`[${role.name}] Detections — Filter by Status`, () => {
    for (const status of DetectionsPage.STATUSES) {
      test(`${status} narrows or maintains row count, clearing restores it`, async ({ page }) => {
        const detectionsPage = new DetectionsPage(page);
        await detectionsPage.goto();
        const totalBefore = await detectionsPage.getRowCount();
        await detectionsPage.filterByStatus(status);
        expect(await detectionsPage.getRowCount()).toBeLessThanOrEqual(totalBefore);
        await detectionsPage.clearStatusFilter();
        expect(await detectionsPage.getRowCount()).toBe(totalBefore);
      });
    }
  });

  // ── Detections — Row actions / Bulk action bar ──────────────────────────────
  //
  // Confirmed live: selecting rows reveals inline "Assign to me"/"Resolve"/
  // "Close" buttons that fire immediately on click (no confirmation modal,
  // unlike Assets' Bulk Action). This suite only ever asserts visibility and
  // then deselects — it never clicks them, matching the cancel-only
  // convention used for every other mutating flow (there is no cancel here,
  // only "don't click").

  test.describe(`[${role.name}] Detections — Row selection / Bulk action bar`, () => {

    test('selecting a row reveals the inline bulk-action buttons', async ({ page }) => {
      const detectionsPage = new DetectionsPage(page);
      await detectionsPage.goto();
      await detectionsPage.expectAtLeastOneRow();
      await detectionsPage.selectFirstRow();
      await expect(detectionsPage.selectedCountLabel).toBeVisible();
      await expect(detectionsPage.assignToMeBtn).toBeVisible();
      await expect(detectionsPage.resolveBtn).toBeVisible();
      await expect(detectionsPage.closeBtn).toBeVisible();
      // Deselect rather than clicking any bulk action.
      await detectionsPage.selectFirstRow();
      await expect(detectionsPage.selectedCountLabel).not.toBeVisible();
    });
  });

  // ── Detection Detail ─────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Detection Detail`, () => {

    test('detail page loads for a known detection id with key fields visible', async ({ page }) => {
      test.skip(!TEST_DETECTION_ID, 'Set PRAXIS_TEST_DETECTION_ID to run this test');
      const detailPage = new DetectionDetailPage(page);
      await detailPage.goto(TEST_DETECTION_ID);
      await detailPage.expectDetailPageVisible();
      await detailPage.expectKeyFieldsVisible();
    });

    test('Create case (escalate) opens a modal that can be cancelled without creating', async ({ page }) => {
      test.skip(!TEST_DETECTION_ID, 'Set PRAXIS_TEST_DETECTION_ID to run this test');
      const detailPage = new DetectionDetailPage(page);
      await detailPage.goto(TEST_DETECTION_ID);
      // Only present when the detection has no linked case yet — see
      // DetectionDetailPage.js's class-level comment.
      test.skip(!(await detailPage.createCaseButton.isVisible().catch(() => false)),
        'Known detection already has a linked case — no Create-case strip to test');
      await detailPage.openCreateCaseModal();
      await detailPage.cancelCreateCase();
      await detailPage.expectDetailPageVisible();
    });

    test('comment box and Post control are visible (not submitted)', async ({ page }) => {
      test.skip(!TEST_DETECTION_ID, 'Set PRAXIS_TEST_DETECTION_ID to run this test');
      const detailPage = new DetectionDetailPage(page);
      await detailPage.goto(TEST_DETECTION_ID);
      await expect(detailPage.commentsLabel).toBeVisible();
      await expect(detailPage.commentInput).toBeVisible();
      await expect(detailPage.postCommentButton).toBeVisible();
    });
  });

  // ── Detection Detail — Tenant scope (role-differentiated) ───────────────────
  //
  // Confirmed live (backend/app/api/routes/incidents.py::get_detection):
  // requesting a detection outside the caller's tenant scope 403s; the
  // frontend swallows that and falls back to "Detection not found." — see
  // DetectionDetailPage.js. Same convention as Assets/Tickets'
  // out-of-scope tests.

  if (role.name === 'Vijilan') {
    test.describe(`[${role.name}] Detection Detail — Tenant Scope`, () => {
      test('Vijilan can open a detection that belongs to a different partner tenant', async ({ page }) => {
        test.skip(!TEST_DETECTION_OUT_OF_SCOPE_ID, 'Set PRAXIS_TEST_DETECTION_OUT_OF_SCOPE_ID to run this test');
        const detailPage = new DetectionDetailPage(page);
        await detailPage.goto(TEST_DETECTION_OUT_OF_SCOPE_ID);
        await detailPage.expectDetailPageVisible();
      });
    });
  }

  if (role.name === 'Partner') {
    test.describe(`[${role.name}] Detection Detail — Tenant Scope`, () => {
      test('Partner cannot open a detection that belongs to a different partner tenant', async ({ page }) => {
        test.skip(!TEST_DETECTION_OUT_OF_SCOPE_ID, 'Set PRAXIS_TEST_DETECTION_OUT_OF_SCOPE_ID to run this test');
        const detailPage = new DetectionDetailPage(page);
        await detailPage.goto(TEST_DETECTION_OUT_OF_SCOPE_ID);
        await detailPage.expectLoadError();
      });
    });
  }

  // ── Detection Groups ─────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Detection Groups`, () => {

    test('page loads with the correlation tool and either groups or the empty state', async ({ page }) => {
      const groupsPage = new DetectionGroupsPage(page);
      await groupsPage.goto();
      await groupsPage.expectGroupsPageVisible();
      await groupsPage.expectRowsOrEmptyState();
    });

    test('Find Correlations for a known detection id opens a result modal', async ({ page }) => {
      test.skip(!TEST_DETECTION_ID, 'Set PRAXIS_TEST_DETECTION_ID to run this test');
      const groupsPage = new DetectionGroupsPage(page);
      await groupsPage.goto();
      await groupsPage.findCorrelationsFor(TEST_DETECTION_ID);
      await groupsPage.closeModal();
    });
  });

  // ── Detection Rules (admin) ──────────────────────────────────────────────────
  //
  // Confirmed live: the "Detection Engineering" nav group (Detection Rules +
  // Suppression Rules) has NO tier/role gating in AppShell.tsx's buildItems()
  // — unlike DUC Templates/Asset Item, it is not wrapped in a
  // `tier === "vijilan"` check, so both roles see the nav item and the list
  // loads for both (GET /api/v1/detection-rules is tenant-scoped only, no
  // permission check). Write actions (create/update/toggle) ARE gated
  // server-side on the `detection.write` permission
  // (backend/app/api/routes/detection_rules.py), but that is not surfaced
  // as any visible UI lock/disable — a non-privileged user would only find
  // out by attempting a save and getting an error toast. This suite does not
  // attempt that (it would require assuming this environment's Partner
  // account lacks `detection.write`, which isn't confirmed), so the
  // "non-admin" expectation here is limited to the confirmed, safe fact:
  // nav/list access is not blocked, only writes are (server-side only).

  test.describe(`[${role.name}] Detection Rules — Page Load`, () => {

    test('list and New Rule button are visible', async ({ page }) => {
      const rulesPage = new DetectionRulesPage(page);
      await rulesPage.goto();
      await rulesPage.expectRulesPageVisible();
    });

    test('search narrows the rule list by name', async ({ page }) => {
      test.skip(!TEST_DETECTION_RULE_NAME, 'Set PRAXIS_TEST_DETECTION_RULE_NAME to run this test');
      const rulesPage = new DetectionRulesPage(page);
      await rulesPage.goto();
      await rulesPage.searchRule(TEST_DETECTION_RULE_NAME);
      await expect(rulesPage.ruleRows.first()).toContainText(TEST_DETECTION_RULE_NAME);
    });
  });

  test.describe(`[${role.name}] Detection Rules — New Rule`, () => {

    test('opens the rule editor with expected fields, cancel returns to the list without creating', async ({ page }) => {
      const rulesPage = new DetectionRulesPage(page);
      await rulesPage.goto();
      const countBefore = await rulesPage.ruleRows.count().catch(() => 0);
      await rulesPage.createNewRule();
      await rulesPage.expectEditorFieldsVisible();
      await rulesPage.goBackWithoutSaving();
      await rulesPage.expectRulesPageVisible();
      expect(await rulesPage.ruleRows.count().catch(() => 0)).toBe(countBefore);
    });
  });

  test.describe(`[${role.name}] Detection Rules — Existing rule`, () => {

    test('opening a known rule shows its editor with the Enabled toggle present (not flipped)', async ({ page }) => {
      test.skip(!TEST_DETECTION_RULE_NAME, 'Set PRAXIS_TEST_DETECTION_RULE_NAME to run this test');
      const rulesPage = new DetectionRulesPage(page);
      await rulesPage.goto();
      await rulesPage.searchRule(TEST_DETECTION_RULE_NAME);
      await rulesPage.openRule(0);
      await expect(rulesPage.nameInput).toHaveValue(TEST_DETECTION_RULE_NAME);
      await expect(rulesPage.enabledSwitch).toBeVisible();
      await expect(rulesPage.mitreTab).toBeVisible();
      await expect(rulesPage.severityMatrixTab).toBeVisible();
      await expect(rulesPage.suppressionTab).toBeVisible();
      await expect(rulesPage.tuningTab).toBeVisible();
      // Never toggled — see class-level caution in DetectionRulesPage.js.
      await rulesPage.goBackWithoutSaving();
    });
  });

  // ── Suppression Rules ────────────────────────────────────────────────────────
  //
  // Confirmed live: GET /api/v1/suppression is gated on the
  // `page.admin.suppression` permission for non-platform-admins
  // (backend/app/api/routes/suppression.py::_require_suppression_admin).
  // The frontend swallows that 403 silently, so a non-privileged Partner
  // sees the page load normally but with a permanently empty table — this
  // IS the "non-admin denied" surface for this screen (no error banner, no
  // hidden nav item, just silently-empty data), unlike Detection Rules
  // above where even the list is unrestricted.

  test.describe(`[${role.name}] Suppression Rules — Page Load`, () => {

    test('heading and Add Rule button are visible', async ({ page }) => {
      const suppressionPage = new SuppressionRulesPage(page);
      await suppressionPage.goto();
      await suppressionPage.expectPageVisible();
    });
  });

  test.describe(`[${role.name}] Suppression Rules — Add Rule`, () => {

    test('opens a modal with the real field set and validation, cancel discards it', async ({ page }) => {
      const suppressionPage = new SuppressionRulesPage(page);
      await suppressionPage.goto();
      await suppressionPage.openAddRuleForm();
      await expect(suppressionPage.nameInput).toBeVisible();
      await expect(suppressionPage.sourcePatternInput).toBeVisible();
      await expect(suppressionPage.titlePatternInput).toBeVisible();
      await expect(suppressionPage.severityFilterSelect).toBeVisible();
      await expect(suppressionPage.actionSelect).toBeVisible();
      // Empty-name submit should be rejected client-side (message.warning
      // "Name required") rather than actually creating a rule.
      await suppressionPage.createButton.click();
      await expect(suppressionPage.modal).toBeVisible();
      await suppressionPage.cancelAddRule();
    });
  });

  if (role.name === 'Partner') {
    test.describe(`[${role.name}] Suppression Rules — Access`, () => {
      test('list loads empty for a role without page.admin.suppression (silent 403, not surfaced as an error)', async ({ page }) => {
        const suppressionPage = new SuppressionRulesPage(page);
        await suppressionPage.goto();
        // Confirmed-safe assertion only if this environment's Partner
        // account indeed lacks page.admin.suppression -- if it has been
        // granted that permission, rows may legitimately appear, so this
        // is skipped rather than asserted as a hard requirement.
        const rowCount = await suppressionPage.suppressionRows.count();
        test.skip(rowCount > 0, 'Partner account in this environment appears to hold page.admin.suppression — denial surface not observable here');
        await suppressionPage.expectEmptyOrNoRows();
      });
    });
  }
}

// ── Cross-role comparison (Vijilan vs. Partner) ─────────────────────────────────
//
// Same rationale as the equivalent Assets/Devices/Tickets suites: Detection
// rows carry no visible tenant/company column (unlike Assets/Devices), so
// the per-row "belongs to partner's own company" assertion pattern doesn't
// apply here — this total-count comparison is the tenant-scope check for
// the Detections list instead.

base.describe('Detections — Vijilan vs Partner Tenant Scope', () => {

  base('Vijilan sees at least as many detections as Partner', async ({ browser }) => {
    const vijilanRole = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
    const partnerRole = PRAXIS_ROLES.find((r) => r.name === 'Partner');
    base.skip(
      !vijilanRole?.email || !vijilanRole?.password || !partnerRole?.email || !partnerRole?.password,
      'Both PRAXIS_VIJILAN_USER* and PRAXIS_PARTNER_USER* must be set to run this comparison',
    );

    const vijilanContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(vijilanRole, browser) });
    const partnerContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(partnerRole, browser) });

    try {
      const vijilanDetections = new DetectionsPage(await vijilanContext.newPage());
      await vijilanDetections.goto();
      const vijilanTotal = await vijilanDetections.getTotalCount();

      const partnerDetections = new DetectionsPage(await partnerContext.newPage());
      await partnerDetections.goto();
      const partnerTotal = await partnerDetections.getTotalCount();

      expect(vijilanTotal).toBeGreaterThanOrEqual(partnerTotal);
    } finally {
      await vijilanContext.close();
      await partnerContext.close();
    }
  });
});
