// @ts-check
/**
 * Barrel export — import any POM from a single entry point.
 *
 * Usage in a spec file:
 *   import { LoginPage, MissionControlPage, CasesPage } from '../playwright/pages/index.js';
 */

// ── Foundation ───────────────────────────────────────────────────────────────
export { BasePage }             from './BasePage.js';
export { AppShellPage }         from './AppShellPage.js';

// ── Auth & User ───────────────────────────────────────────────────────────────
export { LoginPage }            from './LoginPage.js';
export { ProfilePage }          from './ProfilePage.js';
export { OnboardingPage }       from './OnboardingPage.js';

// ── Public Portal (token-gated, unauthenticated) ────────────────────────────
export { PortalTokenPage }      from './PortalTokenPage.js';

// ── Respond ───────────────────────────────────────────────────────────────────
export { MissionControlPage }   from './MissionControlPage.js';
export { DashboardPage }        from './DashboardPage.js';
export { DetectionsPage }       from './DetectionsPage.js';
export { DetectionDetailPage }  from './DetectionDetailPage.js';
export { DetectionGroupsPage }  from './DetectionGroupsPage.js';
export { CasesPage }            from './CasesPage.js';
export { CaseDetailPage }       from './CaseDetailPage.js';
export { NewCasePage }          from './NewCasePage.js';
export { QueuePage }            from './QueuePage.js';
export { ApprovalsPage }        from './ApprovalsPage.js';

// ── Investigate ───────────────────────────────────────────────────────────────
export { ThreatHuntingPage }    from './ThreatHuntingPage.js';
export { EntitiesPage }         from './EntitiesPage.js';
export { ThreatIntelPage }      from './ThreatIntelPage.js';
export { ChatPage }             from './ChatPage.js';

// ── Automate ─────────────────────────────────────────────────────────────────
export { AgentsPage }           from './AgentsPage.js';
export { AgentStudioPage }      from './AgentStudioPage.js';
export { WorkflowsPage }        from './WorkflowsPage.js';
export { AbilitiesPage }        from './AbilitiesPage.js';
export { PlaybooksPage }        from './PlaybooksPage.js';

// ── Insights & KPIs ───────────────────────────────────────────────────────────
export { MitreCoveragePage }    from './MitreCoveragePage.js';
export { AiCostPage }           from './AiCostPage.js';
export { ObservabilityPage }    from './ObservabilityPage.js';
export { CompliancePage }       from './CompliancePage.js';
export { EvidencePage }         from './EvidencePage.js';
export { InternalNotesPage }    from './InternalNotesPage.js';

// ── Admin — Detection Engineering ─────────────────────────────────────────────
export { DetectionRulesPage }   from './DetectionRulesPage.js';
export { SuppressionRulesPage } from './SuppressionRulesPage.js';

// ── Admin — Tenant Management ─────────────────────────────────────────────────
export { AdminPage }            from './AdminPage.js';
export { MsspPortfolioPage }    from './MsspPortfolioPage.js';
export { BrandingPage }         from './BrandingPage.js';
export { IamPage }              from './IamPage.js';
// /admin/customer-health currently redirects to /admin/iam in the real
// frontend (no dedicated UI yet) — see CustomerHealthPage.js for details.
export { CustomerHealthPage }   from './CustomerHealthPage.js';

// ── Admin — Operations ────────────────────────────────────────────────────────
export { IntegrationsPage }     from './IntegrationsPage.js';
export { IngestionSourcesPage } from './IngestionSourcesPage.js';
export { ParsersPage }          from './ParsersPage.js';
export { IngestionDlqPage }     from './IngestionDlqPage.js';
export { AgentControlPlanePage }from './AgentControlPlanePage.js';

// ── Admin — Policies ─────────────────────────────────────────────────────────
export { SlaPage }              from './SlaPage.js';
export { AutonomyPage }         from './AutonomyPage.js';
export { CaseGovernancePage }   from './CaseGovernancePage.js';
export { AiBudgetPage }         from './AiBudgetPage.js';
export { AiConfigPage }         from './AiConfigPage.js';

// ── Admin — Platform ─────────────────────────────────────────────────────────
export { WebhooksPage }         from './WebhooksPage.js';
export { ApiKeysPage }          from './ApiKeysPage.js';
export { AuditLogPage }         from './AuditLogPage.js';
export { EmailConfigPage }      from './EmailConfigPage.js';

// ── Onboarding & Portal bridge ───────────────────────────────────────────────
export { CommunicationPlanPage } from './CommunicationPlanPage.js';
export { ApiSettingsPage }       from './ApiSettingsPage.js';
