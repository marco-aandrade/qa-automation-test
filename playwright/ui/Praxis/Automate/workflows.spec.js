// @ts-check
import { test as base, expect } from '@playwright/test';
import { WorkflowsPage } from '../../../../pages/PraxisPortal/WorkflowsPage.js';
import { PRAXIS_ROLES, createAuthedTest } from '../../../../fixtures/praxis-fixtures.js';

// Covers docs/features/ui/Praxis/workflows.feature (the no-code automation
// builder under the "Automate" nav group) — UI-observable scenarios only.
// The Gherkin is written entirely as an API-level document (raw HTTP verbs
// against /api/v1/workflows/...); several of its scenarios have no
// corresponding control in the live frontend at all and are documented
// below as `test.skip()`s rather than invented selectors, same convention
// established by cases.spec.js and duc-templates.spec.js.
//
// Cross-checked against the live frontend (ai-soc-platform/frontend):
// app/workflows/page.tsx, app/workflows/[id]/page.tsx,
// app/workflows/runs/page.tsx, app/workflows/runs/[id]/page.tsx,
// components/workflow/*.tsx, components/flow/FlowCanvas.tsx,
// components/flow/nodes/securityRegistry.ts, app/admin/playbooks/page.tsx.
// The WorkflowsPage page object was written speculatively before this pass
// and matched almost nothing live (wrong heading role, wrong tab names,
// `.ant-table-row` against a hand-rolled div grid, guessed class names for
// the React Flow canvas/palette/node types, a "TestRunnerDrawer" and
// "Deploy/Publish" button that don't exist) — see the file header comment
// in WorkflowsPage.js for the full list of fixes.
//
// Scenarios with NO UI control in this build (documented, not invented):
//   - Duplicate a workflow definition — no "duplicate" button/endpoint call
//     anywhere in the frontend (confirmed via grep across app/workflows,
//     components/flow, components/workflow, app/admin/playbooks).
//   - Viewing how many times a template is in use (instance_count) — only
//     rendered on /admin/playbooks (data-testid="template-usage-{id}"),
//     which has no nav link anywhere in AppShell.tsx and sits outside the
//     "Automate" nav group this spec covers.
//   - Deleting a fixture (variable preset) — the editor only offers
//     save-fixture + a read-only picker dropdown; there is no
//     delete/remove control for a saved fixture anywhere in the source.
//
// There is no dedicated "Validate" action either — the closest analog is
// "Dry Run" (`/definitions/{id}/dry-run`), which the source explicitly
// documents as NOT creating a WorkflowRun row and returns the same
// {valid, validation_errors} shape the Gherkin's validate scenarios
// describe. It's used below to stand in for "validate a workflow
// definition", clearly commented at the point of use.
//
// Every consequential/mutating action with real side effects or cost
// (manually triggering a workflow run, resuming a paused run, generating a
// workflow via AI copilot) is only opened and asserted, then cancelled —
// never clicked through — per the task's explicit prohibition on real
// executions and LLM spend. Node graphs are only ever built via
// click-to-add (PalettePanel's onAddNode, confirmed live) — never
// drag-and-drop.

const TEST_WORKFLOW_NAME          = process.env.PRAXIS_TEST_WORKFLOW_NAME;
const TEST_WORKFLOW_TEMPLATE_NAME = process.env.PRAXIS_TEST_WORKFLOW_TEMPLATE_NAME;
const TEST_WORKFLOW_RUN_ID        = process.env.PRAXIS_TEST_WORKFLOW_RUN_ID;
const TEST_WORKFLOW_PAUSED_RUN_ID = process.env.PRAXIS_TEST_WORKFLOW_PAUSED_RUN_ID;
const VALIDATE_DISCONNECTED       = process.env.PRAXIS_TEST_WORKFLOW_VALIDATE_DISCONNECTED;

for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Page Load ────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Workflows — Page Load`, () => {

    test('Definitions tab, tabs, and toolbar are visible', async ({ page }) => {
      const workflowsPage = new WorkflowsPage(page);
      await workflowsPage.goto();
      await workflowsPage.expectWorkflowsPageVisible();
      await expect(workflowsPage.definitionsTab).toBeVisible();
      await expect(workflowsPage.historyTab).toBeVisible();
      await expect(workflowsPage.searchInput).toBeVisible();
      await expect(workflowsPage.fromTemplateButton).toBeVisible();
      await expect(workflowsPage.newWorkflowButton).toBeVisible();
      const count = await workflowsPage.getRowCount();
      if (count === 0) {
        await workflowsPage.expectNoResults();
      } else {
        expect(count).toBeGreaterThan(0);
      }
    });

    test('Execution History tab shows the run-history table', async ({ page }) => {
      const workflowsPage = new WorkflowsPage(page);
      await workflowsPage.goto();
      await workflowsPage.switchToHistory();
      await expect(workflowsPage.runsTable).toBeVisible();
      await expect(workflowsPage.runsStatusFilter).toBeVisible();
    });
  });

  // ── Search ───────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Workflows — Search`, () => {

    test('search with no match shows the empty state', async ({ page }) => {
      const workflowsPage = new WorkflowsPage(page);
      await workflowsPage.goto();
      await workflowsPage.search('__NO_MATCH_XYZ_99999__');
      await workflowsPage.expectNoResults();
    });

    test('search by known workflow narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_WORKFLOW_NAME, 'Set PRAXIS_TEST_WORKFLOW_NAME to run this test');
      const workflowsPage = new WorkflowsPage(page);
      await workflowsPage.goto();
      const totalBefore = await workflowsPage.getRowCount();
      await workflowsPage.search(TEST_WORKFLOW_NAME);
      await workflowsPage.expectRowVisible(TEST_WORKFLOW_NAME);
      await workflowsPage.clearSearch();
      expect(await workflowsPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── Templates ────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Workflows — Templates`, () => {

    test('"From Template" opens a modal listing templates (or the empty state), and can be closed without instantiating', async ({ page }) => {
      const workflowsPage = new WorkflowsPage(page);
      await workflowsPage.goto();
      const totalBefore = await workflowsPage.getRowCount();
      await workflowsPage.openTemplateModal();
      const hasCards = await workflowsPage.templateModal.locator('.ant-card').first().isVisible().catch(() => false);
      const hasEmptyMessage = await workflowsPage.templateEmptyMessage.isVisible().catch(() => false);
      expect(hasCards || hasEmptyMessage).toBeTruthy();
      await workflowsPage.closeTemplateModal();
      expect(await workflowsPage.getRowCount()).toBe(totalBefore);
    });

    // "Use Template" has no confirmation step — clicking it immediately
    // POSTs to /from-template/{id} and navigates to the new workflow's
    // editor (confirmed live, DefinitionsTab.instantiateTemplate()). Not
    // cleaned up automatically: Definitions cards render no id anywhere,
    // and the instantiated workflow is created with the SAME name as its
    // source template (tmpl.name, unmodified) — so there is no reliable,
    // UI-only way to target just the new row for deletion afterward
    // without risking deleting the wrong same-named row. This test is
    // opt-in (env var) specifically so an operator enabling it accepts
    // that one extra instantiated workflow is left behind per run.
    test('instantiating a known template opens its own editor with the template graph', async ({ page }) => {
      test.skip(!TEST_WORKFLOW_TEMPLATE_NAME, 'Set PRAXIS_TEST_WORKFLOW_TEMPLATE_NAME to run this test');
      const workflowsPage = new WorkflowsPage(page);
      await workflowsPage.goto();
      await workflowsPage.openTemplateModal();
      await workflowsPage.useTemplateButton(TEST_WORKFLOW_TEMPLATE_NAME).click();
      await expect(page).toHaveURL(/\/workflows\/\d+$/, { timeout: 15_000 });
      await expect(workflowsPage.nameInput).toHaveValue(TEST_WORKFLOW_TEMPLATE_NAME);
    });

    test('duplicating a workflow definition has no UI control', async () => {
      test.skip(true, 'Confirmed via grep across app/workflows, components/flow, components/workflow, app/admin/playbooks: no "duplicate" button or endpoint call exists anywhere in this frontend build.');
    });

    test('viewing how many times a template is in use is not reachable from the Automate/Workflows screen', async () => {
      test.skip(true, 'Confirmed against app/admin/playbooks/page.tsx: the instance_count usage chip (data-testid="template-usage-{id}") only renders there. That page has no nav link anywhere in AppShell.tsx and sits outside the "Automate" nav group ("/agents", "/workflows") this spec covers.');
    });
  });

  // ── New Workflow (from scratch) ──────────────────────────────────────────

  test.describe(`[${role.name}] Workflows — New Workflow`, () => {

    test('canvas starts empty, a node can be added by clicking the palette, and Back discards the draft', async ({ page }) => {
      const workflowsPage = new WorkflowsPage(page);
      await workflowsPage.gotoNewWorkflow();
      await workflowsPage.expectCanvasVisible();
      await expect(workflowsPage.canvasEmptyMessage).toBeVisible();
      expect(await workflowsPage.flowNodes.count()).toBe(0);

      // Click-to-add — confirmed live (PalettePanel.onAddNode), never drag-and-drop.
      await workflowsPage.addNodeByLabel('Wait');
      await expect(workflowsPage.flowNodes).toHaveCount(1);
      await expect(workflowsPage.canvasEmptyMessage).not.toBeVisible();

      // Discard — never clicked Save, so nothing was persisted.
      await workflowsPage.backButton.click();
      await workflowsPage.expectWorkflowsPageVisible();
    });

    test('submitting an empty name shows a required-field warning and stays on the new-workflow form', async ({ page }) => {
      const workflowsPage = new WorkflowsPage(page);
      await workflowsPage.gotoNewWorkflow();
      await workflowsPage.saveButton.click();
      await expect(workflowsPage.warningToast).toContainText(/name is required/i);
      await expect(page).toHaveURL(/\/workflows\/new$/);
    });
  });

  // ── Workflow Definition Lifecycle (create → view → update → validate →
  //    delete) — self-contained: creates one cheap/reversible workflow and
  //    cleans it up for real at the end, per the create-then-cleanup
  //    convention used throughout this suite. ────────────────────────────

  test.describe(`[${role.name}] Workflows — Definition Lifecycle`, () => {

    test('create, view, update-cancel, validate (dry-run), save-as-template (cancel), delete-cancel, then real cleanup delete', async ({ page }) => {
      const workflowsPage = new WorkflowsPage(page);
      const name = `QA Workflow ${Date.now()}`;

      // ── Create ──
      await workflowsPage.createWorkflow(name);
      await expect(page).toHaveURL(/\/workflows\/\d+$/);
      await expect(workflowsPage.nameInput).toHaveValue(name);

      try {
        // ── Update — edited then discarded via Back, never Saved ──
        await workflowsPage.descriptionInput.fill('QA edit — never saved, discarded via Back.');
        await workflowsPage.backButton.click();
        await workflowsPage.expectWorkflowsPageVisible();
        await workflowsPage.expectRowVisible(name);

        // ── Retrieve/View — reopen and confirm the discarded edit never persisted ──
        await workflowsPage.row(name).click();
        await workflowsPage.nameInput.waitFor({ state: 'visible' });
        await expect(workflowsPage.nameInput).toHaveValue(name);
        await expect(workflowsPage.descriptionInput).toHaveValue('');

        // ── Validate — no dedicated "Validate" action exists (see file
        // header); Dry Run is the closest analog and is explicitly
        // documented as not creating a real WorkflowRun. A workflow with
        // zero nodes is trivially valid (nothing to fail), which is
        // enough to exercise the "validation-passed indicator". ──
        await workflowsPage.dryRunButton.click();
        await workflowsPage.waitForModal();
        await workflowsPage.runModalSubmitButton.click();
        await expect(workflowsPage.dryRunResultPanel).toBeVisible({ timeout: 15_000 });
        await expect(workflowsPage.dryRunResultPanel).toContainText(/dry-run passed/i);

        // ── Save as template — assert controls, cancel without creating a template ──
        await workflowsPage.saveAsTemplateButton.click();
        await workflowsPage.saveTemplateModal.waitFor({ state: 'visible' });
        await expect(workflowsPage.templateNameInput).toBeVisible();
        await workflowsPage.templateNameInput.fill(`${name} (template) — never saved`);
        await workflowsPage.saveTemplateCancelButton.click();
        await expect(workflowsPage.saveTemplateModal).not.toBeVisible();

        // ── Manually trigger a workflow — real execution, assert control
        // and the real-integrations warning only, then cancel. ──
        await expect(workflowsPage.runButton).toBeEnabled();
        await workflowsPage.runButton.click();
        await workflowsPage.waitForModal();
        await expect(workflowsPage.runModalRealWarning).toBeVisible();
        await workflowsPage.runModalCancelButton.click();
        await expect(workflowsPage.runModal).not.toBeVisible();

        // ── Fixtures — assert the create-fixture controls only, never
        // save one: there is no delete control for a saved fixture
        // anywhere in this build (see file header), so creating one
        // would leave permanent, un-cleanable test data. ──
        await workflowsPage.dryRunButton.click();
        await workflowsPage.waitForModal();
        await expect(workflowsPage.fixtureNameInput).toBeVisible();
        await expect(workflowsPage.fixtureSaveButton).toBeVisible();
        await workflowsPage.runModalCancelButton.click();
        await expect(workflowsPage.runModal).not.toBeVisible();

        // ── Delete — cancel first, confirm the row survives ──
        await workflowsPage.backButton.click();
        await workflowsPage.expectWorkflowsPageVisible();
        await workflowsPage.openDeleteConfirm(name);
        await workflowsPage.cancelDelete();
        await workflowsPage.expectRowVisible(name);
      } finally {
        // ── Real cleanup delete — always runs, even if an assertion above failed ──
        await workflowsPage.openDeleteConfirm(name);
        await workflowsPage.confirmDelete();
        await expect(workflowsPage.row(name)).toHaveCount(0);
      }
    });
  });

  // ── AI Copilot (never generated — real LLM call with cost implications) ─

  test.describe(`[${role.name}] Workflows — AI Copilot`, () => {

    test('"Ask AI" opens the copilot input; Generate Workflow is never clicked', async ({ page }) => {
      const workflowsPage = new WorkflowsPage(page);
      await workflowsPage.gotoNewWorkflow();
      await workflowsPage.askAiButton.click();
      await expect(workflowsPage.copilotTextarea).toBeVisible();
      await expect(workflowsPage.generateWorkflowButton).toBeVisible();
      // Deliberately never filled in or clicked — see file header comment.
    });
  });

  // ── Runs — list, detail, resume (read-only / assert-only) ───────────────

  test.describe(`[${role.name}] Workflows — Runs`, () => {

    test('standalone run-history page lists runs with a status filter', async ({ page }) => {
      const workflowsPage = new WorkflowsPage(page);
      await workflowsPage.gotoRuns();
      await expect(workflowsPage.runsTable).toBeVisible();
      await expect(workflowsPage.runsStatusFilter).toBeVisible();
    });

    test('run detail shows node execution and status progression for a known run', async ({ page }) => {
      test.skip(!TEST_WORKFLOW_RUN_ID, 'Set PRAXIS_TEST_WORKFLOW_RUN_ID to run this test');
      const workflowsPage = new WorkflowsPage(page);
      await workflowsPage.gotoRunDetail(TEST_WORKFLOW_RUN_ID);
      await expect(workflowsPage.nodeExecutionHeading).toBeVisible();
    });

    // Resuming a paused run is a real execution-resumption action (approve
    // continues the workflow, deny cancels it) — assert the controls only,
    // never click either.
    test('a paused run offers Approve/Deny controls that are never clicked', async ({ page }) => {
      test.skip(!TEST_WORKFLOW_PAUSED_RUN_ID, 'Set PRAXIS_TEST_WORKFLOW_PAUSED_RUN_ID to run this test');
      const workflowsPage = new WorkflowsPage(page);
      await workflowsPage.gotoRunDetail(TEST_WORKFLOW_PAUSED_RUN_ID);
      await expect(workflowsPage.approveRunButton).toBeVisible();
      await expect(workflowsPage.denyRunButton).toBeVisible();
    });
  });

  // ── Validation failure on a disconnected graph (opt-in, self-contained) ──
  //
  // The Gherkin's disconnected-node scenario needs a graph where at least
  // one node has no incoming/outgoing edges. Two nodes added by click with
  // no edge drawn between them (no drag-and-drop) is a minimal,
  // no-fixture-required construction of that shape. Client-side validity
  // only checks per-node required fields (Wait has none), never graph
  // connectivity, so this saves successfully despite being disconnected —
  // the connectivity check itself is entirely a backend Dry Run concern,
  // which this repo doesn't have visibility into. Kept opt-in (rather than
  // asserted unconditionally) since whether the backend actually flags
  // this specific shape as invalid can't be confirmed from the frontend
  // alone.
  test.describe(`[${role.name}] Workflows — Validation (disconnected nodes)`, () => {

    test('a workflow with two unconnected nodes fails dry-run validation', async ({ page }) => {
      test.skip(!VALIDATE_DISCONNECTED, 'Set PRAXIS_TEST_WORKFLOW_VALIDATE_DISCONNECTED=true to run this opt-in test');
      const workflowsPage = new WorkflowsPage(page);
      const name = `QA Disconnected ${Date.now()}`;
      await workflowsPage.gotoNewWorkflow();
      await workflowsPage.nameInput.fill(name);
      await workflowsPage.addNodeByLabel('Wait');
      await workflowsPage.addNodeByLabel('Wait');
      await expect(workflowsPage.flowNodes).toHaveCount(2);
      await workflowsPage.saveButton.click();
      await workflowsPage.waitForSuccessToast();
      await expect(page).toHaveURL(/\/workflows\/\d+$/);

      try {
        await workflowsPage.dryRunButton.click();
        await workflowsPage.waitForModal();
        await workflowsPage.runModalSubmitButton.click();
        await expect(workflowsPage.dryRunResultPanel).toBeVisible({ timeout: 15_000 });
        await expect(workflowsPage.dryRunResultPanel).toContainText(/dry-run validation failed/i);
      } finally {
        await workflowsPage.backButton.click();
        await workflowsPage.expectWorkflowsPageVisible();
        await workflowsPage.openDeleteConfirm(name);
        await workflowsPage.confirmDelete();
      }
    });
  });
}
