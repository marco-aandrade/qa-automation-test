// @ts-check
import { BasePage } from './BasePage.js';

/**
 * AgentStudioPage — /agent-studio, /agent-studio/[id], /agent-studio/runs/[id]
 *
 * Cross-checked against the live frontend
 * (frontend/app/agent-studio/page.tsx, frontend/app/agent-studio/[id]/page.tsx,
 * frontend/app/agent-studio/runs/[id]/page.tsx, frontend/components/flow/**,
 * frontend/components/agents/**). The original page object modeled a
 * completely different (never-built) shape and needed a full rewrite:
 *   - `/agent-studio/runs` and `/agent-studio/usage` are NOT real pages with
 *     tabs — both are one-line client components that immediately
 *     `router.replace()` to `/agents?tab=runs` / `/agents?tab=usage`. The
 *     real "runs list"/"usage stats" UI lives on AgentsPage (see
 *     AgentsPage.js's Run History / Token Usage tab getters) — use those,
 *     not this page object, for that coverage.
 *   - `/agent-studio` (no id) is a simple read-only list of agent
 *     definitions (real AntD `<Card>`s, so `.ant-card` genuinely applies
 *     here) linking into `/agent-studio/{id}`. Its heading is a plain
 *     `<h2>` — matches `getByRole('heading', level: 2)`.
 *   - `/agent-studio/[id]` is a React Flow node-graph canvas ("Agent
 *     Studio canvas"), NOT a simple name/description/prompt form — those
 *     simple fields live in the AgentsPage Create/Edit modal instead. The
 *     canvas has a node palette (`data-testid="palette-<kind>"` per node
 *     kind), a right-hand per-node config panel, and a topbar with
 *     Test/Save/Publish/A-B buttons. Its heading is an AntD
 *     `Typography.Title level={4}`, which renders `<h4>`.
 *   - "Test" opens a Drawer ("Test Run") with a detection picker
 *     (`data-testid="detection-select"`) and a "Replay" button that POSTs
 *     to `/definitions/{id}/replay` — a REAL, billable agent invocation.
 *     Only ever opened and closed, "Replay" is never clicked.
 *   - "A/B" opens a modal with a native `<input type="range" min=0 max=100>`
 *     for the traffic split — NOT a 0–1 fraction in the UI (the Gherkin's
 *     0–1 `split_ratio` is the backend representation; the UI works in
 *     whole percent, 0–100).
 *   - Versioning has no dedicated "history" list UI on this page — the
 *     only visible version indicator is the topbar's "vN · status" /
 *     "unsaved" text next to the agent name, plus a "● modified" dirty
 *     marker. There is no Undo/discard button — navigating away (Back)
 *     without clicking Save is the only way to "cancel" an edit.
 *   - Run detail lives at `/agent-studio/runs/[id]` (a real page, unlike
 *     the redirect-only `/agent-studio/runs` list) — heading, status
 *     badge, execution trace, and a Cancel button that is real/billable-
 *     adjacent (cancels a live run) and only ever asserted, never clicked.
 */
export class AgentStudioPage extends BasePage {
  static URL       = '/agent-studio';
  static RUNS_URL  = '/agent-studio/runs';
  static USAGE_URL = '/agent-studio/usage';

  constructor(page) {
    super(page);
  }

  // ── /agent-studio — definitions list ────────────────────────────────────

  get listPageHeading()   { return this.page.getByRole('heading', { level: 2, name: 'Agent Studio' }); }
  get manageAgentsButton() { return this.page.getByRole('button', { name: 'Manage Agents' }); }
  get definitionCards()    { return this.page.locator('.ant-card'); }
  get emptyDefinitionsMessage() { return this.page.getByText('No agent definitions found'); }
  get openButtons()        { return this.page.getByRole('button', { name: 'Open' }); }

  // ── /agent-studio/[id] — canvas topbar ──────────────────────────────────

  get backButton()      { return this.page.locator('button:has(.anticon-arrow-left)'); }
  get canvasHeading()   { return this.page.getByRole('heading', { level: 4 }); }
  get testButton()      { return this.page.getByRole('button', { name: 'Test' }); }
  get saveButton()      { return this.page.getByRole('button', { name: 'Save' }); }
  get publishButton()   { return this.page.getByRole('button', { name: 'Publish' }); }
  get abButton()        { return this.page.getByRole('button', { name: 'A/B' }); }

  // ── Canvas body ──────────────────────────────────────────────────────────

  paletteButton(kind) { return this.page.getByTestId(`palette-${kind}`); }
  get rightPanelPlaceholder() { return this.page.getByText(/select a node to edit its config/i); }
  get flowCanvas()     { return this.page.locator('.react-flow'); }

  // ── Test Runner drawer ("Test" button — real/billable, assert only) ────

  get testRunnerDrawer()       { return this.page.locator('.ant-drawer-content').filter({ hasText: 'Test Run' }); }
  get detectionSelect()        { return this.page.getByTestId('detection-select'); }
  get replayButton()           { return this.testRunnerDrawer.getByRole('button', { name: 'Replay' }); }
  get testRunnerCloseButton()  { return this.testRunnerDrawer.locator('.ant-drawer-close'); }

  async openTestRunnerDrawer() {
    await this.testButton.click();
    await this.testRunnerDrawer.waitFor({ state: 'visible' });
  }

  async closeTestRunnerDrawer() {
    await this.testRunnerCloseButton.click();
    await this.testRunnerDrawer.waitFor({ state: 'hidden' });
  }

  // ── A/B Traffic Split modal ──────────────────────────────────────────────

  get abModal()          { return this.page.locator('.ant-modal-content').filter({ hasText: 'A/B Traffic Split' }); }
  get abVersionASelect()  { return this.abModal.locator('.ant-select').nth(0); }
  get abVersionBSelect()  { return this.abModal.locator('.ant-select').nth(1); }
  get abSplitRangeInput() { return this.abModal.locator('input[type="range"]'); }
  get abSaveSplitButton() { return this.abModal.getByRole('button', { name: 'Save split' }); }
  get abCancelButton()    { return this.abModal.getByRole('button', { name: 'Cancel' }); }

  async openAbModal() {
    await this.abButton.click();
    await this.abModal.waitFor({ state: 'visible' });
  }

  // ── Run detail (/agent-studio/runs/[id]) ────────────────────────────────

  get runDetailHeading()   { return this.page.getByRole('heading', { level: 4 }); }
  get runStatusBadge()     { return this.page.locator('span').filter({ hasText: /^(completed|running|failed|cancelled|pending|awaiting_approval)$/i }).first(); }
  get runCancelButton()    { return this.page.getByRole('button', { name: 'Cancel' }); }
  get executionTraceHeading() { return this.page.getByText('Execution Trace'); }
  get noTraceMessage()     { return this.page.getByText('No execution trace available'); }
  get runOutputHeading()   { return this.page.getByText('Output', { exact: true }); }
  get runErrorHeading()    { return this.page.getByText('Error', { exact: true }); }

  // ── Navigation ───────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(AgentStudioPage.URL);
    await this.waitForPageLoad();
  }

  async gotoAgentEdit(id) {
    await this.page.goto(`/agent-studio/${id}`);
    await this.canvasHeading.waitFor({ state: 'visible' });
  }

  async gotoRunDetail(id) {
    await this.page.goto(`/agent-studio/runs/${id}`);
    await this.runDetailHeading.waitFor({ state: 'visible' });
  }

  async addNode(kind) {
    await this.paletteButton(kind).click();
  }

  async save() {
    await this.saveButton.click();
    await this.waitForSuccessToast();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectListVisible() {
    await this.listPageHeading.waitFor({ state: 'visible' });
  }

  async expectCanvasVisible() {
    await this.canvasHeading.waitFor({ state: 'visible' });
    await this.flowCanvas.waitFor({ state: 'visible' });
  }
}
