// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * CaseDetailPage — /cases/[id]
 * The "Case Cinema" layout: header, action toolbar, SLA strip, 7 tabs
 * (Narrative/Timeline/Graph/Evidence/Agent Trace/Response/Audit), left
 * Kill Chain rail, right SOC Guidance rail, and an "Ask Praxis" popup.
 *
 * Cross-checked against frontend/app/cases/[id]/page.tsx and
 * components/cases/cinema/**. Several getters below differ from a first
 * pass written against a generic "detail page" convention — the real Case
 * Cinema has no semantic <h1>/heading anywhere on the page (the title is a
 * styled <div>, same PageShell-less pattern as the Cases list), and the
 * action toolbar's real buttons are Change Status / Run agent / Assign /
 * Escalate to Partner / Escalate to Customer / Portal link — there is no
 * "Resolve" or "Close" button on the *detail* page (those only exist as
 * bulk actions on the Cases list; status changes here go through "Change
 * Status").
 */
export class CaseDetailPage extends BasePage {
  constructor(page) {
    super(page);
  }

  // ── Header (CaseHeader.tsx) ──────────────────────────────────────────────
  // The <header> rendered by CaseHeader is the first <header> element on the
  // page (other tabs render their own <header> tags, but only once their tab
  // is active) — a stable anchor for "the case has loaded" checks.
  get caseHeader()       { return this.page.locator('header').first(); }
  // SeverityChip and StatusPulse both render role="status"; SeverityChip is
  // first in DOM order, StatusPulse (case status) is second.
  get severityBadge()    { return this.caseHeader.getByRole('status').first(); }
  get statusTag()        { return this.caseHeader.getByRole('status').nth(1); }
  get slaStrip()         { return this.page.getByText('Case SLA', { exact: true }); }
  get assigneeLabel()    { return this.page.locator('[aria-label="Assignee"]'); }

  // ── Action toolbar (CaseActions.tsx) ─────────────────────────────────────

  get changeStatusButton()       { return this.page.getByRole('button', { name: /change status/i }); }
  get runAgentButton()           { return this.page.getByTestId('case-run-agent'); }
  get assignButton()             { return this.page.getByTestId('case-assign-btn'); }
  get escalateToPartnerButton()  { return this.page.getByTestId('case-escalate-partner'); }
  get escalateToCustomerButton() { return this.page.getByTestId('case-escalate-customer'); }
  get portalLinkButton()         { return this.page.getByRole('button', { name: /portal link/i }); }

  // Generic modal chrome shared by every action above (Change Status /
  // Run agent / Assign / Escalate / Portal link are all plain AntD <Modal>s).
  get modal()          { return this.page.locator('.ant-modal'); }
  get modalOkBtn()     { return this.modal.locator('.ant-modal-footer .ant-btn-primary'); }
  get modalCancelBtn() { return this.modal.locator('.ant-modal-footer .ant-btn:not(.ant-btn-primary)'); }

  // Modal-specific inner controls (data-testid, confirmed live in CaseActions.tsx)
  get runAgentSelect()     { return this.page.getByTestId('run-agent-select'); }
  get assignUserSelect()   { return this.page.getByTestId('assign-user-select'); }
  get escalateReasonInput(){ return this.page.getByTestId('escalate-reason'); }

  // ── Tabs (aria-label="Case Cinema tabs") — confirmed live, matches ───────

  get tabList()          { return this.page.locator('[aria-label="Case Cinema tabs"]'); }
  get tabNarrative()     { return this.page.getByRole('tab', { name: /narrative/i }); }
  get tabTimeline()      { return this.page.getByRole('tab', { name: /timeline/i }); }
  get tabGraph()         { return this.page.getByRole('tab', { name: /graph/i }); }
  get tabEvidence()      { return this.page.getByRole('tab', { name: /evidence/i }); }
  get tabAgentTrace()    { return this.page.getByRole('tab', { name: /agent trace/i }); }
  get tabResponse()      { return this.page.getByRole('tab', { name: /response/i }); }
  get tabAudit()         { return this.page.getByRole('tab', { name: /audit/i }); }

  // ── Timeline tab — comments (TimelineTab.tsx) ────────────────────────────
  // NOTE: there is no internal/customer-visible toggle in this compose box —
  // it always posts `is_internal: false` ("Add Public Comment"). Authoring
  // an internal-only comment isn't exposed anywhere in this UI.
  get commentInput()        { return this.page.getByPlaceholder(/add a public note to the case timeline/i); }
  get commentSubmitButton() { return this.page.getByRole('button', { name: /^post$/i }); }

  // ── Narrative tab — AI summary (NarrativeBlock.tsx) ──────────────────────
  // Only rendered once a summary already exists; a case with no summary yet
  // shows "No AI analysis yet" instead and has no button at all.
  get regenerateSummaryButton() { return this.page.getByRole('button', { name: /regenerate narrative/i }); }
  get noSummaryYetMessage()     { return this.page.getByText(/no ai analysis yet/i); }

  // ── Evidence tab (EvidenceTab.tsx) ───────────────────────────────────────
  // No manual "add observable" UI exists — observables are read-only here
  // (auto-extracted from linked detections); the only mutating control is a
  // file upload ("Attach Evidence File").
  get attachEvidenceFileButton() { return this.page.getByRole('button', { name: /attach evidence file/i }); }
  get observableTypeFilter()     { return this.page.getByLabel(/filter observables by type/i); }

  // ── Response tab (ResponseTab.tsx) ───────────────────────────────────────
  get proposedActionsHeading()  { return this.page.getByText('Proposed Actions', { exact: true }); }
  get blastRadiusHeading()      { return this.page.getByText('Blast Radius', { exact: true }); }
  get pendingApprovalsStrip()   { return this.page.getByTestId('hitl-pending-strip'); }
  get goToApprovalsQueueButton(){ return this.page.getByTestId('hitl-go-to-queue'); }

  // ── Kill Chain rail (KillChainRail.tsx) ──────────────────────────────────
  get killChainRail()    { return this.page.locator('[aria-label="Kill chain rail"]'); }

  // ── Right rail — SOC Guidance (InternalNotesRail.tsx) ────────────────────
  // Read-only guidance notes authored by admins — NOT a place to add
  // per-case internal notes (despite the file/class name). Only visible to
  // platform/organization-scoped users; other roles see a restricted message
  // instead, but the rail container itself always renders.
  get socGuidanceRail() { return this.page.getByText('SOC Guidance', { exact: true }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto(id) {
    await this.page.goto(`/cases/${id}`);
    await this.caseHeader.waitFor({ state: 'visible' });
  }

  async waitForLoaded() {
    await this.caseHeader.waitFor({ state: 'visible' });
  }

  async switchTab(tabLocator) {
    await tabLocator.click();
    await this.waitForPageLoad();
  }

  async openNarrativeTab()  { await this.switchTab(this.tabNarrative); }
  async openTimelineTab()   { await this.switchTab(this.tabTimeline); }
  async openGraphTab()      { await this.switchTab(this.tabGraph); }
  async openEvidenceTab()   { await this.switchTab(this.tabEvidence); }
  async openAgentTraceTab() { await this.switchTab(this.tabAgentTrace); }
  async openResponseTab()   { await this.switchTab(this.tabResponse); }
  async openAuditTab()      { await this.switchTab(this.tabAudit); }

  async cancelModal() {
    await this.modalCancelBtn.click();
    await this.modal.waitFor({ state: 'hidden' });
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectCaseDetailVisible() {
    await this.caseHeader.waitFor({ state: 'visible' });
  }

  async expectTabVisible(tabLocator) {
    await tabLocator.waitFor({ state: 'visible' });
  }

  async expectTabActive(tabLocator) {
    await expect(tabLocator).toHaveAttribute('aria-selected', 'true');
  }

  async expectKillChainRailVisible() {
    await this.killChainRail.waitFor({ state: 'visible' });
  }

  /**
   * A case id that doesn't exist (or that the current role can't access)
   * never reaches the header/tabs — apiGet's catch fires
   * message.error("Failed to load case") and the page is stuck on its
   * loading Spin forever (confirmed against app/cases/[id]/page.tsx: the
   * `loading || !caseData` guard has no error branch).
   */
  async expectLoadError() {
    await expect(this.errorToast).toContainText(/failed to load case/i);
  }
}
