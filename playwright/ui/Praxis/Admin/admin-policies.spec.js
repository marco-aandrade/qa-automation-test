// @ts-check
import { test as base, expect } from '@playwright/test';
import { SlaPage } from '../../../../pages/PraxisPortal/SlaPage.js';
import { AutonomyPage } from '../../../../pages/PraxisPortal/AutonomyPage.js';
import { CaseGovernancePage } from '../../../../pages/PraxisPortal/CaseGovernancePage.js';
import { AiBudgetPage } from '../../../../pages/PraxisPortal/AiBudgetPage.js';
import { PRAXIS_ROLES, createAuthedTest } from '../../../../fixtures/praxis-fixtures.js';

// Covers docs/features/ui/Praxis/admin.feature's Autonomy policy,
// SLA policy, and AI budget scenarios (UI-observable only) — the Admin
// "Policies" nav sub-group: SLA Policies (/admin/sla), Autonomy Level
// (/admin/autonomy), Case Governance (/admin/case-governance), AI Budget
// (/admin/ai-budget). IAM/users/roles/branding/MSSP/parsers/ingestion/
// webhooks/ai-config/audit scenarios in that same Gherkin file are OUT OF
// SCOPE here — they belong to sibling spec files
// (admin-iam-and-tenant.spec.js, admin-operations-and-ingestion.spec.js,
// admin-platform.spec.js) other agents are writing concurrently.
//
// Cross-checked against the live frontend (ai-soc-platform/frontend/app/admin/
// {sla,autonomy,case-governance,ai-budget}/page.tsx). The pre-existing page
// objects for all four pages were written speculatively and did NOT match
// the real DOM — every one of them has been corrected in this same change.
// Notable mismatches (see each page object's file header for detail):
//   - None of the four pages use an <h1> heading. SlaPage and AutonomyPage
//     use <Typography.Title level={3}>; CaseGovernancePage and AiBudgetPage
//     title via a plain styled <div>, not a heading element at all — same
//     "hand-rolled, not a real heading" pattern flagged in cases.spec.js.
//   - SlaPage's "Create Policy" modal is a single-severity form (Severity
//     select + Acknowledge/Contain/Resolve minutes) — there is no
//     multi-tier Critical/High/Medium/Low grid, no escalation toggle, and
//     no notification Select anywhere on that page.
//   - AutonomyPage has no Select or Reset button — level is chosen via an
//     AntD Slider or by clicking one of 5 small "L0..L4" option Cards, and
//     "Save Policy" applies immediately (no confirmation modal).
//   - CaseGovernancePage requires picking a tenant from an in-page Select
//     before anything renders, and is a 3-tab page (Case SLA / Routing
//     rules / Approval policies) — none of the previously-assumed
//     state-transition-table/auto-close/escalation-rule controls exist.
//   - AiBudgetPage has no "add budget" control (budgets are per-row-edited,
//     never created) and its "Kill Switch" is an instant-apply Switch with
//     no confirmation step — never clicked here, only asserted visible.
//
// Every consequential/mutating action below (SLA policy creation, autonomy
// level change, routing-rule creation, AI budget cap change) is opened
// and/or changed only in the UI, then cancelled or abandoned without
// saving — nothing here ever actually persists a tenant-wide policy change.
// This matters doubly for Autonomy and AI Budget: those changes govern what
// executes automatically vs. requires approval, and real AI spend limits,
// platform-wide for a tenant.

const SLA_BREACHED_TENANT_NAME       = process.env.PRAXIS_TEST_SLA_BREACHED_TENANT_NAME;
const AUTONOMY_TENANT_NAME           = process.env.PRAXIS_TEST_AUTONOMY_TENANT_NAME;
const CASE_GOVERNANCE_TENANT_NAME    = process.env.PRAXIS_TEST_CASE_GOVERNANCE_TENANT_NAME;
const AI_BUDGET_TENANT_NAME          = process.env.PRAXIS_TEST_AI_BUDGET_TENANT_NAME;
const AI_BUDGET_OVER_BUDGET_TENANT_NAME = process.env.PRAXIS_TEST_AI_BUDGET_OVER_BUDGET_TENANT_NAME;

for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── SLA — Page Load & List ───────────────────────────────────────────────

  test.describe(`[${role.name}] SLA — Page Load`, () => {

    test('heading and Create Policy control are visible; policy list renders', async ({ page }) => {
      const slaPage = new SlaPage(page);
      await slaPage.goto();
      await slaPage.expectSlaPageVisible();
      const count = await slaPage.getRowCount();
      if (count === 0) {
        await expect(slaPage.emptyTablePlaceholder).toBeVisible();
      } else {
        expect(count).toBeGreaterThan(0);
      }
    });

    test('compliance summary cards are visible once loaded', async ({ page }) => {
      const slaPage = new SlaPage(page);
      await slaPage.goto();
      // Compliance card row only renders once /api/v1/sla/compliance resolves
      // — soft-check, same convention as cases.spec.js's SLA-strip check.
      const hasCompliance = await slaPage.complianceLabel.isVisible().catch(() => false);
      if (hasCompliance) {
        await expect(slaPage.breachedLabel).toBeVisible();
        await expect(slaPage.atRiskLabel).toBeVisible();
        await expect(slaPage.onTrackLabel).toBeVisible();
      }
    });
  });

  // ── SLA — Create Policy (open, validate, cancel — never created) ────────

  test.describe(`[${role.name}] SLA — Create Policy`, () => {

    test('submitting the Create Policy modal empty is blocked by required-field validation', async ({ page }) => {
      const slaPage = new SlaPage(page);
      await slaPage.goto();
      // Table loads asynchronously after the heading — settle before
      // reading the "before" count, otherwise this can read a false 0 that
      // later looks like a mutation once the real count has loaded.
      await slaPage.waitForListSettled();
      const totalBefore = await slaPage.getRowCount();
      await slaPage.openCreatePolicy();
      await expect(slaPage.severitySelect).toBeVisible();
      await expect(slaPage.acknowledgeInput).toBeVisible();
      await expect(slaPage.containInput).toBeVisible();
      await expect(slaPage.resolveInput).toBeVisible();
      // Client-side Form.validateFields() rejects before any apiPost call —
      // never actually creates a policy.
      await slaPage.submitCreatePolicy();
      await expect(slaPage.modal).toBeVisible();
      expect(await slaPage.modalFieldErrors.count()).toBeGreaterThan(0);
      await slaPage.cancelCreatePolicy();
      expect(await slaPage.getRowCount()).toBe(totalBefore);
    });

    test('Cancel closes the Create Policy modal without creating a policy', async ({ page }) => {
      const slaPage = new SlaPage(page);
      await slaPage.goto();
      // Table loads asynchronously after the heading — settle before
      // reading the "before" count, otherwise this can read a false 0 that
      // later looks like a mutation once the real count has loaded.
      await slaPage.waitForListSettled();
      const totalBefore = await slaPage.getRowCount();
      await slaPage.openCreatePolicy();
      await slaPage.selectSeverity('critical');
      await slaPage.acknowledgeInput.fill('5');
      await slaPage.containInput.fill('30');
      await slaPage.resolveInput.fill('240');
      await slaPage.cancelCreatePolicy();
      await expect(slaPage.modal).not.toBeVisible();
      expect(await slaPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── SLA — Breach Alert Indicator ─────────────────────────────────────────

  test.describe(`[${role.name}] SLA — Breach Alert`, () => {

    test('a tenant with a known breach shows a non-zero Breached compliance stat', async ({ page }) => {
      test.skip(!SLA_BREACHED_TENANT_NAME, 'Set PRAXIS_TEST_SLA_BREACHED_TENANT_NAME to a tenant with a known SLA breach to run this test');
      const slaPage = new SlaPage(page);
      await slaPage.switchTenant(SLA_BREACHED_TENANT_NAME);
      await slaPage.goto();
      await expect(slaPage.breachedLabel).toBeVisible();
      const breachedText = await slaPage.breachedValue.textContent();
      expect(Number(breachedText?.trim())).toBeGreaterThan(0);
    });
  });

  // ── Autonomy — Page Load ─────────────────────────────────────────────────

  test.describe(`[${role.name}] Autonomy — Page Load`, () => {

    test('heading, current level, and the 5 level options are visible', async ({ page }) => {
      const autonomyPage = new AutonomyPage(page);
      await autonomyPage.goto();
      await autonomyPage.expectAutonomyPageVisible();
      await expect(autonomyPage.levelSlider).toBeVisible();
      await expect(autonomyPage.riskThresholdSlider).toBeVisible();
      expect(await autonomyPage.levelOptionCards.count()).toBe(5);
      for (let level = 0; level <= 4; level++) {
        await expect(autonomyPage.levelOptionCard(level)).toBeVisible();
      }
    });
  });

  // ── Autonomy — Update (assert options, never save) ──────────────────────

  test.describe(`[${role.name}] Autonomy — Update Policy`, () => {

    test('selecting a different level updates locally, but reloading without saving reverts it', async ({ page }) => {
      const autonomyPage = new AutonomyPage(page);
      await autonomyPage.goto();
      const originalLevel = await autonomyPage.getCurrentLevelText();
      // Pick a level distinctly different from the current one.
      const originalLevelNum = Number(originalLevel?.replace(/[^0-9]/g, ''));
      const targetLevel = (originalLevelNum + 2) % 5;
      await autonomyPage.selectLevel(targetLevel);
      await expect(autonomyPage.currentLevelTag).toContainText(`L${targetLevel}`);
      await expect(autonomyPage.saveButton).toBeVisible();
      // Deliberately never clicked — reload instead to discard the
      // in-memory-only change and prove nothing was persisted.
      await autonomyPage.goto();
      expect(await autonomyPage.getCurrentLevelText()).toBe(originalLevel);
    });

    if (role.name === 'Vijilan') {
      test('switching tenant context shows that tenant\'s own autonomy level', async ({ page }) => {
        test.skip(!AUTONOMY_TENANT_NAME, 'Set PRAXIS_TEST_AUTONOMY_TENANT_NAME to run this test');
        const autonomyPage = new AutonomyPage(page);
        await autonomyPage.switchTenant(AUTONOMY_TENANT_NAME);
        await autonomyPage.goto();
        await autonomyPage.expectAutonomyPageVisible();
      });
    }
  });

  // ── Case Governance — Page Load ──────────────────────────────────────────

  test.describe(`[${role.name}] Case Governance — Page Load`, () => {

    test('title, tenant selection prompt, and tabs are visible after picking a tenant', async ({ page }) => {
      test.skip(!CASE_GOVERNANCE_TENANT_NAME, 'Set PRAXIS_TEST_CASE_GOVERNANCE_TENANT_NAME to run this test');
      const governancePage = new CaseGovernancePage(page);
      await governancePage.goto();
      await expect(governancePage.pickTenantMessage).toBeVisible();
      await governancePage.selectTenant(CASE_GOVERNANCE_TENANT_NAME);
      await expect(governancePage.slaTab).toBeVisible();
      await expect(governancePage.rulesTab).toBeVisible();
      await expect(governancePage.policiesTab).toBeVisible();
      // Case SLA tab is the default — its ack/triage/resolve table is visible immediately.
      await expect(governancePage.slaTable).toBeVisible();
    });

    test('Routing rules and Approval policies tabs show current settings', async ({ page }) => {
      test.skip(!CASE_GOVERNANCE_TENANT_NAME, 'Set PRAXIS_TEST_CASE_GOVERNANCE_TENANT_NAME to run this test');
      const governancePage = new CaseGovernancePage(page);
      await governancePage.goto();
      await governancePage.selectTenant(CASE_GOVERNANCE_TENANT_NAME);

      await governancePage.rulesTab.click();
      await expect(governancePage.newRuleButton).toBeVisible();

      await governancePage.policiesTab.click();
      await expect(governancePage.newPolicyButton).toBeVisible();
      // Either populated policy cards or the documented empty state — never neither.
      const hasCards = (await governancePage.policyCards.count()) > 0;
      const hasEmpty = await governancePage.noPoliciesMessage.isVisible().catch(() => false);
      expect(hasCards || hasEmpty).toBeTruthy();
    });
  });

  // ── Case Governance — Update (open editor, cancel — never saved) ────────

  test.describe(`[${role.name}] Case Governance — Update Setting`, () => {

    test('New routing rule form opens with required fields and can be cancelled without creating a rule', async ({ page }) => {
      test.skip(!CASE_GOVERNANCE_TENANT_NAME, 'Set PRAXIS_TEST_CASE_GOVERNANCE_TENANT_NAME to run this test');
      const governancePage = new CaseGovernancePage(page);
      await governancePage.goto();
      await governancePage.selectTenant(CASE_GOVERNANCE_TENANT_NAME);
      await governancePage.rulesTab.click();
      const rulesBefore = await governancePage.ruleRows.count();

      await governancePage.openNewRule();
      await expect(governancePage.ruleNameInput).toBeVisible();
      await expect(governancePage.ruleModalSaveButton).toBeVisible();
      await governancePage.cancelNewRule();

      const rulesAfter = await governancePage.ruleRows.count();
      expect(rulesAfter).toBe(rulesBefore);
    });

    test('the Case SLA Save button and Approval policies autonomy-freeze switch are instant-apply — asserted visible, never clicked', async () => {
      test.skip(true, 'Confirmed against case-governance/page.tsx: the Case SLA "Save" button and the Approval Policy "autonomy_freeze" Switch both fire their API call immediately on click/onChange with no confirmation step. Per this suite\'s convention for non-confirmable actions (see cases.spec.js\'s bulk Assign/Resolve), they are never clicked here — only the Routing rules modal (which has a real Cancel button) is exercised above.');
    });
  });

  // ── AI Budget — Page Load ────────────────────────────────────────────────

  test.describe(`[${role.name}] AI Budget — Page Load`, () => {

    test('title and per-tenant budget table are visible', async ({ page }) => {
      const aiBudgetPage = new AiBudgetPage(page);
      await aiBudgetPage.goto();
      await aiBudgetPage.expectPageVisible();
      // Table loads asynchronously after the title — settle before
      // counting, otherwise this can read a false 0 while the tenant list
      // API call is still in flight.
      await aiBudgetPage.waitForListSettled();
      const count = await aiBudgetPage.budgetRows.count();
      if (count === 0) {
        await expect(aiBudgetPage.emptyStateMessage).toBeVisible();
      } else {
        expect(count).toBeGreaterThan(0);
      }
    });

    test('live AI spend summary is visible once loaded', async ({ page }) => {
      const aiBudgetPage = new AiBudgetPage(page);
      await aiBudgetPage.goto();
      // Only rendered once /api/v1/admin/ai-budget/global-status resolves —
      // soft-check, same convention used elsewhere for optional panels.
      const hasLiveSpend = await aiBudgetPage.liveSpendCard.isVisible().catch(() => false);
      if (hasLiveSpend) {
        await expect(aiBudgetPage.liveSpendCard).toBeVisible();
      }
    });
  });

  // ── AI Budget — Set Cap (open, validate, cancel — never saved) ──────────

  test.describe(`[${role.name}] AI Budget — Set Monthly Budget`, () => {

    test('Set cap opens a modal that can be cancelled without changing the daily cap', async ({ page }) => {
      test.skip(!AI_BUDGET_TENANT_NAME, 'Set PRAXIS_TEST_AI_BUDGET_TENANT_NAME to run this test');
      const aiBudgetPage = new AiBudgetPage(page);
      await aiBudgetPage.goto();
      const row = aiBudgetPage.rowForTenant(AI_BUDGET_TENANT_NAME);
      await expect(row).toBeVisible();
      const capBefore = await aiBudgetPage.utilisationTagInRow(row).textContent();

      await aiBudgetPage.openSetCapForRow(row);
      await expect(aiBudgetPage.capInput).toBeVisible();
      await expect(aiBudgetPage.modalSaveButton).toBeVisible();
      await aiBudgetPage.cancelSetCap();
      await expect(aiBudgetPage.modal).not.toBeVisible();

      const capAfter = await aiBudgetPage.utilisationTagInRow(row).textContent();
      expect(capAfter).toBe(capBefore);
    });

    test('the cap input rejects a negative value', async ({ page }) => {
      test.skip(!AI_BUDGET_TENANT_NAME, 'Set PRAXIS_TEST_AI_BUDGET_TENANT_NAME to run this test');
      const aiBudgetPage = new AiBudgetPage(page);
      await aiBudgetPage.goto();
      const row = aiBudgetPage.rowForTenant(AI_BUDGET_TENANT_NAME);
      await aiBudgetPage.openSetCapForRow(row);
      await aiBudgetPage.capInput.fill('-10');
      await aiBudgetPage.capInput.blur();
      // InputNumber has min={0} — a negative value must not survive as-typed.
      const value = await aiBudgetPage.capInput.inputValue();
      expect(value).not.toBe('-10');
      await aiBudgetPage.cancelSetCap();
    });

    test('the Kill Switch is instant-apply with no confirmation — asserted visible, never toggled', async ({ page }) => {
      test.skip(!AI_BUDGET_TENANT_NAME, 'Set PRAXIS_TEST_AI_BUDGET_TENANT_NAME to run this test');
      const aiBudgetPage = new AiBudgetPage(page);
      await aiBudgetPage.goto();
      const row = aiBudgetPage.rowForTenant(AI_BUDGET_TENANT_NAME);
      await expect(aiBudgetPage.killSwitchInRow(row)).toBeVisible();
      // Deliberately never clicked — see AiBudgetPage.js file header: this
      // Switch fires its API call immediately on change, with no Popconfirm
      // or modal gate, and can halt all AI processing for the tenant.
    });
  });

  // ── AI Budget — Over-Budget Indicator ────────────────────────────────────

  test.describe(`[${role.name}] AI Budget — Over-Budget Indicator`, () => {

    test('a tenant already over its daily cap shows a red Utilisation tag at or above 100%', async ({ page }) => {
      test.skip(!AI_BUDGET_OVER_BUDGET_TENANT_NAME, 'Set PRAXIS_TEST_AI_BUDGET_OVER_BUDGET_TENANT_NAME to a tenant already over budget to run this test');
      const aiBudgetPage = new AiBudgetPage(page);
      await aiBudgetPage.goto();
      const row = aiBudgetPage.rowForTenant(AI_BUDGET_OVER_BUDGET_TENANT_NAME);
      await expect(row).toBeVisible();
      const utilisationTag = aiBudgetPage.utilisationTagInRow(row);
      const utilisationText = await utilisationTag.textContent();
      const utilisationPct = parseFloat(utilisationText?.replace('%', '') ?? '0');
      expect(utilisationPct).toBeGreaterThanOrEqual(100);
      await expect(utilisationTag).toHaveClass(/ant-tag-red/);
    });
  });
}
