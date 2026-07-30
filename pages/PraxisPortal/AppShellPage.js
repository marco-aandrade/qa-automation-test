// @ts-check
import { BasePage } from './BasePage.js';

/**
 * AppShellPage — sidebar navigation and top-bar elements shared across
 * the entire authenticated shell. Use this to drive sidebar clicks,
 * global search, and top-bar controls.
 */
export class AppShellPage extends BasePage {
  constructor(page) {
    super(page);
  }

  // ── Sidebar nav groups ───────────────────────────────────────────────────

  get sidebar() {
    return this.page.locator('nav, [role="navigation"]').first();
  }

  // Respond group
  get navMissionControl() { return this.page.getByRole('menuitem', { name: /Mission Control/i }); }
  get navDashboard()       { return this.page.getByRole('menuitem', { name: /Dashboard/i }); }
  get navDetections()      { return this.page.getByRole('menuitem', { name: /Detections/i }); }
  get navCases()           { return this.page.getByRole('menuitem', { name: /Cases/i }); }
  get navMyQueue()         { return this.page.getByRole('menuitem', { name: /My Queue/i }); }
  get navApprovals()       { return this.page.getByRole('menuitem', { name: /Approvals/i }); }

  // Investigate group
  get navThreatHunting()   { return this.page.getByRole('menuitem', { name: /Threat Hunting/i }); }
  get navEntities()        { return this.page.getByRole('menuitem', { name: /Entities/i }); }
  get navThreatIntel()     { return this.page.getByRole('menuitem', { name: /Threat Intel/i }); }
  get navChat()            { return this.page.getByRole('menuitem', { name: /AI Chat/i }); }

  // Automate group
  get navAgents()          { return this.page.getByRole('menuitem', { name: /AI Agents/i }); }
  get navWorkflows()       { return this.page.getByRole('menuitem', { name: /Workflows/i }); }

  // Insights & KPIs group
  get navReports()         { return this.page.getByRole('menuitem', { name: /Reports/i }); }
  get navMitreCoverage()   { return this.page.getByRole('menuitem', { name: /MITRE Coverage/i }); }
  get navAiCost()          { return this.page.getByRole('menuitem', { name: /AI Cost/i }); }
  get navObservability()   { return this.page.getByRole('menuitem', { name: /Observability/i }); }
  get navCompliance()      { return this.page.getByRole('menuitem', { name: /Compliance/i }); }

  // Admin submenu
  get navAdmin()           { return this.page.getByRole('menuitem', { name: /Admin/i }); }
  get navIam()             { return this.page.getByRole('menuitem', { name: /Identity.*Access|IAM/i }); }
  get navIntegrations()    { return this.page.getByRole('menuitem', { name: /Integrations/i }); }
  get navAbilities()       { return this.page.getByRole('menuitem', { name: /Abilities/i }); }
  get navIngestionSources(){ return this.page.getByRole('menuitem', { name: /Ingestion Sources/i }); }
  get navParsers()         { return this.page.getByRole('menuitem', { name: /Parser Catalog/i }); }
  get navIngestionDlq()    { return this.page.getByRole('menuitem', { name: /Ingestion DLQ/i }); }
  get navAgentControlPlane(){ return this.page.getByRole('menuitem', { name: /Agent Control Plane/i }); }
  get navInternalNotes()   { return this.page.getByRole('menuitem', { name: /SOC Guidance|Internal Notes/i }); }
  get navSla()             { return this.page.getByRole('menuitem', { name: /SLA/i }); }
  get navAutonomy()        { return this.page.getByRole('menuitem', { name: /Autonomy/i }); }
  get navCaseGovernance()  { return this.page.getByRole('menuitem', { name: /Case Governance/i }); }
  get navAiBudget()        { return this.page.getByRole('menuitem', { name: /AI Budget/i }); }
  get navAiConfig()        { return this.page.getByRole('menuitem', { name: /AI Config/i }); }
  get navWebhooks()        { return this.page.getByRole('menuitem', { name: /Webhooks/i }); }
  get navEmailConfig()     { return this.page.getByRole('menuitem', { name: /Email Config/i }); }
  get navApiKeys()         { return this.page.getByRole('menuitem', { name: /API Keys/i }); }
  get navAuditLog()        { return this.page.getByRole('menuitem', { name: /Audit Log/i }); }
  get navDetectionRules()  { return this.page.getByRole('menuitem', { name: /Detection Rules/i }); }
  get navSuppressionRules(){ return this.page.getByRole('menuitem', { name: /Suppression Rules/i }); }
  get navMsspPortfolio()   { return this.page.getByRole('menuitem', { name: /MSSP Portfolio/i }); }
  get navBranding()        { return this.page.getByRole('menuitem', { name: /Branding/i }); }
  get navAgentStudio()     { return this.page.getByRole('menuitem', { name: /Agent Studio/i }); }

  // User profile
  get navProfile()         { return this.page.getByRole('menuitem', { name: /Profile/i }); }

  // Top-bar
  get auditLogButton()     { return this.page.getByRole('button', { name: /Audit Log/i }); }
  get notificationBell()   { return this.page.locator('.ant-badge').filter({ has: this.page.locator('[data-testid="approval-count"]') }); }

  // ── Navigation helpers ───────────────────────────────────────────────────

  async navigateTo(navItem) {
    await navItem.click();
    await this.waitForPageLoad();
  }

  async expandAdminMenu() {
    const adminMenu = this.page.getByText('Admin').first();
    const isExpanded = await adminMenu.getAttribute('aria-expanded');
    if (isExpanded !== 'true') {
      await adminMenu.click();
    }
  }

  // ── Keyboard shortcuts ───────────────────────────────────────────────────

  async gotoDetectionsViaShortcut()     { await this.goToViaKeyboard('i'); }
  async gotoQueueViaShortcut()          { await this.goToViaKeyboard('q'); }
  async gotoCasesViaShortcut()          { await this.goToViaKeyboard('c'); }
  async gotoApprovalsViaShortcut()      { await this.goToViaKeyboard('a'); }
  async gotoMissionControlViaShortcut() { await this.goToViaKeyboard('d'); }
  async gotoHuntingViaShortcut()        { await this.goToViaKeyboard('h'); }
  async gotoReportsViaShortcut()        { await this.goToViaKeyboard('r'); }
  async gotoWorkflowsViaShortcut()      { await this.goToViaKeyboard('w'); }
  async gotoEntitiesViaShortcut()       { await this.goToViaKeyboard('e'); }
  async gotoAgentsViaShortcut()         { await this.goToViaKeyboard('g'); }
  async gotoThreatIntelViaShortcut()    { await this.goToViaKeyboard('t'); }
  async gotoAgentStudioViaShortcut()    { await this.goToViaKeyboard('s'); }
}
