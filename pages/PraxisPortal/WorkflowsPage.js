// @ts-check
import { BasePage } from './BasePage.js';

/**
 * WorkflowsPage — /workflows (Definitions + Execution History tabs),
 * /workflows/[id] and /workflows/new (visual flow-canvas editor, React
 * Flow / @xyflow/react), /workflows/runs (standalone run-history table),
 * /workflows/runs/[id] (run detail).
 *
 * IMPORTANT (confirmed against the live frontend —
 * app/workflows/page.tsx, app/workflows/[id]/page.tsx,
 * app/workflows/runs/page.tsx, app/workflows/runs/[id]/page.tsx,
 * components/workflow/*.tsx, components/flow/FlowCanvas.tsx,
 * components/flow/nodes/securityRegistry.ts): this page object was written
 * speculatively before and matched almost nothing live. Rewritten below —
 *   - There is NO heading role anywhere on any of these four routes. The
 *     /workflows page title is a plain Typography.Text (not even a
 *     heading); the editor/run-detail titles are Typography.Title
 *     level={4} (an <h4>, never level 1). The old `pageHeading`
 *     (getByRole('heading', {level:1})) matched nothing on any route.
 *   - The Definitions tab list is a hand-rolled CSS-grid of plain <div>
 *     cards with NO class or data-testid at all — not an antd `<Table>`.
 *     `.ant-table-row` (the old `workflowRows`) matches nothing there.
 *     (The Execution History tab AND the standalone /workflows/runs page
 *     genuinely DO use antd `<Table>`, so `.ant-table-row` is correct for
 *     runs.)
 *   - There is no "Templates" tab — the real second tab is "Execution
 *     History". Templates are reached via a "From Template" button that
 *     opens a modal (GET .../templates), never a tab.
 *   - There is no status/trigger filter on the Definitions tab at all
 *     (only a search box) — a status Select only exists on Execution
 *     History / the standalone runs page, and there is no trigger filter
 *     anywhere.
 *   - The flow canvas is React Flow; its real root class is `.react-flow`
 *     (the library's own public class), not
 *     `[class*="FlowCanvas"]`/`[class*="WorkflowCanvas"]` — those were
 *     component/file names, never applied as CSS classes in the DOM.
 *   - The node palette (components/workflow/PalettePanel.tsx) is a plain,
 *     unclassed div — `[class*="PalettePanel"]` matches nothing. Node
 *     *kinds* offered by the palette come from `securityRegistry.ts`
 *     (e.g. "Block IP Address", "Wait", "IF Condition"), not the generic
 *     Trigger/Decision/LLM/Http/HumanApproval class names the old getters
 *     guessed at — none of those class names exist anywhere either.
 *   - There is no "Test Run"/"Dry Run" *drawer*. Dry Run and Run share one
 *     antd `<Modal>` (`runMode: "dry" | "real"`); the toolbar buttons are
 *     literally "Dry Run" and "Run".
 *   - There is no "Deploy"/"Publish" control anywhere — enabling a
 *     workflow is a plain Enabled/Disabled Switch next to Save; draft vs.
 *     published isn't a separate concept in this build.
 *   - There is no "Duplicate" control anywhere in the frontend (confirmed
 *     via grep across app/workflows + components/flow + components/workflow
 *     + app/admin/playbooks) — the backend Gherkin scenario has no UI.
 *   - Per-template "instance_count" usage is only surfaced on
 *     /admin/playbooks (data-testid="template-usage-{id}") — that page has
 *     no nav-link anywhere in AppShell.tsx and lives outside the "Automate"
 *     nav group this spec covers, so it's out of scope here.
 *
 * Node addition in the editor is click-to-add (PalettePanel's onAddNode),
 * never drag-and-drop — confirmed live, so tests may safely click a
 * palette button to add a node to the canvas without simulating a drag.
 */
export class WorkflowsPage extends BasePage {
  static URL      = '/workflows';
  static RUNS_URL = '/workflows/runs';

  constructor(page) {
    super(page);
  }

  // ── Tabs ─────────────────────────────────────────────────────────────────

  get definitionsTab() { return this.page.getByRole('tab', { name: /definitions/i }); }
  get historyTab()      { return this.page.getByRole('tab', { name: /execution history/i }); }

  // ── Definitions tab — toolbar ────────────────────────────────────────────

  get searchInput()               { return this.page.getByPlaceholder('Search workflows...'); }
  get fromTemplateButton()        { return this.page.getByRole('button', { name: 'From Template' }); }
  get newWorkflowButton()         { return this.page.getByRole('button', { name: 'New Workflow' }); }
  get createFirstWorkflowButton() { return this.page.getByRole('button', { name: 'Create First Workflow' }); }
  get emptyState()                { return this.page.getByText(/no workflows (yet|match your search)/i); }

  // ── Definitions tab — workflow "row" cards ──────────────────────────────
  //
  // Plain <div> cards, no class/data-testid — identified via the per-row
  // Delete button's unique aria-label (`Delete workflow ${name}`), same
  // approach as CasesPage.rowByText(): every ancestor div up to the grid
  // container also matches {hasText, has: deleteButton}, so `.last()`
  // picks the innermost (most specific) match.

  row(name) {
    return this.page
      .locator('div')
      .filter({ hasText: name })
      .filter({ has: this.deleteButton(name) })
      .last();
  }

  deleteButton(name) {
    return this.page.getByRole('button', { name: `Delete workflow ${name}` });
  }

  get deletePopconfirm() {
    return this.page.locator('.ant-popconfirm, .ant-popover').filter({ hasText: 'Delete this workflow?' });
  }

  // ── "From Template" modal ───────────────────────────────────────────────

  get templateModal()        { return this.page.locator('.ant-modal-content').filter({ hasText: 'Start from a playbook template' }); }
  get templateEmptyMessage() { return this.templateModal.getByText(/no templates available/i); }

  /** Template cards ARE real antd `<Card>`s (`.ant-card`) — unlike the plain-div workflow rows above. */
  templateCard(name) {
    return this.templateModal.locator('.ant-card').filter({ hasText: name });
  }

  useTemplateButton(name) {
    return this.templateCard(name).getByRole('button', { name: 'Use Template' });
  }

  // ── Editor (/workflows/[id], /workflows/new) ────────────────────────────

  get nameInput()              { return this.page.getByPlaceholder('e.g. Triage Pipeline'); }
  get descriptionInput()       { return this.page.getByPlaceholder('What does this workflow do?'); }
  get canvas()                 { return this.page.locator('.react-flow'); }
  get canvasEmptyMessage()     { return this.page.getByText('Canvas is empty'); }
  get flowNodes()               { return this.canvas.locator('.react-flow__node'); }
  get saveButton()              { return this.page.getByTestId('workflow-save'); }
  get saveAsTemplateButton()   { return this.page.getByTestId('workflow-save-as-template'); }
  get dryRunButton()            { return this.page.getByRole('button', { name: 'Dry Run', exact: true }); }
  get runButton()                { return this.page.getByRole('button', { name: 'Run', exact: true }); }
  get askAiButton()              { return this.page.getByRole('button', { name: 'Ask AI' }); }
  get copilotTextarea()         { return this.page.getByPlaceholder(/enrich the source ip/i); }
  get generateWorkflowButton()  { return this.page.getByRole('button', { name: 'Generate Workflow' }); }
  get templateBadge()           { return this.page.getByTestId('template-badge'); }

  /** Icon-only back arrow — antd icon components render `aria-label="arrow-left"` on the icon span, which bubbles into the button's accessible name (same pattern as DucTemplatesPage's `[aria-label="eye"/"edit"/"delete"]` row buttons). */
  get backButton() {
    return this.page.locator('button').filter({ has: this.page.locator('[aria-label="arrow-left"]') });
  }

  // Node palette (components/workflow/PalettePanel.tsx) — plain unclassed
  // div; "Auto Layout" is the most stable signal it rendered.
  get paletteAutoLayoutButton() { return this.page.getByRole('button', { name: 'Auto Layout' }); }
  get paletteSearchInput()      { return this.page.getByPlaceholder('Search nodes…'); }

  /** @param {string} label e.g. "Wait", "Block IP Address", "IF Condition" — from securityRegistry.ts SECURITY_NODES. */
  paletteNodeButton(label) {
    return this.page.getByRole('button', { name: new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') });
  }

  // Save-as-template modal
  get saveTemplateModal()        { return this.page.locator('.ant-modal-content').filter({ hasText: 'Save as playbook template' }); }
  get templateNameInput()        { return this.page.getByTestId('template-name-input'); }
  get saveTemplateSubmitButton() { return this.saveTemplateModal.getByRole('button', { name: 'Save template' }); }
  get saveTemplateCancelButton() { return this.saveTemplateModal.getByRole('button', { name: 'Cancel' }); }

  // Run / Dry-Run modal — shared for both modes (`runMode: "dry" | "real"`).
  get runModal()             { return this.page.locator('.ant-modal-content'); }
  get runModalRealWarning()  { return this.runModal.getByText(/executes against real integrations/i); }
  get runModalCancelButton() { return this.runModal.getByRole('button', { name: 'Cancel' }); }
  get runModalSubmitButton() { return this.runModal.getByRole('button', { name: /^(Dry Run|Run Workflow)$/ }); }
  get fixturesDropdown()     { return this.page.getByTestId('fixtures-dropdown'); }
  get fixtureNameInput()     { return this.page.getByTestId('fixture-name-input'); }
  get fixtureSaveButton()    { return this.page.getByTestId('fixture-save-btn'); }
  get dryRunResultPanel()    { return this.page.getByTestId('dryrun-result-panel'); }

  // ── Runs — Execution History tab + standalone /workflows/runs page ──────

  get runRows()            { return this.page.locator('.ant-table-row'); }
  get runsStatusFilter()   { return this.page.locator('.ant-select').first(); }
  get runsTable()           { return this.page.locator('.ant-table-wrapper'); }

  // ── Run detail (/workflows/runs/[id]) ───────────────────────────────────

  get nodeExecutionHeading() { return this.page.getByText('Node Execution', { exact: true }); }
  get approveRunButton()     { return this.page.getByRole('button', { name: 'Approve' }); }
  get denyRunButton()        { return this.page.getByRole('button', { name: 'Deny' }); }
  get cancelRunButton()      { return this.page.getByRole('button', { name: 'Cancel', exact: true }); }

  // ── Navigation ───────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(WorkflowsPage.URL);
    await this.definitionsTab.waitFor({ state: 'visible' });
  }

  async gotoNewWorkflow() {
    await this.page.goto('/workflows/new');
    await this.nameInput.waitFor({ state: 'visible' });
  }

  async gotoWorkflowEditor(id) {
    await this.page.goto(`/workflows/${id}`);
    await this.nameInput.waitFor({ state: 'visible' });
  }

  async gotoRuns() {
    await this.page.goto(WorkflowsPage.RUNS_URL);
    await this.runsTable.waitFor({ state: 'visible' });
  }

  async gotoRunDetail(id) {
    await this.page.goto(`/workflows/runs/${id}`);
    await this.nodeExecutionHeading.or(this.page.getByText('Run not found')).waitFor({ state: 'visible', timeout: 15_000 });
  }

  async switchToHistory() {
    await this.historyTab.click();
  }

  async switchToDefinitions() {
    await this.definitionsTab.click();
  }

  // ── Definitions — search / list ─────────────────────────────────────────

  async search(term) {
    await this.searchInput.fill(term);
    // Client-side filter against the already-loaded list — no network wait needed.
    await this.page.waitForTimeout(400);
  }

  async clearSearch() {
    await this.searchInput.clear();
    await this.page.waitForTimeout(400);
  }

  async getRowCount() {
    return this.page.getByRole('button', { name: /^Delete workflow /i }).count();
  }

  // ── Create / delete ──────────────────────────────────────────────────────

  /** Creates a real (but cheap/reversible) workflow definition and leaves the page on its editor. */
  async createWorkflow(name) {
    await this.gotoNewWorkflow();
    await this.nameInput.fill(name);
    await this.saveButton.click();
    await this.waitForSuccessToast();
  }

  async openDeleteConfirm(name) {
    await this.deleteButton(name).click();
    await this.deletePopconfirm.waitFor({ state: 'visible' });
  }

  async cancelDelete() {
    await this.deletePopconfirm.getByRole('button', { name: 'Cancel' }).click();
  }

  async confirmDelete() {
    await this.deletePopconfirm.getByRole('button', { name: 'Delete' }).click();
    await this.waitForSuccessToast();
  }

  // ── Templates modal ──────────────────────────────────────────────────────

  async openTemplateModal() {
    await this.fromTemplateButton.click();
    await this.templateModal.waitFor({ state: 'visible' });
  }

  async closeTemplateModal() {
    await this.closeModal();
  }

  // ── Palette ──────────────────────────────────────────────────────────────

  /** @param {string} label e.g. "Wait" */
  async addNodeByLabel(label) {
    await this.paletteNodeButton(label).click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectWorkflowsPageVisible() {
    await this.newWorkflowButton.waitFor({ state: 'visible' });
  }

  async expectNoResults() {
    await this.emptyState.waitFor({ state: 'visible' });
  }

  async expectRowVisible(name) {
    await this.row(name).waitFor({ state: 'visible' });
  }

  async expectCanvasVisible() {
    await this.canvas.waitFor({ state: 'visible' });
  }
}
