// @ts-check
import { expect } from '@playwright/test';
import { WebhooksPage } from '../../../../pages/PraxisPortal/WebhooksPage.js';
import { AiConfigPage } from '../../../../pages/PraxisPortal/AiConfigPage.js';
import { EmailConfigPage } from '../../../../pages/PraxisPortal/EmailConfigPage.js';
import { ApiKeysPage } from '../../../../pages/PraxisPortal/ApiKeysPage.js';
import { AuditLogPage } from '../../../../pages/PraxisPortal/AuditLogPage.js';
import { PRAXIS_ROLES, createAuthedTest } from '../../../../fixtures/praxis-fixtures.js';

// Covers docs/features/ui/Praxis/admin.feature's Webhooks, Email
// configuration, and Audit log scenarios (UI-observable only) — the Admin
// "Platform" nav sub-group: Webhooks (/admin/webhooks), AI Configuration
// (/admin/ai-config), Email Configuration (/admin/email-config), API Keys
// (/admin/api-keys), Audit Log (/admin/audit). IAM/users/roles/branding/
// MSSP/SLA/autonomy/parsers/ingestion scenarios in that same Gherkin file
// are OUT OF SCOPE here — they belong to sibling spec files
// (admin-iam-and-tenant.spec.js, admin-operations-and-ingestion.spec.js,
// admin-policies.spec.js — the latter already covers SLA/Autonomy/Case
// Governance/AI Budget) other agents are writing concurrently.
//
// Cross-checked against the live frontend (ai-soc-platform/frontend/app/admin/
// {webhooks,ai-config,email-config,api-keys,audit}/page.tsx). Every one of
// the five pre-existing page objects here was written speculatively and did
// NOT match the real DOM — all five have been corrected in this same
// change (see each page object's file header for the full list of
// mismatches). The headline surprises:
//   - Webhooks (/admin/webhooks) is NOT a webhook-endpoint management page
//     at all — there is no "add webhook"/list/rotate-secret UI anywhere.
//     It's "Webhook Testing": docs for the platform's two fixed webhook
//     routes plus a "Live Test Console" that really calls
//     POST /api/v1/webhooks/test to queue a real AI pipeline run.
//     admin.feature's "Admin creates an outbound webhook endpoint" scenario
//     has NO corresponding UI control in this build — documented below as
//     a skip rather than invented.
//   - AI Configuration (/admin/ai-config) is NOT model selection (no model
//     Select, temperature, max-tokens, system prompt) — it's a write-only
//     secrets vault for the LLM/observability provider credentials the
//     agent pipeline reads (Vijilan AI / Anthropic Claude / OpenAI /
//     LangSmith), each with masked per-field Save/Delete. This is the most
//     consequential page in the whole group — Save/Delete are real,
//     immediate, and platform-wide.
//   - Email Configuration (/admin/email-config) is Microsoft 365 Graph
//     SMTP config only — no notification-template tabs of any kind. SOC
//     communication templates (SocTemplateModal) live on the unrelated
//     /duc-templates page (Automate nav group), confirmed out of scope.
//   - API Keys (/admin/api-keys) was the one page whose speculative object
//     was close to reality — mainly the modal's footer={null} buttons and
//     exact field labels needed correcting.
//   - Audit Log (/admin/audit) has no Actor/Resource/Tenant filter, no
//     date-range picker, no Export button, and no Drawer — detail is an
//     inline expandable table row. There is NO "hash chain verified" /
//     "tampered" integrity indicator anywhere in this build — the
//     tamper-evidence scenarios have no UI surface and are documented as
//     skips rather than invented.
//   - admin.feature's "Admin reads/updates a global system setting" scenario
//     (GET/PUT /api/v1/system-settings) has no frontend page consuming that
//     route anywhere in the app (confirmed by grep across app/ and
//     components/) — documented as a skip, not force-fit onto AI Budget or
//     AI Configuration.
//
// Every consequential/mutating action below (webhook pipeline test,
// AI/email provider config, API key generation) is opened and/or filled,
// then abandoned WITHOUT submitting — nothing here ever actually queues a
// real AI pipeline run, changes which LLM/email provider the platform
// uses, or generates a real API key. This matters doubly for the Live Test
// Console (real inference cost) and AI Configuration (governs every AI
// feature platform-wide).

const AUDIT_CASE_ID     = process.env.PRAXIS_TEST_AUDIT_CASE_ID;
const AUDIT_SEARCH_TERM = process.env.PRAXIS_TEST_AUDIT_SEARCH_TERM;

for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ═══════════════════════════════════════════════════════════════════════
  // Webhooks (/admin/webhooks)
  // ═══════════════════════════════════════════════════════════════════════

  test.describe(`[${role.name}] Webhooks — Page Load`, () => {

    test('heading and both tabs are visible; Endpoint Docs is the default tab', async ({ page }) => {
      const webhooksPage = new WebhooksPage(page);
      await webhooksPage.goto();
      await webhooksPage.expectPageVisible();
      await expect(webhooksPage.endpointDocCard('ingest')).toBeVisible();
      await expect(webhooksPage.endpointDocCard('test')).toBeVisible();
    });
  });

  test.describe(`[${role.name}] Webhooks — Endpoint Docs`, () => {

    test('the ingest endpoint documents secret-header auth (inbound webhook auth)', async ({ page }) => {
      const webhooksPage = new WebhooksPage(page);
      await webhooksPage.goto();
      const ingestCard = webhooksPage.endpointDocCard('ingest');
      await expect(ingestCard).toContainText('POST');
      await expect(ingestCard).toContainText('Webhook secret (X-Webhook-Secret header)');
      await expect(ingestCard).toContainText(/pre-shared webhook secret/i);
    });

    test('the test endpoint documents JWT bearer auth, distinct from the ingest endpoint', async ({ page }) => {
      const webhooksPage = new WebhooksPage(page);
      await webhooksPage.goto();
      const testCard = webhooksPage.endpointDocCard('test');
      await expect(testCard).toContainText('POST');
      await expect(testCard).toContainText('JWT Bearer token');
    });

    test('Example Payloads card offers one sub-tab per supported source', async ({ page }) => {
      const webhooksPage = new WebhooksPage(page);
      await webhooksPage.goto();
      await expect(webhooksPage.examplePayloadsCard).toBeVisible();
      for (const source of ['elastic', 'sentinel', 'crowdstrike', 'defender', 'sentinelone', 'manual']) {
        await expect(webhooksPage.examplePayloadTab(source)).toBeVisible();
      }
    });

    test('registering an outbound webhook endpoint has no UI control', async () => {
      test.skip(true, 'Confirmed against frontend/app/admin/webhooks/page.tsx (and a repo-wide grep for any other page posting to /api/v1/webhooks): this build has no webhook-endpoint registration UI anywhere — no "add webhook" button, no registered-webhooks list, no URL/event-type form, no secret rotation. The page is API documentation plus a pipeline test console, not endpoint management. admin.feature\'s "Admin creates an outbound webhook endpoint" scenario is backend-only (POST /api/v1/webhooks) in this build.');
    });
  });

  test.describe(`[${role.name}] Webhooks — Live Test Console`, () => {

    test('the console form and its fields are visible after switching tabs', async ({ page }) => {
      const webhooksPage = new WebhooksPage(page);
      await webhooksPage.goto();
      await webhooksPage.openTestConsoleTab();
      await expect(webhooksPage.titleInput).toBeVisible();
      await expect(webhooksPage.severityField).toBeVisible();
      await expect(webhooksPage.sourceField).toBeVisible();
      await expect(webhooksPage.entitiesInput).toBeVisible();
      await expect(webhooksPage.sendTestWebhookButton).toBeVisible();
      await expect(webhooksPage.requestPreviewCard).toBeVisible();
    });

    test('a Quick fill button populates the form fields, and is never submitted', async ({ page }) => {
      const webhooksPage = new WebhooksPage(page);
      await webhooksPage.goto();
      await webhooksPage.openTestConsoleTab();
      await webhooksPage.quickFill('manual');
      await expect(webhooksPage.titleInput).toHaveValue('Manual test alert from SOC analyst');
      // Deliberately never submitted from here — see file header comment:
      // a fully-valid submission would queue a real, billable AI pipeline run.
    });

    test('submitting with a blank Title is blocked by client-side validation and never reaches the pipeline', async ({ page }) => {
      const webhooksPage = new WebhooksPage(page);
      await webhooksPage.goto();
      await webhooksPage.openTestConsoleTab();
      // Severity ("high") and Source ("manual") carry form defaults, but
      // Title starts empty and is the form's only required field — clicking
      // Submit here is safe: Form.validateFields() rejects before onFinish
      // (and therefore before any apiPost call) ever runs.
      await webhooksPage.sendTestWebhookButton.click();
      await expect(page.getByText('Title is required')).toBeVisible();
      await expect(page.getByText('Webhook test submitted')).not.toBeVisible();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // AI Configuration (/admin/ai-config)
  // ═══════════════════════════════════════════════════════════════════════

  test.describe(`[${role.name}] AI Configuration — Page Load`, () => {

    test('heading, info banner, and at least one provider card are visible', async ({ page }) => {
      const aiConfigPage = new AiConfigPage(page);
      await aiConfigPage.goto();
      await aiConfigPage.expectPageVisible();
      expect(await aiConfigPage.allProviderCards.count()).toBeGreaterThan(0);
    });
  });

  test.describe(`[${role.name}] AI Configuration — Provider Fields`, () => {

    for (const providerLabel of ['Vijilan AI', 'Anthropic Claude', 'OpenAI', 'LangSmith']) {
      test(`"${providerLabel}" card, when present, shows masked fields with a visible Save control`, async ({ page }) => {
        const aiConfigPage = new AiConfigPage(page);
        await aiConfigPage.goto();
        const card = aiConfigPage.providerCard(providerLabel);
        const present = await card.isVisible().catch(() => false);
        test.skip(!present, `"${providerLabel}" provider card is not rendered in this environment`);

        await expect(aiConfigPage.providerBadge(providerLabel)).toBeVisible();
        const fieldCount = await aiConfigPage.fieldRows(providerLabel).count();
        expect(fieldCount).toBeGreaterThan(0);

        for (let i = 0; i < fieldCount; i++) {
          await expect(aiConfigPage.fieldInput(providerLabel, i)).toBeVisible();
          await expect(aiConfigPage.fieldSaveButton(providerLabel, i)).toBeVisible();
          // Real security check: the input itself never carries the
          // configured secret's cleartext value on load — only a masked
          // placeholder hint is ever shown (per the page's own documented
          // "Values are never returned after saving").
          expect(await aiConfigPage.fieldInput(providerLabel, i).inputValue()).toBe('');
        }
      });
    }

    test('Save and Delete are never clicked here — both apply immediately, platform-wide, with no confirmation step', async () => {
      test.skip(true, 'Confirmed against frontend/app/admin/ai-config/page.tsx: both save() and clear() fire their API call immediately on click, with no Popconfirm/modal gate. This page controls which LLM/observability provider every AI feature in the platform calls, so — per this suite\'s convention for non-confirmable, high-blast-radius actions (see admin-policies.spec.js\'s AI Budget Kill Switch) — every field\'s Save and Delete button above is only ever asserted visible, never clicked.');
    });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // Email Configuration (/admin/email-config)
  // ═══════════════════════════════════════════════════════════════════════

  test.describe(`[${role.name}] Email Configuration — Page Load`, () => {

    test('heading, status banner, and the M365 app-registration form are visible', async ({ page }) => {
      const emailConfigPage = new EmailConfigPage(page);
      await emailConfigPage.goto();
      await emailConfigPage.expectPageVisible();
      const configured = await emailConfigPage.isConfigured();
      if (configured) {
        await expect(emailConfigPage.configuredAlert).toBeVisible();
      } else {
        await expect(emailConfigPage.notConfiguredAlert).toBeVisible();
      }
      await expect(emailConfigPage.tenantIdInput).toBeVisible();
      await expect(emailConfigPage.clientIdInput).toBeVisible();
      await expect(emailConfigPage.clientSecretInput).toBeVisible();
      await expect(emailConfigPage.senderAddressInput).toBeVisible();
    });

    test('the Client Secret field is always blank on load, even when a secret is already configured', async ({ page }) => {
      const emailConfigPage = new EmailConfigPage(page);
      await emailConfigPage.goto();
      // Confirmed live: form.setFieldsValue always sets client_secret to ""
      // regardless of client_secret_set — the secret itself is never
      // returned by GET /api/v1/admin/email-config.
      expect(await emailConfigPage.clientSecretInput.inputValue()).toBe('');
    });
  });

  test.describe(`[${role.name}] Email Configuration — Editing`, () => {

    test('editing the sender address without saving is discarded on reload', async ({ page }) => {
      const emailConfigPage = new EmailConfigPage(page);
      await emailConfigPage.goto();
      const originalValue = await emailConfigPage.senderAddressInput.inputValue();
      await emailConfigPage.senderAddressInput.fill(`qa-never-saved-${Date.now()}@example.com`);
      await expect(emailConfigPage.saveConfigButton).toBeVisible();
      // Deliberately never clicked — reload instead, same convention as
      // admin-policies.spec.js's Autonomy level test, to prove the edit
      // was never persisted.
      await emailConfigPage.goto();
      expect(await emailConfigPage.senderAddressInput.inputValue()).toBe(originalValue);
    });

    test('clearing the required Sender Email Address and saving is blocked by validation', async ({ page }) => {
      const emailConfigPage = new EmailConfigPage(page);
      await emailConfigPage.goto();
      await emailConfigPage.senderAddressInput.fill('');
      // Form.validateFields() rejects before apiPut is ever called.
      await emailConfigPage.saveConfigButton.click();
      await expect(page.getByText('Required').first()).toBeVisible();
    });

    test('Send test email opens a modal that can be cancelled without sending', async ({ page }) => {
      const emailConfigPage = new EmailConfigPage(page);
      await emailConfigPage.goto();
      const configured = await emailConfigPage.isConfigured();
      test.skip(!configured, 'Email is not configured in this environment — "Send test email" is not rendered');
      await emailConfigPage.openTestEmailModal();
      await expect(emailConfigPage.testEmailInput).toBeVisible();
      await expect(emailConfigPage.testEmailSendButton).toBeVisible();
      await emailConfigPage.cancelTestEmailModal();
    });

    test('SOC email templates are not part of this page', async () => {
      test.skip(true, 'Confirmed against frontend/app/admin/email-config/page.tsx: there are no notification/SOC-template tabs or lists here at all. SOC communication templates (components/duc-templates/SocTemplateModal.tsx) live on the unrelated /duc-templates page under the Automate nav group — out of scope for this Platform-group spec file per the task\'s file-ownership boundaries.');
    });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // API Keys (/admin/api-keys)
  // ═══════════════════════════════════════════════════════════════════════

  test.describe(`[${role.name}] API Keys — Page Load`, () => {

    test('heading and Create button are visible; list loads or shows the empty state', async ({ page }) => {
      const apiKeysPage = new ApiKeysPage(page);
      await apiKeysPage.goto();
      await apiKeysPage.expectPageVisible();
      await expect(apiKeysPage.createKeyButton).toBeVisible();
      const count = await apiKeysPage.keyRows.count();
      if (count === 0) {
        await expect(apiKeysPage.emptyState).toBeVisible();
      } else {
        expect(count).toBeGreaterThan(0);
      }
    });

    test('no raw API key secret is ever visible in the list — only truncated prefixes', async ({ page }) => {
      const apiKeysPage = new ApiKeysPage(page);
      await apiKeysPage.goto();
      const count = await apiKeysPage.keyRows.count();
      test.skip(count === 0, 'No API keys in this environment to check masking against');
      await apiKeysPage.expectNoRawSecretsVisible();
    });
  });

  test.describe(`[${role.name}] API Keys — Create Key (open, validate, cancel — never generated)`, () => {

    test('the Create modal opens with Name, Tenants, Scopes, and Expiry fields', async ({ page }) => {
      const apiKeysPage = new ApiKeysPage(page);
      await apiKeysPage.goto();
      await apiKeysPage.openCreateKeyModal();
      await expect(apiKeysPage.nameInput).toBeVisible();
      await expect(apiKeysPage.tenantsSelect).toBeVisible();
      await expect(apiKeysPage.scopesSelect).toBeVisible();
      await expect(apiKeysPage.expirySelect).toBeVisible();
      await apiKeysPage.cancelCreateKeyModal();
    });

    test('submitting the Create modal empty is blocked by required-field validation', async ({ page }) => {
      const apiKeysPage = new ApiKeysPage(page);
      await apiKeysPage.goto();
      const countBefore = await apiKeysPage.keyRows.count();
      await apiKeysPage.openCreateKeyModal();
      await apiKeysPage.submitCreateEmpty();
      await expect(apiKeysPage.createModal).toBeVisible();
      expect(await page.locator('.ant-form-item-explain-error').count()).toBeGreaterThan(0);
      await apiKeysPage.cancelCreateKeyModal();
      expect(await apiKeysPage.keyRows.count()).toBe(countBefore);
    });

    test('Cancel closes the modal without creating a key', async ({ page }) => {
      const apiKeysPage = new ApiKeysPage(page);
      await apiKeysPage.goto();
      const countBefore = await apiKeysPage.keyRows.count();
      await apiKeysPage.openCreateKeyModal();
      await apiKeysPage.nameInput.fill(`QA never created ${Date.now()}`);
      await apiKeysPage.cancelCreateKeyModal();
      expect(await apiKeysPage.keyRows.count()).toBe(countBefore);
    });

    test('key generation is a one-time reveal and is never triggered by this suite', async () => {
      test.skip(true, 'Confirmed against frontend/app/admin/api-keys/page.tsx: the full key is only ever shown once, immediately after a real POST /api/v1/api-keys — there is no safe way to clean up a generated key\'s exposure afterwards (only revocation, which does not un-expose the value). Every Create-modal test above only opens/validates/cancels, matching this suite\'s API Keys precedent (credentials.spec.js).');
    });
  });

  test.describe(`[${role.name}] API Keys — Revoke`, () => {

    test('a Revoke control is offered per row, gated behind a Popconfirm', async ({ page }) => {
      const apiKeysPage = new ApiKeysPage(page);
      await apiKeysPage.goto();
      const count = await apiKeysPage.keyRows.count();
      test.skip(count === 0, 'No API keys in this environment to check the Revoke control against');
      const firstRow = apiKeysPage.keyRows.first();
      await expect(apiKeysPage.revokeButton(firstRow)).toBeVisible();
      // Never actually revoked — revocation is real and immediate once
      // confirmed, and this suite has no safe, self-provisioned key to
      // revoke (see "key generation" skip above).
    });
  });

  // ═══════════════════════════════════════════════════════════════════════
  // Audit Log (/admin/audit)
  // ═══════════════════════════════════════════════════════════════════════

  test.describe(`[${role.name}] Audit Log — Page Load`, () => {

    test('heading, total-events label, and the event list are visible', async ({ page }) => {
      const auditLogPage = new AuditLogPage(page);
      await auditLogPage.goto();
      await auditLogPage.expectPageVisible();
      await expect(auditLogPage.totalEventsLabel).toBeVisible();
      // Event list loads asynchronously after the heading — settle before
      // counting, otherwise this can read a false 0 while the list API
      // call is still in flight.
      await auditLogPage.waitForListSettled();
      const count = await auditLogPage.getRowCount();
      if (count === 0) {
        await expect(auditLogPage.emptyState).toBeVisible();
      } else {
        expect(count).toBeGreaterThan(0);
      }
    });

    test('Refresh reloads the list', async ({ page }) => {
      const auditLogPage = new AuditLogPage(page);
      await auditLogPage.goto();
      await auditLogPage.refresh();
      await auditLogPage.expectPageVisible();
    });
  });

  test.describe(`[${role.name}] Audit Log — Query`, () => {

    test('a free-text search with no match shows the empty state', async ({ page }) => {
      const auditLogPage = new AuditLogPage(page);
      await auditLogPage.goto();
      await auditLogPage.search('__NO_MATCH_XYZ_99999__');
      await expect(auditLogPage.emptyState).toBeVisible();
      await auditLogPage.clearSearch();
    });

    test('a known search term narrows results', async ({ page }) => {
      test.skip(!AUDIT_SEARCH_TERM, 'Set PRAXIS_TEST_AUDIT_SEARCH_TERM to run this test');
      const auditLogPage = new AuditLogPage(page);
      await auditLogPage.goto();
      const totalBefore = await auditLogPage.getRowCount();
      await auditLogPage.search(/** @type {string} */ (AUDIT_SEARCH_TERM));
      const totalAfter = await auditLogPage.getRowCount();
      expect(totalAfter).toBeGreaterThan(0);
      expect(totalAfter).toBeLessThanOrEqual(totalBefore);
    });

    test('filtering by event type narrows or maintains the row count', async ({ page }) => {
      const auditLogPage = new AuditLogPage(page);
      await auditLogPage.goto();
      const totalBefore = await auditLogPage.getRowCount();
      test.skip(totalBefore === 0, 'No audit events in this environment');
      await auditLogPage.filterByEventType('Authentication');
      const totalAfter = await auditLogPage.getRowCount();
      expect(totalAfter).toBeLessThanOrEqual(totalBefore);
      await auditLogPage.filterByEventType('All event types');
      expect(await auditLogPage.getRowCount()).toBe(totalBefore);
    });

    test('filtering by a known case id scopes results to that case', async ({ page }) => {
      test.skip(!AUDIT_CASE_ID, 'Set PRAXIS_TEST_AUDIT_CASE_ID to run this test');
      const auditLogPage = new AuditLogPage(page);
      await auditLogPage.goto();
      await auditLogPage.filterByCaseId(/** @type {string} */ (AUDIT_CASE_ID));
      const count = await auditLogPage.getRowCount();
      expect(count).toBeGreaterThan(0);
    });
  });

  test.describe(`[${role.name}] Audit Log — Event Detail`, () => {

    test('expanding a row reveals its full JSON payload inline, when the row has one', async ({ page }) => {
      const auditLogPage = new AuditLogPage(page);
      await auditLogPage.goto();
      const count = await auditLogPage.getRowCount();
      test.skip(count === 0, 'No audit events in this environment');
      const expandIcon = auditLogPage.auditRows.first().locator('.ant-table-row-expand-icon');
      // rowExpandable requires a non-empty payload — not every row has one
      // (e.g. some system events carry `payload: {}`), same soft-check
      // convention as cases.spec.js's Timeline/Audit-tab tests.
      const hasExpandIcon = await expandIcon.isVisible().catch(() => false);
      test.skip(!hasExpandIcon, 'The first row has an empty payload and is not expandable');
      await auditLogPage.expandRow(0);
      await expect(auditLogPage.rowDetailPayload(0)).toBeVisible();
    });
  });

  test.describe(`[${role.name}] Audit Log — Tamper Evidence`, () => {

    test('there is no hash-chain "verified"/"tampered" integrity indicator in this UI', async () => {
      test.skip(true, 'Confirmed against frontend/app/admin/audit/page.tsx (full file read): there is no integrity-check button, no verified/tampered badge, and no prev_hash/entry_hash surface anywhere in this UI. admin.feature\'s hash-chain tamper-evidence scenarios are backend/API-only in this build — per the task\'s own framing ("UI-observable framing only ... if the Audit Log UI shows a verified/tampered indicator, that\'s fair game"), there is nothing UI-observable to assert here.');
    });
  });

  test.describe(`[${role.name}] Admin Platform — Global System Settings`, () => {

    test('reading/updating a global system setting has no UI control anywhere in this build', async () => {
      test.skip(true, 'Confirmed by grepping the entire frontend (app/ and components/) for "system-settings"/"system_settings": no page consumes GET/PUT /api/v1/system-settings. admin.feature\'s "Admin reads/updates a global system setting" scenario (key=max_ai_budget_usd) is backend-only — it is NOT the same control as the AI Budget page\'s per-tenant caps already covered in admin-policies.spec.js, which is a distinct, tenant-scoped budgeting feature with its own dedicated UI.');
    });
  });
}
