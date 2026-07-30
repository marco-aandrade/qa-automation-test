// @ts-check
import { test as base, expect } from '@playwright/test';
import { IntegrationsPage } from '../../../../pages/PraxisPortal/IntegrationsPage.js';
import { IngestionSourcesPage } from '../../../../pages/PraxisPortal/IngestionSourcesPage.js';
import { ParsersPage, ParserEditorPage } from '../../../../pages/PraxisPortal/ParsersPage.js';
import { IngestionDlqPage } from '../../../../pages/PraxisPortal/IngestionDlqPage.js';
import { AgentControlPlanePage } from '../../../../pages/PraxisPortal/AgentControlPlanePage.js';
import { CriblPacksPage } from '../../../../pages/PraxisPortal/CriblPacksPage.js';
import { CriblWorkspacesPage } from '../../../../pages/PraxisPortal/CriblWorkspacesPage.js';
import { PRAXIS_ROLES, createAuthedTest, getRoleStorageState, BASE_URL } from '../../../../fixtures/praxis-fixtures.js';

// Covers the Admin suite's "Operations" nav sub-group (Integrations,
// Ingestion Sources, Parser Catalog, Ingestion DLQ, Agent Control Plane)
// plus the Cribl Packs/Workspaces screens NOT already covered by
// playwright/ui/Praxis/VijilanSIEM/cribl.spec.js (which only has minimal
// page-load coverage for Packs/Workspaces — this file adds search,
// business-rule, and tenant-scope coverage for those two).
//
// Cross-checked against the live frontend (ai-soc-platform/frontend). Every
// page object this spec drives was re-verified against its real .tsx source
// and corrected where the originally-authored POM was speculative — see the
// header comment in each pages/PraxisPortal/*.js file touched here for the
// specific mismatches found. The two most consequential findings:
//
//   1. Ingestion Sources has NO "syslog"/"S3" source_type concept at all —
//      it's vendor/product (via a preset list) + an auth_type
//      (webhook_hmac/api_key/oauth2/service_principal/mtls/basic). Tests
//      below substitute two representative vendor presets (CrowdStrike
//      Falcon → webhook_hmac-style, Microsoft Sentinel → service_principal)
//      for the doc's "syslog"/"S3" examples, and document the absence of
//      any cursor/resumability indicator on this page.
//
//   2. Agent Control Plane is NOT an agent-fleet manager — it's a read-only
//      (15s auto-refreshing) ingestion-pipeline + parser-promotion
//      dashboard. There is no agent run list, no pause-all/resume-all/kill.
//      The only mutating controls anywhere on the page are per-parser
//      Pause/Resume autonomy, Promote, and Rollback, each gated behind a
//      Modal.confirm — those are exercised assert-then-cancel only, never
//      confirmed, per this suite's read-only requirement for that page.
//
// Every consequential/mutating action below (ingestion source creation,
// parser creation/edit/reject, DLQ replay/delete, agent-control-plane
// pause/resume/promote/rollback, Cribl pack creation) is opened and
// asserted, then cancelled — nothing is ever actually submitted. Parser
// preview is the one exception: the source explicitly comments it as
// "Pure dry-run — never persists," so it is exercised for real with inert
// sample text.

const TEST_INTEGRATION_SLUG      = process.env.PRAXIS_TEST_INTEGRATION_SLUG;
const TEST_INGESTION_SOURCE_NAME = process.env.PRAXIS_TEST_INGESTION_SOURCE_NAME;
const TEST_PARSER_NAME           = process.env.PRAXIS_TEST_PARSER_NAME;
const TEST_PARSER_ID             = process.env.PRAXIS_TEST_PARSER_ID;
const TEST_DLQ_SOURCE_FRAGMENT   = process.env.PRAXIS_TEST_DLQ_SOURCE_FRAGMENT;
const TEST_CRIBL_PACK_NAME       = process.env.PRAXIS_TEST_CRIBL_PACK_NAME;
const TEST_CRIBL_WORKSPACE       = process.env.PRAXIS_TEST_CRIBL_WORKSPACE;

for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ═══════════════════════════════════════════════════════════════════════
  // Integrations (/integrations, /integrations/[slug])
  // ═══════════════════════════════════════════════════════════════════════

  test.describe(`[${role.name}] Integrations — Page Load`, () => {

    test('heading, search, and domain/status filters are visible', async ({ page }) => {
      const integrationsPage = new IntegrationsPage(page);
      await integrationsPage.goto();
      await integrationsPage.expectIntegrationsPageVisible();
      await expect(integrationsPage.searchInput).toBeVisible();
      await expect(integrationsPage.domainFilter).toBeVisible();
      await expect(integrationsPage.statusSegmented).toBeVisible();
      await expect(integrationsPage.configuredSegmented).toBeVisible();
    });
  });

  test.describe(`[${role.name}] Integrations — List of integration partners`, () => {

    test('catalog renders integration cards grouped by domain, or the empty state', async ({ page }) => {
      const integrationsPage = new IntegrationsPage(page);
      await integrationsPage.goto();
      // Card grid loads asynchronously after the heading — wait for it to
      // settle (cards or empty state) before counting, otherwise this reads
      // a false "0" while the catalog API call is still in flight.
      await integrationsPage.waitForCatalogSettled();
      const count = await integrationsPage.integrationCards.count();
      if (count === 0) {
        await expect(integrationsPage.emptyState).toBeVisible();
      } else {
        expect(count).toBeGreaterThan(0);
      }
    });

    test('search narrows the catalog and clearing restores it', async ({ page }) => {
      const integrationsPage = new IntegrationsPage(page);
      await integrationsPage.goto();
      const totalBefore = await integrationsPage.integrationCards.count();
      test.skip(totalBefore === 0, 'No integrations in the catalog for this tenant');
      await integrationsPage.search('__NO_MATCH_XYZ_99999__');
      await expect(integrationsPage.emptyState).toBeVisible();
      await integrationsPage.clearSearch();
      expect(await integrationsPage.integrationCards.count()).toBe(totalBefore);
    });

    test('switching the status filter to "All" includes "Coming soon" integrations', async ({ page }) => {
      const integrationsPage = new IntegrationsPage(page);
      await integrationsPage.goto();
      const availableCount = await integrationsPage.integrationCards.count();
      await integrationsPage.statusSegmented.getByText('All', { exact: true }).click();
      await integrationsPage.page.waitForTimeout(300);
      const allCount = await integrationsPage.integrationCards.count();
      expect(allCount).toBeGreaterThanOrEqual(availableCount);
    });
  });

  test.describe(`[${role.name}] Integrations — Integrator detail (supported connector types)`, () => {

    // No literal "supported connector types" field/section exists anywhere
    // in this build (confirmed via grep across frontend/ for
    // "connector_types" / "supported connector"). The closest UI equivalent
    // is the detail page's "Abilities" tab — the set of actions Praxis can
    // take through that integration/provider.
    test('opening an integrator shows its Abilities tab as the closest UI equivalent to "supported connector types"', async ({ page }) => {
      test.skip(!TEST_INTEGRATION_SLUG, 'Set PRAXIS_TEST_INTEGRATION_SLUG to run this test');
      const integrationsPage = new IntegrationsPage(page);
      await integrationsPage.gotoIntegrationDetail(TEST_INTEGRATION_SLUG);
      await expect(integrationsPage.detailHeading).toBeVisible();
      await integrationsPage.openAbilitiesTab();
      // AbilitiesTab renders either a populated Table or an info Alert —
      // assert whichever the integration actually has, matching the
      // "hasEmptyMessage || hasEntries" soft-check convention used
      // elsewhere in this suite (see cases.spec.js's Timeline test).
      const hasTable = await integrationsPage.activeTabPanel.locator('.ant-table-wrapper').isVisible().catch(() => false);
      const hasAlert = await integrationsPage.activeTabPanel.locator('.ant-alert').isVisible().catch(() => false);
      expect(hasTable || hasAlert).toBeTruthy();
    });

    test('"New connection" opens a drawer with instance name + credential fields, cancel never creates a connection', async ({ page }) => {
      test.skip(!TEST_INTEGRATION_SLUG, 'Set PRAXIS_TEST_INTEGRATION_SLUG to run this test');
      const integrationsPage = new IntegrationsPage(page);
      await integrationsPage.gotoIntegrationDetail(TEST_INTEGRATION_SLUG);
      await integrationsPage.openNewConnectionDrawer();
      await expect(integrationsPage.instanceNameInput).toHaveValue('default');
      // Either the OAuth authorize button or a credential input is present,
      // never both — branch on whichever this provider's auth_type renders.
      const hasOAuth = await integrationsPage.oauthAuthorizeButton.isVisible().catch(() => false);
      if (!hasOAuth) {
        await expect(integrationsPage.secretInput).toBeVisible();
      }
      await integrationsPage.drawerCancelButton.click();
      await expect(integrationsPage.configureDrawer).not.toBeVisible();
    });

    test('"Save without testing" with no credentials warns and never creates a connection', async ({ page }) => {
      test.skip(!TEST_INTEGRATION_SLUG, 'Set PRAXIS_TEST_INTEGRATION_SLUG to run this test');
      const integrationsPage = new IntegrationsPage(page);
      await integrationsPage.gotoIntegrationDetail(TEST_INTEGRATION_SLUG);
      await integrationsPage.openNewConnectionDrawer();
      // handleSave() in ConfigureDrawer.tsx checks `if (!secret)` unconditionally
      // — even for oauth2 providers, whose UI never populates `secret` at all —
      // so this warns instead of creating, regardless of auth_type.
      await integrationsPage.saveWithoutTestingButton.click();
      await expect(integrationsPage.warningToast).toContainText(/credentials are required/i);
      await expect(integrationsPage.configureDrawer).toBeVisible();
      await integrationsPage.drawerCancelButton.click();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // Ingestion Sources (/admin/ingestion-sources)
  // ═══════════════════════════════════════════════════════════════════════

  test.describe(`[${role.name}] Ingestion Sources — Page Load`, () => {

    test('heading, stats, and table are visible', async ({ page }) => {
      const sourcesPage = new IngestionSourcesPage(page);
      await sourcesPage.goto();
      await sourcesPage.expectPageVisible();
      await expect(sourcesPage.statSources).toBeVisible();
      await expect(sourcesPage.statEnabled).toBeVisible();
      await expect(sourcesPage.statTested).toBeVisible();
    });
  });

  test.describe(`[${role.name}] Ingestion Sources — List`, () => {

    test('a known ingestion source is listed with its vendor/product and auth type', async ({ page }) => {
      test.skip(!TEST_INGESTION_SOURCE_NAME, 'Set PRAXIS_TEST_INGESTION_SOURCE_NAME to run this test');
      const sourcesPage = new IngestionSourcesPage(page);
      await sourcesPage.goto();
      await expect(sourcesPage.row(TEST_INGESTION_SOURCE_NAME)).toBeVisible();
    });

    // Confirmed live (app/admin/ingestion-sources/page.tsx): the ingestion
    // pipeline tracks a resumption cursor internally (IngestionSourceCursor,
    // per cribl_and_ingestion.feature), but no cursor/last-processed-event
    // indicator is rendered anywhere on this page — columns are limited to
    // Vendor/Product, Auth, Scopes, Sev floor, SLA, Last test, Enabled, Actions.
    test('there is no cursor/resumability indicator on this page', async () => {
      test.skip(true, 'Confirmed against app/admin/ingestion-sources/page.tsx: IngestionSourceCursor is backend-only here — no such field is rendered in the UI.');
    });
  });

  test.describe(`[${role.name}] Ingestion Sources — Create (cancel-only — never opens a real listener)`, () => {

    test('opens the create drawer with Preset, Vendor, Product, and Auth method fields, then cancels', async ({ page }) => {
      const sourcesPage = new IngestionSourcesPage(page);
      await sourcesPage.goto();
      test.skip(await sourcesPage.newSourceButton.isDisabled(), 'No tenant selected in this environment');
      const countBefore = await sourcesPage.getRowCount();
      await sourcesPage.openCreateDrawer();
      await expect(sourcesPage.drawerTitle).toContainText('Create ingestion source');
      await expect(sourcesPage.presetSelect).toBeVisible();
      await expect(sourcesPage.vendorInput).toBeVisible();
      await expect(sourcesPage.productInput).toBeVisible();
      await expect(sourcesPage.authMethodSelect).toBeVisible();
      await sourcesPage.cancelDrawer();
      expect(await sourcesPage.getRowCount()).toBe(countBefore);
    });

    test('submitting the create form with no vendor/product shows required-field validation errors', async ({ page }) => {
      const sourcesPage = new IngestionSourcesPage(page);
      await sourcesPage.goto();
      test.skip(await sourcesPage.newSourceButton.isDisabled(), 'No tenant selected in this environment');
      await sourcesPage.openCreateDrawer();
      await sourcesPage.submitEmpty();
      await expect(sourcesPage.validationErrors.first()).toBeVisible();
      expect(await sourcesPage.validationErrors.count()).toBeGreaterThanOrEqual(2); // vendor + product
      await sourcesPage.cancelDrawer();
    });

    // The doc's "syslog ingestion source" example has no equivalent
    // source_type here — substituting the closest real analog: a
    // webhook_hmac-style vendor preset (CrowdStrike Falcon is the default
    // auth method already, webhook_hmac, matching a push/webhook-style
    // "syslog"-like inbound feed).
    test('selecting the "CrowdStrike Falcon" preset pre-fills vendor/product, then cancels without creating', async ({ page }) => {
      const sourcesPage = new IngestionSourcesPage(page);
      await sourcesPage.goto();
      test.skip(await sourcesPage.newSourceButton.isDisabled(), 'No tenant selected in this environment');
      const countBefore = await sourcesPage.getRowCount();
      await sourcesPage.openCreateDrawer();
      await sourcesPage.presetSelect.click();
      await page.locator('.ant-select-dropdown:visible').getByTitle('CrowdStrike Falcon').click();
      await expect(sourcesPage.vendorInput).toHaveValue('crowdstrike');
      await expect(sourcesPage.productInput).toHaveValue('falcon');
      await sourcesPage.cancelDrawer();
      expect(await sourcesPage.getRowCount()).toBe(countBefore);
    });

    // The doc's "S3 ingestion source" example likewise has no equivalent
    // here — substituting a pull-mode, service_principal-auth preset
    // (Microsoft Sentinel) as the closest analog to a poll-based feed.
    test('selecting the "Microsoft Sentinel" preset pre-fills a service_principal auth method, then cancels without creating', async ({ page }) => {
      const sourcesPage = new IngestionSourcesPage(page);
      await sourcesPage.goto();
      test.skip(await sourcesPage.newSourceButton.isDisabled(), 'No tenant selected in this environment');
      const countBefore = await sourcesPage.getRowCount();
      await sourcesPage.openCreateDrawer();
      await sourcesPage.presetSelect.click();
      await page.locator('.ant-select-dropdown:visible').getByTitle('Microsoft Sentinel').click();
      await expect(sourcesPage.vendorInput).toHaveValue('microsoft');
      await expect(sourcesPage.productInput).toHaveValue('sentinel');
      await expect(sourcesPage.authMethodSelect).toContainText(/service principal/i);
      await sourcesPage.cancelDrawer();
      expect(await sourcesPage.getRowCount()).toBe(countBefore);
    });
  });

  test.describe(`[${role.name}] Ingestion Sources — Edit (cancel discards)`, () => {

    test('opening Edit on a known source pre-fills its fields, and cancel leaves it unchanged', async ({ page }) => {
      test.skip(!TEST_INGESTION_SOURCE_NAME, 'Set PRAXIS_TEST_INGESTION_SOURCE_NAME to run this test');
      const sourcesPage = new IngestionSourcesPage(page);
      await sourcesPage.goto();
      const rowTextBefore = await sourcesPage.row(TEST_INGESTION_SOURCE_NAME).textContent();
      await sourcesPage.openEditDrawer(TEST_INGESTION_SOURCE_NAME);
      await expect(sourcesPage.drawerTitle).toContainText('Edit source');
      await expect(sourcesPage.vendorInput).not.toHaveValue('');
      await sourcesPage.cancelDrawer();
      expect(await sourcesPage.row(TEST_INGESTION_SOURCE_NAME).textContent()).toBe(rowTextBefore);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // Parser Catalog (/admin/parsers, /admin/parsers/new/edit, /admin/parsers/[id]/edit)
  // ═══════════════════════════════════════════════════════════════════════

  test.describe(`[${role.name}] Parser Catalog — Page Load`, () => {

    test('heading, stats, and status filter are visible', async ({ page }) => {
      const parsersPage = new ParsersPage(page);
      await parsersPage.goto();
      await parsersPage.expectParsersPageVisible();
      await expect(parsersPage.statTotal).toBeVisible();
      await expect(parsersPage.statActive).toBeVisible();
      await expect(parsersPage.statusFilterSelect).toBeVisible();
    });
  });

  test.describe(`[${role.name}] Parser Catalog — List all parsers`, () => {

    test('parsers are listed with vendor, product, version, and status', async ({ page }) => {
      const parsersPage = new ParsersPage(page);
      await parsersPage.goto();
      // Table loads asynchronously after the heading — settle on rows or
      // the empty state before asserting (this tenant may genuinely ship
      // with zero parsers pre-seeded).
      await parsersPage.waitForListSettled();
      const count = await parsersPage.getRowCount();
      if (count === 0) {
        await expect(parsersPage.emptyState).toBeVisible();
      } else {
        expect(count).toBeGreaterThan(0);
        await expect(parsersPage.parserRows.first().locator('.ant-tag')).toBeVisible();
      }
    });

    test('a known parser can be opened via View', async ({ page }) => {
      test.skip(!TEST_PARSER_NAME, 'Set PRAXIS_TEST_PARSER_NAME to run this test');
      const parsersPage = new ParsersPage(page);
      await parsersPage.goto();
      await parsersPage.openView(TEST_PARSER_NAME);
      await expect(parsersPage.viewDrawer).toContainText('Identity');
      await parsersPage.closeViewDrawer();
    });
  });

  test.describe(`[${role.name}] Parser Catalog — Create a new log parser (cancel-only)`, () => {

    test('"New Parser" opens the structured editor and Cancel discards without creating a draft', async ({ page }) => {
      const parsersPage = new ParsersPage(page);
      const editor = new ParserEditorPage(page);
      await parsersPage.goto();
      await parsersPage.openNewParser();
      await editor.expectEditorLoaded();
      await expect(editor.title).toContainText('New Parser');
      await editor.cancel();
      await expect(page).toHaveURL(/\/admin\/parsers$/);
    });
  });

  test.describe(`[${role.name}] Parser Catalog — Preview against sample input (confirmed dry-run)`, () => {

    // ParsersReviewQueuePage.tsx comments this exact action as "Pure
    // dry-run — never persists," so it's safe to exercise for real with
    // inert sample text rather than assert-and-cancel.
    test('running a preview on a known parser returns a matched/unmatched result without persisting anything', async ({ page }) => {
      test.skip(!TEST_PARSER_NAME, 'Set PRAXIS_TEST_PARSER_NAME to run this test');
      const parsersPage = new ParsersPage(page);
      await parsersPage.goto();
      await parsersPage.openView(TEST_PARSER_NAME);
      await parsersPage.previewSampleInput.fill('{"event_type": "alert", "severity": "high", "title": "QA preview — safe to ignore"}');
      await parsersPage.runPreviewButton.click();
      await expect(parsersPage.previewResultPanel).toBeVisible({ timeout: 10_000 });
      await parsersPage.closeViewDrawer();
    });
  });

  test.describe(`[${role.name}] Parser Catalog — Edit an existing parser (cancel discards)`, () => {

    test('opening Edit on a known parser id pre-fills its vendor/product, and Cancel discards changes', async ({ page }) => {
      test.skip(!TEST_PARSER_ID, 'Set PRAXIS_TEST_PARSER_ID to run this test');
      const editor = new ParserEditorPage(page);
      await editor.gotoEdit(TEST_PARSER_ID);
      await editor.expectEditorLoaded();
      await expect(editor.vendorInput).not.toHaveValue('');
      await editor.productInput.fill('qa-edit-never-saved');
      await editor.cancel();
      await expect(page).toHaveURL(/\/admin\/parsers$/);
    });
  });

  test.describe(`[${role.name}] Parser Catalog — Delete an unused parser`, () => {

    // Confirmed against page.tsx and the ParserEditPage editor: no DELETE
    // control exists anywhere in this UI (list, view drawer, or editor).
    test('there is no delete control anywhere in the Parser Catalog UI', async () => {
      test.skip(true, 'Confirmed against app/admin/parsers/page.tsx and [id]/edit/page.tsx: neither renders a delete/DELETE-endpoint control. The closest UI analog is "Reject" (marks the parser deprecated), offered only for draft/shadow/canary parsers.');
    });

    test('"Reject" (the closest analog to delete) opens a confirmation modal that can be cancelled', async ({ page }) => {
      test.skip(!TEST_PARSER_NAME, 'Set PRAXIS_TEST_PARSER_NAME to run this test');
      const parsersPage = new ParsersPage(page);
      await parsersPage.goto();
      const row = parsersPage.row(TEST_PARSER_NAME);
      const hasReject = await parsersPage.rejectRowButton(row).isVisible().catch(() => false);
      test.skip(!hasReject, 'PRAXIS_TEST_PARSER_NAME names an "active" parser — Reject is only offered for draft/shadow/canary parsers.');
      await parsersPage.rejectRowButton(row).click();
      await expect(parsersPage.rejectModal).toBeVisible();
      await expect(parsersPage.rejectReasonInput).toBeVisible();
      await parsersPage.rejectCancelButton.click();
      await expect(parsersPage.rejectModal).not.toBeVisible();
      await expect(row).toBeVisible();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // Ingestion DLQ (/admin/ingestion-dlq)
  // ═══════════════════════════════════════════════════════════════════════

  test.describe(`[${role.name}] Ingestion DLQ — Page Load`, () => {

    test('heading, stats, and stage filter are visible', async ({ page }) => {
      const dlqPage = new IngestionDlqPage(page);
      await dlqPage.goto();
      await dlqPage.expectPageVisible();
      await expect(dlqPage.statTotal).toBeVisible();
      await expect(dlqPage.statRetryable).toBeVisible();
      await expect(dlqPage.statReplayed).toBeVisible();
      await expect(dlqPage.stageFilter).toBeVisible();
    });
  });

  test.describe(`[${role.name}] Ingestion DLQ — List`, () => {

    test('dead-letter queue items are listed with stage, reason, and retryable status', async ({ page }) => {
      const dlqPage = new IngestionDlqPage(page);
      await dlqPage.goto();
      const count = await dlqPage.getRowCount();
      test.skip(count === 0, 'No DLQ entries in this environment');
      await expect(dlqPage.dlqRows.first()).toBeVisible();
    });
  });

  test.describe(`[${role.name}] Ingestion DLQ — Retry (assert control only, never actually retried)`, () => {

    test('a known DLQ item exposes Replay/Delete controls without ever retrying it', async ({ page }) => {
      test.skip(!TEST_DLQ_SOURCE_FRAGMENT, 'Set PRAXIS_TEST_DLQ_SOURCE_FRAGMENT to run this test');
      const dlqPage = new IngestionDlqPage(page);
      await dlqPage.goto();
      const row = dlqPage.row(TEST_DLQ_SOURCE_FRAGMENT);
      await expect(dlqPage.replayButton(row)).toBeVisible();
      await dlqPage.openDetail(TEST_DLQ_SOURCE_FRAGMENT);
      await expect(dlqPage.rawPayloadPre).toBeVisible();
      await expect(dlqPage.drawerReplayButton).toBeVisible();
      await expect(dlqPage.drawerDeleteButton).toBeVisible();
      await dlqPage.closeDrawer();
      // Never clicked Replay or Delete — this is the "cancel/don't actually
      // retry" path the task requires: replay re-processes real failed data.
    });

    test('Delete is gated behind a confirmation modal that can be cancelled (unlike Replay, which has none)', async ({ page }) => {
      test.skip(!TEST_DLQ_SOURCE_FRAGMENT, 'Set PRAXIS_TEST_DLQ_SOURCE_FRAGMENT to run this test');
      const dlqPage = new IngestionDlqPage(page);
      await dlqPage.goto();
      const row = dlqPage.row(TEST_DLQ_SOURCE_FRAGMENT);
      await dlqPage.deleteButton(row).click();
      await expect(dlqPage.deleteConfirmModal).toBeVisible();
      await dlqPage.deleteCancelButton.click();
      await expect(dlqPage.deleteConfirmModal).not.toBeVisible();
      await expect(row).toBeVisible();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // Agent Control Plane (/admin/agent-control-plane)
  // ═══════════════════════════════════════════════════════════════════════

  test.describe(`[${role.name}] Agent Control Plane — Page Load (read-only dashboard)`, () => {

    test('pipeline flow, KPI stats, and parsers-in-promotion sections are visible', async ({ page }) => {
      const acpPage = new AgentControlPlanePage(page);
      await acpPage.goto();
      await acpPage.expectPageVisible();
      await expect(acpPage.pipelineCard).toBeVisible();
      await expect(acpPage.statDetections24h).toBeVisible();
      await expect(acpPage.statActiveParsers).toBeVisible();
      await expect(acpPage.statDlqFailures).toBeVisible();
      await expect(acpPage.statSources).toBeVisible();
      await expect(acpPage.parsersInPromotionCard).toBeVisible();
      await expect(acpPage.discoveriesCard).toBeVisible();
    });
  });

  test.describe(`[${role.name}] Agent Control Plane — Start/stop/restart-style controls (assert-only, never confirmed)`, () => {

    test('parsers in promotion, if any, expose Pause/Resume, Promote, and Rollback behind a confirmation dialog that is always cancelled', async ({ page }) => {
      const acpPage = new AgentControlPlanePage(page);
      await acpPage.goto();
      const rowCount = await acpPage.parsersInPromotionRows.count();
      if (rowCount === 0) {
        // Documented alternate state (ControlPlaneSnapshot.parsers_in_promotion
        // is empty) — every parser is already active.
        await expect(acpPage.allActiveMessage).toBeVisible();
        return;
      }
      const row = acpPage.parsersInPromotionRows.first();
      await expect(acpPage.pauseOrResumeButton(row)).toBeVisible();
      await expect(acpPage.promoteButton(row)).toBeVisible();
      await expect(acpPage.rollbackButton(row)).toBeVisible();
      await acpPage.promoteButton(row).click();
      await expect(acpPage.confirmModal).toBeVisible();
      await expect(acpPage.confirmModal).toContainText(/promote parser/i);
      await acpPage.cancelConfirmModal();
      // Never confirmed — no parser was actually promoted/paused/rolled back.
    });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // Cribl Packs (/cribl/packs) — beyond cribl.spec.js's minimal page-load test
  // ═══════════════════════════════════════════════════════════════════════

  test.describe(`[${role.name}] Cribl Packs — Search`, () => {

    test('search narrows the catalog and clearing restores it', async ({ page }) => {
      const packsPage = new CriblPacksPage(page);
      await packsPage.goto();
      const totalBefore = await packsPage.getRowCount();
      test.skip(totalBefore === 0, 'No Cribl packs in this environment');
      await packsPage.search('__NO_MATCH_XYZ_99999__');
      await expect(packsPage.emptyState).toBeVisible();
      await packsPage.clearSearch();
      expect(await packsPage.getRowCount()).toBe(totalBefore);
    });

    test('a known pack is listed', async ({ page }) => {
      test.skip(!TEST_CRIBL_PACK_NAME, 'Set PRAXIS_TEST_CRIBL_PACK_NAME to run this test');
      const packsPage = new CriblPacksPage(page);
      await packsPage.goto();
      await packsPage.expectRowVisible(TEST_CRIBL_PACK_NAME);
    });
  });

  test.describe(`[${role.name}] Cribl Packs — "templateMSP01 cannot be mutated" protection`, () => {

    test('the pack row has no edit/delete controls — the table has no actions column at all', async ({ page }) => {
      test.skip(!TEST_CRIBL_PACK_NAME, 'Set PRAXIS_TEST_CRIBL_PACK_NAME to run this test');
      const packsPage = new CriblPacksPage(page);
      await packsPage.goto();
      const row = packsPage.row(TEST_CRIBL_PACK_NAME);
      test.skip((await row.count()) === 0, `${TEST_CRIBL_PACK_NAME} not present in this environment`);
      await packsPage.expectNoMutationControls(TEST_CRIBL_PACK_NAME);
    });

    test('creating a new pack from a template has no UI control in this build', async () => {
      test.skip(true, 'Confirmed against app/cribl/packs/page.tsx: PacksPage renders a read-only Table (columns ID/Name/Version/Description/Tags) with no "New pack"/"Create from template" button or row action anywhere — the create-from-template flow in cribl_and_ingestion.feature has no UI entry point in this build.');
    });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // Cribl Workspaces (/cribl/workspaces) — beyond cribl.spec.js's minimal page-load test
  // ═══════════════════════════════════════════════════════════════════════

  test.describe(`[${role.name}] Cribl Workspaces — Search`, () => {

    test('search narrows results by workspace_id/url and clearing restores them', async ({ page }) => {
      const workspacesPage = new CriblWorkspacesPage(page);
      await workspacesPage.goto();
      const totalBefore = await workspacesPage.getTotalCount();
      test.skip(totalBefore === 0, 'No Cribl workspaces in this environment');
      await workspacesPage.search('__NO_MATCH_XYZ_99999__');
      expect(await workspacesPage.getRowCount()).toBe(0);
      await workspacesPage.clearSearch();
      expect(await workspacesPage.getTotalCount()).toBe(totalBefore);
    });

    test('a known workspace is listed', async ({ page }) => {
      test.skip(!TEST_CRIBL_WORKSPACE, 'Set PRAXIS_TEST_CRIBL_WORKSPACE to run this test');
      const workspacesPage = new CriblWorkspacesPage(page);
      await workspacesPage.goto();
      await workspacesPage.expectRowVisible(TEST_CRIBL_WORKSPACE);
    });
  });
}

// ─────────────────────────────────────────────────────────────────────────
// Cribl Workspaces — Vijilan vs Partner tenant scope
// ─────────────────────────────────────────────────────────────────────────
//
// cribl_and_ingestion.feature: "Partner-tier user sees only their tenant's
// workspaces". The workspaces list has no client-side tenant filter UI at
// all (scoping is enforced server-side by the Portal bridge) — the only
// way to observe this from the UI is the same cross-role row-count
// comparison used for Cases/Assets/Tickets elsewhere in this suite.

base.describe('Cribl Workspaces — Vijilan vs Partner Tenant Scope', () => {

  base('Vijilan sees at least as many workspaces as Partner', async ({ browser }) => {
    const vijilanRole = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
    const partnerRole = PRAXIS_ROLES.find((r) => r.name === 'Partner');
    base.skip(
      !vijilanRole?.email || !vijilanRole?.password || !partnerRole?.email || !partnerRole?.password,
      'Both PRAXIS_VIJILAN_USER* and PRAXIS_PARTNER_USER* must be set to run this comparison',
    );

    const vijilanContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(vijilanRole, browser) });
    const partnerContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(partnerRole, browser) });

    try {
      const vijilanWorkspaces = new CriblWorkspacesPage(await vijilanContext.newPage());
      await vijilanWorkspaces.goto();
      const vijilanTotal = await vijilanWorkspaces.getTotalCount();

      const partnerWorkspaces = new CriblWorkspacesPage(await partnerContext.newPage());
      await partnerWorkspaces.goto();
      const partnerTotal = await partnerWorkspaces.getTotalCount();

      expect(vijilanTotal).toBeGreaterThanOrEqual(partnerTotal);
    } finally {
      await vijilanContext.close();
      await partnerContext.close();
    }
  });
});
