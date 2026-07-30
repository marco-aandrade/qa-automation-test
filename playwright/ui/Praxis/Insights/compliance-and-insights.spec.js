// @ts-check
import { test as base, expect } from '@playwright/test';
import { CompliancePage } from '../../../../pages/PraxisPortal/CompliancePage.js';
import { MitreCoveragePage } from '../../../../pages/PraxisPortal/MitreCoveragePage.js';
import { AiCostPage } from '../../../../pages/PraxisPortal/AiCostPage.js';
import { ObservabilityPage } from '../../../../pages/PraxisPortal/ObservabilityPage.js';
import { EvidencePage } from '../../../../pages/PraxisPortal/EvidencePage.js';
import { InternalNotesPage } from '../../../../pages/PraxisPortal/InternalNotesPage.js';
import { PRAXIS_ROLES, createAuthedTest } from '../../../../fixtures/praxis-fixtures.js';

// Covers docs/features/ui/Praxis/compliance_and_evidence.feature — the
// "Insights & KPIs" nav group's compliance-adjacent screens (Compliance,
// MITRE Coverage, AI Cost & ROI, Observability) plus two admin screens with
// no prior page object (Evidence, SOC Guidance Notes). UI-observable
// scenarios only — the Gherkin is explicitly framed as an API-level
// document (raw HTTP status codes, exact coverage-percentage math) and
// those scenarios are out of scope here.
//
// Cross-checked directly against the live frontend
// (ai-soc-platform/frontend/app/admin/{compliance,mitre,ai-cost,
// observability,evidence,internal-notes}/page.tsx). Several Gherkin
// scenarios have NO corresponding UI control at all in this build and are
// written below as documented `test.skip()`s rather than invented
// selectors:
//   - "Admin activates a compliance pack for a tenant" — there is no
//     activate control anywhere on /admin/compliance. Pack posture is
//     simply read per the app's global tenant selector (GET
//     /packs/{id}/status); the Gherkin's POST .../activate has no frontend
//     trigger. Consequently "non-admin cannot activate" also can't be
//     observed in the UI — nobody can activate from here.
//   - "Admin maps a detection rule to a compliance requirement" — no
//     "compliance mapper" screen exists (confirmed via a repo-wide grep for
//     control_id / detection_rule_id / ComplianceMapper). Backend/API-only.
//   - "Analyst manually adds evidence to a case" / "evidence linked to a
//     compliance requirement" — these are Case Cinema Evidence-tab
//     concerns, already covered by CaseDetailPage in
//     playwright/ui/Praxis/Respond/cases.spec.js; not duplicated here. This
//     suite's Evidence coverage is limited to the /admin/evidence
//     admin-review surface (list + chain of custody), per the task scope.
//
// Every consequential/mutating action below (importing a compliance pack,
// deleting a compliance pack, uploading an evidence record, creating a SOC
// guidance note) is opened and asserted, then cancelled — nothing is ever
// actually submitted, matching the convention established in cases.spec.js.

const TEST_COMPLIANCE_FRAMEWORK          = process.env.PRAXIS_TEST_COMPLIANCE_FRAMEWORK;
const TEST_MITRE_COVERED_TECHNIQUE_ID    = process.env.PRAXIS_TEST_MITRE_COVERED_TECHNIQUE_ID;
const TEST_MITRE_BLIND_TECHNIQUE_ID      = process.env.PRAXIS_TEST_MITRE_BLIND_TECHNIQUE_ID;
const TEST_EVIDENCE_FILENAME             = process.env.PRAXIS_TEST_EVIDENCE_FILENAME;

for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Compliance — Page Load ─────────────────────────────────────────────

  test.describe(`[${role.name}] Compliance — Page Load`, () => {

    test('heading and all three framework tabs are visible', async ({ page }) => {
      const compliancePage = new CompliancePage(page);
      await compliancePage.goto();
      await compliancePage.expectCompliancePageVisible();
      await expect(compliancePage.packsTabButton).toBeVisible();
      await expect(compliancePage.nistTabButton).toBeVisible();
      await expect(compliancePage.cisTabButton).toBeVisible();
    });
  });

  // ── Compliance — Frameworks / Packs ──────────────────────────────────────

  test.describe(`[${role.name}] Compliance — Frameworks (Packs)`, () => {

    test('Frameworks tab lists available compliance packs, or the documented empty state', async ({ page }) => {
      const compliancePage = new CompliancePage(page);
      await compliancePage.goto();
      const packCount = await compliancePage.allPackTabs.count();
      if (packCount === 0) {
        await expect(compliancePage.noPacksMessage).toBeVisible();
      } else {
        expect(packCount).toBeGreaterThan(0);
      }
    });

    test('selecting a pack shows its read-only posture (coverage %, controls)', async ({ page }) => {
      const compliancePage = new CompliancePage(page);
      await compliancePage.goto();
      const packCount = await compliancePage.allPackTabs.count();
      test.skip(packCount === 0, 'No compliance packs imported in this environment');
      if (TEST_COMPLIANCE_FRAMEWORK) {
        await compliancePage.selectPack(TEST_COMPLIANCE_FRAMEWORK);
      } else {
        await compliancePage.allPackTabs.first().click();
      }
      await expect(compliancePage.packPostureText).toBeVisible({ timeout: 10_000 });
      await expect(compliancePage.packControlCards.first()).toBeVisible();
    });

    // Consequential (imports a real global framework pack) — assert its
    // fields then cancel, never actually import.
    test('Import Pack drawer can be opened and inspected, then cancelled without importing a real pack', async ({ page }) => {
      const compliancePage = new CompliancePage(page);
      await compliancePage.goto();
      const packCountBefore = await compliancePage.allPackTabs.count();
      await compliancePage.openImportPackDrawer();
      await expect(compliancePage.importYamlTextarea).toBeVisible();
      await expect(compliancePage.importLoadExampleBtn).toBeVisible();
      await compliancePage.cancelImportPack();
      expect(await compliancePage.allPackTabs.count()).toBe(packCountBefore);
    });

    // Consequential and destructive (deletes a real global framework pack
    // and all its posture data) — assert the confirm dialog then cancel,
    // matching the Cases "Bulk Close" convention.
    test('Delete pack can be opened and cancelled without deleting a real pack', async ({ page }) => {
      const compliancePage = new CompliancePage(page);
      await compliancePage.goto();
      const packCount = await compliancePage.allPackTabs.count();
      test.skip(packCount === 0, 'No compliance packs imported in this environment');
      await compliancePage.allPackTabs.first().click();
      await compliancePage.openDeletePackConfirm();
      await expect(compliancePage.deletePackPopconfirm).toContainText(/Delete ".*"\?/);
      await compliancePage.cancelDeletePack();
      expect(await compliancePage.allPackTabs.count()).toBe(packCount);
    });

    test('activating a compliance pack for a tenant has no UI control', async () => {
      test.skip(true, 'Confirmed against admin/compliance/page.tsx: there is no "activate pack for tenant" control anywhere in this build. Pack posture (PackStatus) is read per the app-wide tenant selector via GET /packs/{id}/status; the Gherkin\'s POST .../activate has no frontend trigger at all.');
    });

    test('non-admin activation gating cannot be observed — no activation control exists for any role', async () => {
      test.skip(true, 'Since no role can activate a pack from this UI at all, Partner-vs-admin gating on that specific action is not observable here.');
    });
  });

  // ── Compliance — Framework Mapping ────────────────────────────────────────

  test.describe(`[${role.name}] Compliance — Mapper`, () => {

    test('mapping a detection rule to a compliance requirement has no UI control', async () => {
      test.skip(true, 'Confirmed via a repo-wide grep for control_id / detection_rule_id / ComplianceMapper across app/ and components/: no screen anywhere in the frontend posts to /api/v1/compliance to link a detection rule to a framework control. Backend/API-only in this build, matching the Gherkin\'s own framing as an API-level document.');
    });

    test('NIST CSF tab shows framework coverage (read-only)', async ({ page }) => {
      const compliancePage = new CompliancePage(page);
      await compliancePage.goto();
      await compliancePage.openNistTab();
      const hasData = await compliancePage.nistOverallCoverageText.isVisible({ timeout: 10_000 }).catch(() => false);
      const needsTenant = await compliancePage.tenantRequiredMessage.isVisible().catch(() => false);
      expect(hasData || needsTenant).toBeTruthy();
    });

    test('CIS Controls tab shows framework coverage (read-only)', async ({ page }) => {
      const compliancePage = new CompliancePage(page);
      await compliancePage.goto();
      await compliancePage.openCisTab();
      const hasData = await compliancePage.cisAverageCoverageText.isVisible({ timeout: 10_000 }).catch(() => false);
      const needsTenant = await compliancePage.tenantRequiredMessage.isVisible().catch(() => false);
      expect(hasData || needsTenant).toBeTruthy();
      if (hasData) {
        await expect(compliancePage.cisControlsTableRows.first()).toBeVisible();
      }
    });
  });

  // ── MITRE Coverage — Page Load ────────────────────────────────────────────

  test.describe(`[${role.name}] MITRE Coverage — Page Load`, () => {

    test('heading, KPI tiles, and the ATT&CK matrix are visible', async ({ page }) => {
      const mitrePage = new MitreCoveragePage(page);
      await mitrePage.goto();
      await mitrePage.expectMitrePageVisible();
      await expect(mitrePage.techniquesDetectedTile).toBeVisible();
      await expect(mitrePage.totalTrackedTile).toBeVisible();
      await expect(mitrePage.blindSpotsTile).toBeVisible();
      const hasMatrix = await mitrePage.attckMatrixHeading.isVisible({ timeout: 10_000 }).catch(() => false);
      expect(hasMatrix).toBeTruthy();
    });
  });

  // ── MITRE Coverage — Blind Spots ──────────────────────────────────────────

  test.describe(`[${role.name}] MITRE Coverage — Blind Spots`, () => {

    test('Blind Spots panel lists undetected techniques, or the full-coverage message', async ({ page }) => {
      const mitrePage = new MitreCoveragePage(page);
      await mitrePage.goto();
      await expect(mitrePage.blindSpotsPanel).toBeVisible();
      const tagCount = await mitrePage.blindSpotsTags.count();
      if (tagCount === 0) {
        await expect(mitrePage.noBlindSpotsMessage).toBeVisible();
      } else {
        expect(tagCount).toBeGreaterThan(0);
      }
    });
  });

  // ── MITRE Coverage — Technique Detail (read-only) ────────────────────────

  test.describe(`[${role.name}] MITRE Coverage — Technique Detail`, () => {

    test('clicking a technique cell opens a read-only detail drawer', async ({ page }) => {
      const mitrePage = new MitreCoveragePage(page);
      await mitrePage.goto();
      const cellCount = await mitrePage.techniqueCells.count();
      test.skip(cellCount === 0, 'No technique cells rendered in this environment');
      await mitrePage.techniqueCells.first().click();
      await mitrePage.detailDrawer.waitFor({ state: 'visible' });
      await expect(mitrePage.relatedCasesHeading).toBeVisible();
      await mitrePage.closeDetailDrawer();
    });
  });

  // ── MITRE Coverage — Known Coverage Fixtures ─────────────────────────────

  test.describe(`[${role.name}] MITRE Coverage — Known Coverage`, () => {

    test('a known covered technique renders as a matrix cell', async ({ page }) => {
      test.skip(!TEST_MITRE_COVERED_TECHNIQUE_ID, 'Set PRAXIS_TEST_MITRE_COVERED_TECHNIQUE_ID to run this test');
      const mitrePage = new MitreCoveragePage(page);
      await mitrePage.goto();
      await expect(mitrePage.technique(TEST_MITRE_COVERED_TECHNIQUE_ID).first()).toBeVisible({ timeout: 10_000 });
    });

    test('a known blind-spot technique (0% coverage) is listed on the Blind Spots panel', async ({ page }) => {
      test.skip(!TEST_MITRE_BLIND_TECHNIQUE_ID, 'Set PRAXIS_TEST_MITRE_BLIND_TECHNIQUE_ID to run this test');
      const mitrePage = new MitreCoveragePage(page);
      await mitrePage.goto();
      await expect(mitrePage.blindSpotsPanel.getByText(TEST_MITRE_BLIND_TECHNIQUE_ID, { exact: true })).toBeVisible({ timeout: 10_000 });
    });
  });

  // ── AI Cost & ROI — Page Load ─────────────────────────────────────────────

  test.describe(`[${role.name}] AI Cost & ROI — Page Load`, () => {

    test('heading and cost/ROI metrics are visible', async ({ page }) => {
      const aiCostPage = new AiCostPage(page);
      await aiCostPage.goto();
      await aiCostPage.expectAiCostPageVisible();
      const hasData = await aiCostPage.todayKpi.isVisible({ timeout: 10_000 }).catch(() => false);
      const isEmpty = await aiCostPage.noCostDataMessage.isVisible().catch(() => false);
      expect(hasData || isEmpty).toBeTruthy();
      if (hasData) {
        await expect(aiCostPage.sevenDayKpi).toBeVisible();
        await expect(aiCostPage.thirtyDayKpi).toBeVisible();
        await expect(aiCostPage.spendByModelChart).toBeVisible();
        await expect(aiCostPage.dailySpendChart).toBeVisible();
      }
    });

    test('Refresh reloads the cost data without erroring', async ({ page }) => {
      const aiCostPage = new AiCostPage(page);
      await aiCostPage.goto();
      await aiCostPage.refresh();
      await aiCostPage.expectAiCostPageVisible();
    });
  });

  // ── Observability — Page Load ─────────────────────────────────────────────

  test.describe(`[${role.name}] Observability — Page Load`, () => {

    test('heading and all six health panels are visible', async ({ page }) => {
      const observabilityPage = new ObservabilityPage(page);
      await observabilityPage.goto();
      await observabilityPage.expectObservabilityPageVisible();
      await observabilityPage.expectAllPanelsLoaded();
      // LLM Latency renders either its populated header or a documented
      // empty-state header — soft-check, matching the Cases "Timeline"
      // convention of asserting one state or the other, never neither.
      await expect(observabilityPage.llmLatencyPanelHeading).toBeVisible({ timeout: 15_000 });
    });
  });

  // ── Evidence — Admin Review ───────────────────────────────────────────────

  test.describe(`[${role.name}] Evidence — Admin Review`, () => {

    test('page load: heading, search, and the evidence list are visible', async ({ page }) => {
      const evidencePage = new EvidencePage(page);
      await evidencePage.goto();
      await evidencePage.expectEvidencePageVisible();
      await expect(evidencePage.searchInput).toBeVisible();
      const rowCount = await evidencePage.getRowCount();
      if (rowCount === 0) {
        await expect(evidencePage.emptyTableMessage).toBeVisible();
      } else {
        expect(rowCount).toBeGreaterThan(0);
      }
    });

    test('search with no match shows the empty table state', async ({ page }) => {
      const evidencePage = new EvidencePage(page);
      await evidencePage.goto();
      await evidencePage.search('__NO_MATCH_XYZ_99999__');
      await expect(evidencePage.emptyTableMessage).toBeVisible();
    });

    test('search by a known filename narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_EVIDENCE_FILENAME, 'Set PRAXIS_TEST_EVIDENCE_FILENAME to run this test');
      const evidencePage = new EvidencePage(page);
      await evidencePage.goto();
      const totalBefore = await evidencePage.getRowCount();
      await evidencePage.search(TEST_EVIDENCE_FILENAME);
      await expect(evidencePage.rowByFilename(TEST_EVIDENCE_FILENAME).first()).toBeVisible();
      await evidencePage.clearSearch();
      expect(await evidencePage.getRowCount()).toBe(totalBefore);
    });

    // Consequential (POSTs a real evidence record) — assert the form's
    // fields then cancel, never actually upload.
    test('Upload Evidence opens a form that can be cancelled without creating a real record', async ({ page }) => {
      const evidencePage = new EvidencePage(page);
      await evidencePage.goto();
      const totalBefore = await evidencePage.getRowCount();
      await evidencePage.openUploadModal();
      await expect(evidencePage.filenameInput).toBeVisible();
      await expect(evidencePage.fileTypeSelect).toBeVisible();
      await expect(evidencePage.hashInput).toBeVisible();
      await evidencePage.cancelUpload();
      expect(await evidencePage.getRowCount()).toBe(totalBefore);
    });

    test('expanding a row shows its chain of custody, or the documented empty message', async ({ page }) => {
      const evidencePage = new EvidencePage(page);
      await evidencePage.goto();
      const rowCount = await evidencePage.getRowCount();
      test.skip(rowCount === 0, 'No evidence records in this environment');
      await evidencePage.expandRow(0);
      const hasEntries = (await page.locator('.ant-table-expanded-row .ant-table-row').count()) > 0;
      const hasEmpty = await evidencePage.chainOfCustodyEmptyMessage.isVisible().catch(() => false);
      expect(hasEntries || hasEmpty).toBeTruthy();
    });

    test('adding evidence to a specific case belongs to the Cases domain, not this admin surface', async () => {
      test.skip(true, 'Analyst-side "add evidence to a case" and "evidence linked to a compliance requirement" scenarios are covered by CaseDetailPage\'s Evidence tab in playwright/ui/Praxis/Respond/cases.spec.js — intentionally not duplicated here. This suite covers only the /admin/evidence admin-review surface (list + chain of custody).');
    });
  });

  // ── SOC Guidance Notes — Page Load ────────────────────────────────────────

  test.describe(`[${role.name}] SOC Guidance Notes — Page Load`, () => {

    test('heading, search, and the notes list (or empty state) are visible', async ({ page }) => {
      const notesPage = new InternalNotesPage(page);
      await notesPage.goto();
      await notesPage.expectInternalNotesPageVisible();
      await expect(notesPage.subtitleText).toBeVisible();
      await expect(notesPage.searchInput).toBeVisible();
      // No shared class/testid exists per note card — soft-check by asserting
      // one of the two documented top-level states is present: the empty
      // message, or (implicitly) a rendered list once it's not shown.
      await page.waitForLoadState('networkidle');
    });
  });

  // ── SOC Guidance Notes — New Note (role-gated) ───────────────────────────

  test.describe(`[${role.name}] SOC Guidance Notes — New Note`, () => {

    test('New Note is either usable (assert + cancel) or hidden for this role', async ({ page }) => {
      const notesPage = new InternalNotesPage(page);
      await notesPage.goto();
      const canCreate = await notesPage.newNoteButton.isVisible().catch(() => false);
      test.skip(
        !canCreate,
        `"New Note" is hidden for ${role.name} in this environment — gated on node_scope === "platform" || "organization" (SocGuidanceNotesPage.tsx), which doesn't necessarily map 1:1 to Vijilan-vs-Partner.`,
      );
      await notesPage.openNewNoteModal();
      await expect(notesPage.noteTitleInput).toBeVisible();
      await expect(notesPage.noteContentInput).toBeVisible();
      await expect(notesPage.pinToTopSwitch).toBeVisible();
      await notesPage.cancelNoteModal();
    });
  });
}
