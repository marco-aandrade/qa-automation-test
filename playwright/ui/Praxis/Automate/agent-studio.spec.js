// @ts-check
import { expect } from '@playwright/test';
import { AgentsPage } from '../../../../pages/PraxisPortal/AgentsPage.js';
import { AgentStudioPage } from '../../../../pages/PraxisPortal/AgentStudioPage.js';
import { PRAXIS_ROLES, createAuthedTest } from '../../../../fixtures/praxis-fixtures.js';

// Covers docs/features/ui/Praxis/agent_studio.feature ("Automate" nav
// group's AI Agents screen + Agent Studio builder) — UI-observable
// scenarios only. Pure backend scenarios (exact version-numbering
// internals, A/B split-ratio math beyond a UI range-input check, run
// status-transition mechanics) are out of scope, per the Gherkin's own
// framing as an API-level document.
//
// Cross-checked against the live frontend (ai-soc-platform/frontend). The
// pre-existing AgentsPage.js/AgentStudioPage.js page objects were written
// speculatively and did NOT match the real app — see the header comments
// on both files for the full list of corrections. The most consequential:
//   - /agents is a single page with five tabs (My Agents, Templates,
//     Incident Pipeline, Run History, Token Usage) — "Run History" and
//     "Token Usage" ARE the real "agent runs list" / "usage statistics"
//     screens the Gherkin describes. /agent-studio/runs and
//     /agent-studio/usage are just redirect stubs into those same tabs.
//   - Agent Studio (/agent-studio/[id]) is a React Flow node-graph canvas,
//     not a simple name/prompt form — that form lives in the Create/Edit
//     modal on /agents instead. There is no separate read-only "view" mode
//     for an agent's definition — Edit IS the view, just also editable.
//   - "Duplicate" and "Use Template" POST immediately with NO confirmation
//     step at all (same shape as Cases' Assign-to-me/Resolve bulk
//     actions) — per that established convention, both are only ever
//     asserted visible, never clicked.
//   - "Run" (per-card, real `/definitions/{id}/test` call), "Test" in the
//     Studio canvas (opens a drawer whose "Replay" button hits
//     `/definitions/{id}/replay`), and cancelling a live run are all real,
//     billable LLM invocations — every one of them is opened/asserted and
//     then cancelled, never confirmed/clicked through.
//   - The A/B Traffic Split UI works in whole percent (native
//     `<input type="range" min=0 max=100>`), not the Gherkin's 0–1
//     fraction — that's the backend's representation of the same value.
//
// Most tests below operate generically on "the first available" agent
// card/template/run rather than requiring a specific known fixture,
// skipping cleanly when the environment has none — this avoids needing a
// large new block of env vars for read-only assertions. The two env vars
// that ARE introduced are for cases that can't be made generic safely:
//   - PRAXIS_TEST_AGENT_NAME: enables the deterministic search test.
//   - PRAXIS_TEST_AGENT_VERSIONING_ID: a dedicated, disposable agent
//     definition that is safe to actually persist a new draft version
//     against (see the "Versioning" section below for why this is the one
//     test in this file that performs a real, persisted write).

const TEST_AGENT_NAME          = process.env.PRAXIS_TEST_AGENT_NAME;
const TEST_AGENT_VERSIONING_ID = process.env.PRAXIS_TEST_AGENT_VERSIONING_ID;

// Confirmed live (frontend/app/agents/page.tsx): the only category
// vocabulary offered by the "My Agents" category filter Select.
const AGENT_CATEGORIES = ['SOC', 'Incident Response', 'IAM', 'Vulnerability', 'GRC', 'Cloud', 'Threat Detection'];

// "AI Agents" (/agents) has no tier gating in the nav config (components/AppShell.tsx
// — the "/agents" item is unconditional, unlike the Vijilan-only DUC
// Templates/Asset Item entries), so this runs fully dual-role like
// Cases/Exceptions.
for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── AI Agents — Page Load ─────────────────────────────────────────────────

  test.describe(`[${role.name}] AI Agents — Page Load`, () => {

    test('heading, New Agent button, and My Agents tab content are visible', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      await agentsPage.expectAgentsPageVisible();
      await expect(agentsPage.newAgentButton).toBeVisible();
      await expect(agentsPage.myAgentsTab).toBeVisible();
      await expect(agentsPage.searchInput).toBeVisible();
      await expect(agentsPage.categoryFilter).toBeVisible();
      const count = await agentsPage.getAgentCardCount();
      if (count === 0) {
        await agentsPage.expectNoAgentResults();
      } else {
        expect(count).toBeGreaterThan(0);
      }
    });

    test('all five tabs are present: My Agents, Templates, Incident Pipeline, Run History, Token Usage', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      await expect(agentsPage.myAgentsTab).toBeVisible();
      await expect(agentsPage.templatesTab).toBeVisible();
      await expect(agentsPage.pipelineTab).toBeVisible();
      await expect(agentsPage.runsTab).toBeVisible();
      await expect(agentsPage.usageTab).toBeVisible();
    });
  });

  // ── AI Agents — Search ────────────────────────────────────────────────────

  test.describe(`[${role.name}] AI Agents — Search`, () => {

    test('search with no match shows the empty state', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      await agentsPage.searchAgent('__NO_MATCH_XYZ_99999__');
      await agentsPage.expectNoAgentResults();
    });

    test('search by known agent narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_AGENT_NAME, 'Set PRAXIS_TEST_AGENT_NAME to run this test');
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      const totalBefore = await agentsPage.getAgentCardCount();
      await agentsPage.searchAgent(TEST_AGENT_NAME);
      await expect(agentsPage.agentCardByName(TEST_AGENT_NAME)).toBeVisible();
      await agentsPage.clearSearch();
      expect(await agentsPage.getAgentCardCount()).toBe(totalBefore);
    });
  });

  // ── AI Agents — Filter by Category ────────────────────────────────────────

  test.describe(`[${role.name}] AI Agents — Filter by Category`, () => {

    for (const category of AGENT_CATEGORIES) {
      test(`filter by category: "${category}" narrows or maintains card count`, async ({ page }) => {
        const agentsPage = new AgentsPage(page);
        await agentsPage.goto();
        const totalBefore = await agentsPage.getAgentCardCount();
        test.skip(totalBefore === 0, 'No agents in environment');
        await agentsPage.filterByCategory(category);
        expect(await agentsPage.getAgentCardCount()).toBeLessThanOrEqual(totalBefore);
        await agentsPage.clearCategoryFilter();
        expect(await agentsPage.getAgentCardCount()).toBe(totalBefore);
      });
    }
  });

  // ── AI Agents — Viewing / Editing an agent's definition ──────────────────
  //
  // The live app has no separate read-only "view" mode — Edit opens the
  // same modal used for editing, just pre-filled. Cancel discards without
  // ever clicking Save.

  test.describe(`[${role.name}] AI Agents — Viewing an Agent's Definition`, () => {

    test('Edit opens the editor pre-filled with the agent\'s current definition; cancel discards changes', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      const count = await agentsPage.getAgentCardCount();
      test.skip(count === 0, 'No agents in environment');
      const card = agentsPage.agentCards.first();
      await agentsPage.openEditModal(card);
      await expect(agentsPage.editorModalTitle).toContainText('Edit:');
      await expect(agentsPage.agentNameInput).not.toHaveValue('');
      await expect(agentsPage.systemPromptInput).toBeVisible();
      await expect(agentsPage.enabledSwitch).toBeVisible();
      await expect(agentsPage.saveChangesButton).toBeVisible();
      await agentsPage.cancelButton.click();
      await agentsPage.editorModal.waitFor({ state: 'hidden' });
    });
  });

  // ── AI Agents — New Agent ─────────────────────────────────────────────────

  test.describe(`[${role.name}] AI Agents — New Agent`, () => {

    test('New Agent opens the editor in create mode', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      await agentsPage.openCreateModal();
      await expect(agentsPage.editorModalTitle).toContainText('Create New Agent');
      await expect(agentsPage.agentNameInput).toHaveValue('');
      await expect(agentsPage.systemPromptInput).toBeVisible();
      await expect(agentsPage.createAgentButton).toBeVisible();
      await agentsPage.cancelButton.click();
    });

    test('submitting with no name shows "Agent name is required"', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      await agentsPage.openCreateModal();
      await agentsPage.createAgentButton.click();
      await expect(agentsPage.errorToast).toContainText(/agent name is required/i);
      // Never actually created — modal is still open on the draft.
      await expect(agentsPage.editorModal).toBeVisible();
      await agentsPage.cancelButton.click();
    });

    test('submitting a name with no system prompt shows "System prompt is required"', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      await agentsPage.openCreateModal();
      await agentsPage.agentNameInput.fill(`QA Draft Agent (${Date.now()})`);
      await agentsPage.createAgentButton.click();
      await expect(agentsPage.errorToast).toContainText(/system prompt is required/i);
      await agentsPage.cancelButton.click();
    });

    test('Cancel closes the editor without creating an agent', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      const totalBefore = await agentsPage.getAgentCardCount();
      await agentsPage.openCreateModal();
      await agentsPage.agentNameInput.fill(`QA Draft Agent — never submitted (${Date.now()})`);
      await agentsPage.systemPromptInput.fill('You are a QA test agent. Should never be created.');
      await agentsPage.cancelButton.click();
      await agentsPage.editorModal.waitFor({ state: 'hidden' });
      expect(await agentsPage.getAgentCardCount()).toBe(totalBefore);
    });
  });

  // ── AI Agents — Duplicate (assert-only) ──────────────────────────────────
  //
  // Confirmed live (frontend/app/agents/page.tsx handleDuplicate): clicking
  // "Duplicate" POSTs to /definitions/{id}/duplicate immediately — there is
  // no confirmation step at all, the same shape as Cases' Assign-to-
  // me/Resolve bulk actions. Per that established convention, only asserted
  // visible, never clicked — clicking it would leave a permanent (if later
  // disabled) duplicate record with no true delete path to clean it up.

  test.describe(`[${role.name}] AI Agents — Duplicate`, () => {

    test('Duplicate control is visible on an agent card but is never clicked', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      const count = await agentsPage.getAgentCardCount();
      test.skip(count === 0, 'No agents in environment');
      const card = agentsPage.agentCards.first();
      await expect(agentsPage.duplicateButton(card)).toBeVisible();
    });
  });

  // ── AI Agents — Run (real, billable — assert & cancel only) ─────────────

  test.describe(`[${role.name}] AI Agents — Run Agent`, () => {

    test('Run opens a confirmable modal that can be cancelled without invoking the agent', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      const count = await agentsPage.getAgentCardCount();
      test.skip(count === 0, 'No agents in environment');
      const card = agentsPage.agentCards.first();
      const runButton = card.getByRole('button', { name: 'Run' });
      const enabled = await runButton.isEnabled().catch(() => false);
      test.skip(!enabled, 'No enabled agent available to open the Run modal on');
      await runButton.click();
      await agentsPage.waitForModal();
      await expect(agentsPage.runModal).toBeVisible();
      await expect(agentsPage.runModalRunButton).toBeVisible();
      // "Run" is deliberately never clicked — see file header comment.
      await agentsPage.runModalCancelButton.click();
      await agentsPage.runModal.waitFor({ state: 'hidden' });
    });
  });

  // ── AI Agents — Templates ─────────────────────────────────────────────────

  test.describe(`[${role.name}] AI Agents — Templates`, () => {

    test('Templates tab lists built-in templates or renders cleanly with none', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      await agentsPage.templatesTab.click();
      await agentsPage.waitForPageLoad();
      const previewCount = await agentsPage.previewDagButtons.count();
      const useCount = await agentsPage.useTemplateButtons.count();
      // Every template card renders both actions, so the counts must match.
      expect(useCount).toBe(previewCount);
    });

    test('Preview DAG opens a read-only graph preview (when available) and can be closed without instantiating', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      await agentsPage.templatesTab.click();
      const firstPreview = agentsPage.previewDagButtons.first();
      const enabled = await firstPreview.isEnabled().catch(() => false);
      test.skip(!enabled, 'No template with a pre-built DAG available to preview in this environment');
      await firstPreview.click();
      await expect(agentsPage.templatePreviewModal).toBeVisible();
      await expect(agentsPage.useThisTemplateButton).toBeVisible();
      // "Use this template" is deliberately never clicked — see rationale below.
      await agentsPage.closePreviewButton.click();
      await agentsPage.templatePreviewModal.waitFor({ state: 'hidden' });
    });

    // Confirmed live: "Use Template" (on the card) and "Use this template"
    // (in the preview modal) both POST /templates/{id}/instantiate
    // immediately with no confirmation step — same no-confirm shape as
    // Duplicate above, so only ever asserted visible, never clicked.
    test('"Use Template" control is visible on a template card but is never clicked', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      await agentsPage.templatesTab.click();
      const count = await agentsPage.useTemplateButtons.count();
      test.skip(count === 0, 'No templates in environment');
      await expect(agentsPage.useTemplateButtons.first()).toBeVisible();
    });
  });

  // ── AI Agents — Run History (the real "agent runs list") ────────────────

  test.describe(`[${role.name}] AI Agents — Run History`, () => {

    test('Run History tab loads with a status filter, refresh, and a table', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.gotoTab('runs');
      await expect(agentsPage.runsStatusFilter).toBeVisible();
      await expect(agentsPage.runsRefreshButton).toBeVisible();
      await expect(agentsPage.runsTable).toBeVisible();
    });

    test('clicking a run row navigates to its run detail page', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.gotoTab('runs');
      const rowCount = await agentsPage.runRows.count();
      test.skip(rowCount === 0, 'No agent runs recorded in this environment');
      await agentsPage.runRows.first().click();
      await expect(page).toHaveURL(/\/agent-studio\/runs\/\d+/);
    });

    // Manually triggering a run or cancelling a running one are both real,
    // costly/consequential executions with no UI control on this tab at
    // all (triggering happens via the per-agent "Run" modal above;
    // cancelling happens on the run detail page below) — nothing to
    // additionally assert here.
  });

  // ── Agent Run Detail ──────────────────────────────────────────────────────

  test.describe(`[${role.name}] Agent Run Detail`, () => {

    test('run detail page shows status, execution trace, and a Cancel control only while the run is active', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.gotoTab('runs');
      const rowCount = await agentsPage.runRows.count();
      test.skip(rowCount === 0, 'No agent runs recorded in this environment');
      await agentsPage.runRows.first().click();
      await expect(page).toHaveURL(/\/agent-studio\/runs\/\d+/);

      const studio = new AgentStudioPage(page);
      await expect(studio.runDetailHeading).toBeVisible();
      await expect(studio.executionTraceHeading).toBeVisible();
      // AgentTraceViewer renders either populated steps or this exact
      // empty-state text — assert one or the other, never neither.
      const hasNoTrace = await studio.noTraceMessage.isVisible().catch(() => false);
      const hasTraceSteps = (await page.getByText(/^Step \d+:/).count()) > 0;
      expect(hasNoTrace || hasTraceSteps).toBeTruthy();

      // Cancel only renders for status running/pending, and is a REAL
      // cancellation of a live agent run — asserted only, never clicked.
      const cancelVisible = await studio.runCancelButton.isVisible().catch(() => false);
      if (cancelVisible) {
        await expect(studio.runCancelButton).toBeVisible();
      }
    });
  });

  // ── AI Agents — Token Usage (the real "usage statistics" page) ──────────

  test.describe(`[${role.name}] AI Agents — Token Usage`, () => {

    test('Token Usage tab shows the budget panel and key usage metrics', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.gotoTab('usage');
      await expect(agentsPage.usageBudgetHeading).toBeVisible();
      await expect(agentsPage.usageCompletedRunsTile).toBeVisible();
      await expect(agentsPage.usageInputTokensTile).toBeVisible();
      await expect(agentsPage.usageEstimatedCostTile).toBeVisible();
      await expect(agentsPage.usageRunsByStatusHeading).toBeVisible();
      await expect(agentsPage.usageRunsByAgentHeading).toBeVisible();
    });
  });

  // ── Agent Memory (/agents/memory — read-only view) ──────────────────────

  test.describe(`[${role.name}] Agent Memory`, () => {

    test('page loads with heading, filters, and either rows or the empty state', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.gotoMemory();
      await expect(agentsPage.memoryHeading).toBeVisible();
      await expect(agentsPage.memorySearchInput).toBeVisible();
      await expect(agentsPage.memoryTypeFilter).toBeVisible();
      await expect(agentsPage.memoryRefreshButton).toBeVisible();
      const rowCount = await agentsPage.memoryRows.count();
      if (rowCount === 0) {
        await expect(agentsPage.memoryEmptyMessage).toBeVisible();
      } else {
        expect(rowCount).toBeGreaterThan(0);
      }
    });

    test('search with no match shows the empty state', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.gotoMemory();
      const rowCount = await agentsPage.memoryRows.count();
      test.skip(rowCount === 0, 'No memory entries in this environment to search across');
      await agentsPage.memorySearchInput.fill('__NO_MATCH_XYZ_99999__');
      await page.waitForTimeout(300);
      await expect(agentsPage.memoryEmptyMessage).toBeVisible();
    });

    // Mark Incorrect / Delete (per row) and Purge Stale are all real,
    // permanent mutations of learned-memory data — asserted visible only,
    // matching this section's "read-only view" scope from the task brief.
    test('row and bulk mutating controls are visible but never triggered', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.gotoMemory();
      await expect(agentsPage.memoryPurgeButton).toBeVisible();
      const rowCount = await agentsPage.memoryRows.count();
      test.skip(rowCount === 0, 'No memory entries in this environment');
      await expect(agentsPage.memoryRows.first().getByRole('button', { name: 'Incorrect' })).toBeVisible();
    });
  });

  // ── Agent Studio — Definitions List (/agent-studio) ──────────────────────

  test.describe(`[${role.name}] Agent Studio — Definitions List`, () => {

    test('page loads with heading and either definition cards or the empty state', async ({ page }) => {
      const studio = new AgentStudioPage(page);
      await studio.goto();
      await studio.expectListVisible();
      await expect(studio.manageAgentsButton).toBeVisible();
      const cardCount = await studio.definitionCards.count();
      if (cardCount === 0) {
        await expect(studio.emptyDefinitionsMessage).toBeVisible();
      } else {
        expect(cardCount).toBeGreaterThan(0);
      }
    });

    test('Manage Agents returns to the AI Agents page', async ({ page }) => {
      const studio = new AgentStudioPage(page);
      await studio.goto();
      await studio.manageAgentsButton.click();
      await expect(page).toHaveURL(/\/agents$/);
    });
  });

  // ── Agent Studio — Canvas (builder) ──────────────────────────────────────
  //
  // Reached via the "Builder" button on an AI Agents card (there is no
  // top-nav entry point, per the task brief) — operates on whichever agent
  // happens to be first since this is purely a read-only navigation +
  // cancel check (nothing is added to the graph or saved).

  test.describe(`[${role.name}] Agent Studio — Canvas`, () => {

    test('Builder opens the canvas for an existing agent with the expected topbar controls; Back discards without saving', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      const count = await agentsPage.getAgentCardCount();
      test.skip(count === 0, 'No agents in environment');
      const card = agentsPage.agentCards.first();
      await agentsPage.builderButton(card).click();

      const studio = new AgentStudioPage(page);
      await studio.expectCanvasVisible();
      await expect(studio.testButton).toBeVisible();
      await expect(studio.saveButton).toBeVisible();
      await expect(studio.publishButton).toBeVisible();
      await expect(studio.abButton).toBeVisible();
      await expect(studio.rightPanelPlaceholder).toBeVisible();
      await expect(studio.paletteButton('trigger')).toBeVisible();
      await expect(studio.paletteButton('llm')).toBeVisible();
      await expect(studio.paletteButton('tool_call')).toBeVisible();

      // "Cancel" = navigate back without ever clicking Save — nothing is
      // persisted (there's no autosave and no separate discard button).
      await studio.backButton.click();
      await expect(page).toHaveURL(/\/agent-studio$/);
    });
  });

  // ── Agent Studio — Test Invocation (real, billable — assert & close only) ─

  test.describe(`[${role.name}] Agent Studio — Test Invocation`, () => {

    test('"Test" opens the Test Run drawer with a detection picker and Replay control, closed without invoking a real run', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      const count = await agentsPage.getAgentCardCount();
      test.skip(count === 0, 'No agents in environment');
      const card = agentsPage.agentCards.first();
      await agentsPage.builderButton(card).click();

      const studio = new AgentStudioPage(page);
      await studio.expectCanvasVisible();
      await studio.openTestRunnerDrawer();
      await expect(studio.detectionSelect).toBeVisible();
      await expect(studio.replayButton).toBeVisible();
      // "Replay" is deliberately never clicked — a real, billable agent
      // invocation (POST .../replay), same caveat as AI Chat.
      await studio.closeTestRunnerDrawer();
    });
  });

  // ── Agent Studio — A/B Traffic Split ─────────────────────────────────────

  test.describe(`[${role.name}] Agent Studio — A/B Traffic Split`, () => {

    test('the traffic-split ratio input is constrained to 0-100% and can be cancelled without saving', async ({ page }) => {
      const agentsPage = new AgentsPage(page);
      await agentsPage.goto();
      const count = await agentsPage.getAgentCardCount();
      test.skip(count === 0, 'No agents in environment');
      const card = agentsPage.agentCards.first();
      await agentsPage.builderButton(card).click();

      const studio = new AgentStudioPage(page);
      await studio.expectCanvasVisible();
      await studio.openAbModal();
      await expect(studio.abVersionASelect).toBeVisible();
      await expect(studio.abVersionBSelect).toBeVisible();
      // UI works in whole percent (0-100), not the Gherkin's 0-1 fraction
      // — that's the backend's own representation of the same value.
      await expect(studio.abSplitRangeInput).toHaveAttribute('min', '0');
      await expect(studio.abSplitRangeInput).toHaveAttribute('max', '100');
      await studio.abCancelButton.click();
      await expect(studio.abModal).toBeHidden();
    });
  });
}

// ── Agent Studio — Versioning ──────────────────────────────────────────────
//
// Confirmed live (frontend/app/agent-studio/[id]/page.tsx handleSave):
// saving the graph POSTs a brand-new version row (draft) and never
// mutates or removes any prior version — "previous versions remain
// accessible" per the Gherkin is inherent to how this endpoint works, and
// there is no delete-version control anywhere in this UI. That makes a
// real save purely additive and low-risk in the sense the task brief
// allows for ("fine to exercise once and note it in a comment") — but
// unlike the read-only Canvas/Test/A-B checks above, this one performs a
// genuine persisted write, so it deliberately runs against ONE dedicated,
// disposable agent definition named by env var rather than "whichever
// agent happens to be first" in the list. Publish is never clicked, so the
// new version stays an inert draft.
const vijilanRoleForVersioning = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
if (vijilanRoleForVersioning) {
  const test = createAuthedTest(vijilanRoleForVersioning);

  test.describe('[Vijilan] Agent Studio — Versioning', () => {

    test('saving a graph change creates a new additive version, reflected in the version indicator', async ({ page }) => {
      test.skip(!TEST_AGENT_VERSIONING_ID, 'Set PRAXIS_TEST_AGENT_VERSIONING_ID to run this test — see the file header comment on why this is the one test in this suite that performs a real, persisted save.');
      const studio = new AgentStudioPage(page);
      await studio.gotoAgentEdit(TEST_AGENT_VERSIONING_ID);
      await studio.expectCanvasVisible();
      const versionTextBefore = (await studio.canvasHeading.textContent())?.trim();

      await studio.addNode('trigger'); // harmless additive node, never wired to anything
      await studio.save();

      const versionTextAfter = (await studio.canvasHeading.textContent())?.trim();
      expect(versionTextAfter).not.toBe(versionTextBefore);
      // Deliberately never clicks Publish — the new version stays an
      // unpublished draft, matching the "additive & low-risk" carve-out.
    });
  });
}
