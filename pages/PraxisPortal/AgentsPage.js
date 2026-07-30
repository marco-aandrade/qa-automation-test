// @ts-check
import { BasePage } from './BasePage.js';

/**
 * AgentsPage — /agents and /agents/memory
 *
 * Cross-checked against frontend/app/agents/page.tsx and
 * frontend/app/agents/memory/page.tsx (ai-soc-platform). Corrects several
 * assumptions the original speculative page object made:
 *   - The page heading is a plain styled `<div>` ("AI Agents" / "Agent
 *     Memory"), NOT an `<h1>` — there is no heading role anywhere on either
 *     page.
 *   - /agents is a SINGLE page with five AntD `<Tabs>` panes: "My Agents",
 *     "Templates", "Incident Pipeline", "Run History", "Token Usage". There
 *     is NO separate "memory" tab here — Agent Memory is the distinct
 *     `/agents/memory` route. "Run History" and "Token Usage" ARE the real
 *     UI for what the Gherkin calls "agent runs list" and "usage
 *     statistics" — `/agent-studio/runs` and `/agent-studio/usage` are just
 *     client-side redirect stubs to `?tab=runs` / `?tab=usage` here.
 *   - There is no "status" filter on the custom-agents list — only search
 *     and a category Select. The previous object's `statusFilter` selector
 *     didn't correspond to anything.
 *   - Agent/template cards are hand-rolled `<div>`s (not `.ant-card` and not
 *     `.ant-table-row`) with no distinguishing class or data-testid. Custom
 *     agent cards are identifiable by `position: relative` inline style
 *     (set alongside the shared `cardStyle` object); template cards are not.
 *   - The "New Agent"/"Edit" modal has no create/edit *validation* at the
 *     field level — required-field checks surface as `.ant-message-error`
 *     toasts ("Agent name is required", then "System prompt is required"),
 *     one at a time (the handler returns early after the first failure).
 *   - "Duplicate" and "Use Template" fire their POST immediately with NO
 *     confirmation step at all (same "fires immediately" shape as Cases'
 *     Assign-to-me/Resolve bulk actions) — so per that established
 *     convention they are only ever asserted visible, never clicked.
 *   - "Run" (per-card) opens a real confirmable modal (default AntD
 *     Cancel/OK footer) that calls the real `/definitions/{id}/test`
 *     endpoint — a genuine, billable LLM invocation. Only ever opened and
 *     cancelled, never confirmed.
 */
export class AgentsPage extends BasePage {
  static URL        = '/agents';
  static MEMORY_URL = '/agents/memory';

  constructor(page) {
    super(page);
  }

  // ── Header ───────────────────────────────────────────────────────────────

  get pageHeading()       { return this.page.getByText('AI Agents', { exact: true }); }
  get newAgentButton()    { return this.page.getByRole('button', { name: 'New Agent' }); }

  // ── Tabs ─────────────────────────────────────────────────────────────────

  get myAgentsTab()   { return this.page.getByRole('tab', { name: /my agents/i }); }
  get templatesTab()  { return this.page.getByRole('tab', { name: /^templates/i }); }
  get pipelineTab()   { return this.page.getByRole('tab', { name: /incident pipeline/i }); }
  get runsTab()       { return this.page.getByRole('tab', { name: /run history/i }); }
  get usageTab()      { return this.page.getByRole('tab', { name: /token usage/i }); }

  // ── My Agents — list, search, filter ────────────────────────────────────

  get searchInput()    { return this.page.getByPlaceholder('Search agents...'); }
  get categoryFilter() { return this.page.locator('.ant-select').filter({ hasText: 'All Categories' }); }
  // Custom-agent cards carry `position: relative` in their inline style
  // (cardStyle spread + position override) — template cards do not, so this
  // scopes correctly even though both render as plain unclassed <div>s.
  get agentCards()     { return this.page.locator('div[style*="position: relative"]').filter({ has: this.page.getByRole('button', { name: 'Edit' }) }); }
  get emptyStateHeading() { return this.page.getByText('No agents yet'); }
  get createAgentFromEmptyStateButton() { return this.page.getByRole('button', { name: 'Create Agent' }); }
  get browseTemplatesButton()           { return this.page.getByRole('button', { name: 'Browse Templates' }); }

  agentCardByName(name) {
    return this.page.locator('div[style*="position: relative"]').filter({ hasText: name });
  }

  // ── Agent editor modal (Create/Edit — same modal, "create"/"edit" modes) ─

  get editorModal()       { return this.page.locator('.ant-modal-content'); }
  get editorModalTitle()  { return this.page.locator('.ant-modal-header'); }
  get agentNameInput()      { return this.editorModal.getByPlaceholder('e.g. SOC Triage Agent'); }
  get descriptionInput()    { return this.editorModal.getByPlaceholder('Brief description of what this agent does'); }
  get systemPromptInput()   { return this.editorModal.getByPlaceholder(/you are a security operations agent/i); }
  get categorySelect()      { return this.editorModal.locator('.ant-select').first(); }
  get modelSelect()         { return this.editorModal.locator('.ant-select').nth(1); }
  get temperatureInput()    { return this.editorModal.locator('.ant-input-number-input').nth(0); }
  get maxTokensInput()      { return this.editorModal.locator('.ant-input-number-input').nth(1); }
  get maxIterationsInput()  { return this.editorModal.locator('.ant-input-number-input').nth(2); }
  get enabledSwitch()       { return this.editorModal.locator('.ant-switch'); }
  get cancelButton()        { return this.editorModal.getByRole('button', { name: 'Cancel' }); }
  get createAgentButton()   { return this.editorModal.getByRole('button', { name: 'Create Agent' }); }
  get saveChangesButton()   { return this.editorModal.getByRole('button', { name: 'Save Changes' }); }

  async openCreateModal() {
    await this.newAgentButton.click();
    await this.waitForModal();
  }

  async openEditModal(cardLocator) {
    await cardLocator.getByRole('button', { name: 'Edit' }).click();
    await this.waitForModal();
  }

  // ── Templates tab ────────────────────────────────────────────────────────

  get previewDagButtons()  { return this.page.getByRole('button', { name: 'Preview DAG' }); }
  get useTemplateButtons() { return this.page.getByRole('button', { name: 'Use Template' }); }
  get templatePreviewModal()      { return this.page.locator('.ant-modal-content').filter({ hasText: /read-only preview/i }); }
  get useThisTemplateButton()     { return this.templatePreviewModal.getByRole('button', { name: 'Use this template' }); }
  get closePreviewButton()        { return this.templatePreviewModal.getByRole('button', { name: 'Close' }); }
  get noDagFallbackMessage()      { return this.templatePreviewModal.getByText(/does not include a pre-built dag/i); }

  // ── Per-card "Run" modal (real, billable — assert & cancel only) ────────

  get runModal()            { return this.page.locator('.ant-modal-content').filter({ hasText: /^Run agent:/ }); }
  get runModalRunButton()    { return this.runModal.getByRole('button', { name: 'Run' }); }
  get runModalCancelButton() { return this.runModal.getByRole('button', { name: 'Cancel' }); }

  async openRunModal(cardLocator) {
    await cardLocator.getByRole('button', { name: 'Run' }).click();
    await this.waitForModal();
  }

  // ── Duplicate / Disable controls (per card) ─────────────────────────────

  duplicateButton(cardLocator) { return cardLocator.getByRole('button', { name: 'Duplicate' }); }
  builderButton(cardLocator)   { return cardLocator.getByRole('button', { name: 'Builder' }); }
  disableButton(cardLocator)   { return cardLocator.locator('button:has(.anticon-delete)'); }
  get disablePopconfirm()      { return this.page.locator('.ant-popconfirm'); }

  // ── Run History tab (AgentRunHistoryTab — the real "agent runs list") ──

  get runsStatusFilter() { return this.page.locator('.ant-select').filter({ hasText: /all statuses/i }); }
  get runsRefreshButton() { return this.page.getByRole('button', { name: 'Refresh' }).first(); }
  get runsTable()          { return this.page.locator('.ant-table'); }
  get runRows()            { return this.page.locator('.ant-table-row'); }

  // ── Token Usage tab (AgentUsageTab — the real "usage statistics") ───────

  get usageBudgetHeading()   { return this.page.getByText('AI Budget & Shift Status'); }
  get usageCompletedRunsTile() { return this.page.getByText('Completed Runs'); }
  get usageInputTokensTile()   { return this.page.getByText('Input Tokens'); }
  get usageEstimatedCostTile() { return this.page.getByText('Estimated Cost'); }
  get usageRunsByStatusHeading() { return this.page.getByText('Runs by Status'); }
  get usageRunsByAgentHeading()  { return this.page.getByText('Usage by Agent'); }

  // ── Agent Memory (/agents/memory) ───────────────────────────────────────

  get memoryHeading()        { return this.page.getByText('Agent Memory', { exact: true }); }
  get memorySearchInput()    { return this.page.getByPlaceholder('Search entity key or content...'); }
  get memoryTypeFilter()     { return this.page.locator('.ant-select').filter({ hasText: /all memory types/i }); }
  get memoryRefreshButton()  { return this.page.getByRole('button', { name: 'Refresh' }); }
  get memoryPurgeButton()    { return this.page.getByRole('button', { name: 'Purge stale' }); }
  get memoryTable()          { return this.page.locator('.ant-table'); }
  get memoryRows()           { return this.page.locator('.ant-table-row'); }
  get memoryEmptyMessage()   { return this.page.getByText(/no agent memories yet|no memories match your filters/i); }

  // ── Navigation ───────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(AgentsPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async gotoTab(tabKey) {
    await this.page.goto(`${AgentsPage.URL}?tab=${tabKey}`);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async gotoMemory() {
    await this.page.goto(AgentsPage.MEMORY_URL);
    await this.memoryHeading.waitFor({ state: 'visible' });
  }

  async searchAgent(term) {
    await this.searchInput.fill(term);
    await this.page.waitForTimeout(400);
  }

  async clearSearch() {
    await this.searchInput.fill('');
    await this.page.waitForTimeout(400);
  }

  async filterByCategory(label) {
    await this.categoryFilter.click();
    await this.page.locator('.ant-select-dropdown:visible').getByText(label, { exact: true }).click();
  }

  async clearCategoryFilter() {
    await this.filterByCategory('All Categories');
  }

  async getAgentCardCount() {
    return this.agentCards.count();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectAgentsPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectNoAgentResults() {
    await this.emptyStateHeading.waitFor({ state: 'visible' });
  }
}
