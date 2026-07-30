// @ts-check
import { BasePage } from './BasePage.js';

/**
 * WebhooksPage — /admin/webhooks
 *
 * Confirmed live against frontend/app/admin/webhooks/page.tsx: this is NOT a
 * webhook-endpoint management page (no "add webhook" button, no registered-
 * webhooks table, no per-row test/delete/rotate-secret controls — the
 * speculative version of this file assumed all of that and none of it
 * exists). The real page is titled "Webhook Testing" and is a two-tab
 * documentation + live-test console for the platform's two fixed webhook
 * routes:
 *   - POST /api/v1/webhooks/ingest — inbound SIEM/EDR alert ingestion,
 *     authenticated via a pre-shared secret in the X-Webhook-Secret header
 *     (no JWT). This is the "inbound webhook auth" surface from
 *     admin.feature — the HMAC/secret check itself is backend-only, but the
 *     UI documents the exact auth mechanism, which is fair game to assert.
 *   - POST /api/v1/webhooks/test — a JWT-authenticated route that manually
 *     triggers the real AI triage/enrichment/decision pipeline for a
 *     simulated alert. The "Live Test Console" tab is a real form bound to
 *     this endpoint via apiPost() — clicking "Send Test Webhook" with a
 *     complete payload queues a real, billable AI pipeline run, exactly
 *     like Case Detail's "Run agent"/"Regenerate summary" controls. NEVER
 *     click submitWebhookTestButton with a fully-valid form.
 *
 * There is no UI control anywhere in this build for registering an outbound
 * webhook endpoint (POST /api/v1/webhooks per admin.feature's "Admin
 * creates an outbound webhook endpoint" scenario) — confirmed by grepping
 * the whole frontend for any other page referencing that route. That
 * scenario has nothing to drive in the UI and is documented as a skipped
 * test in the spec file rather than invented here.
 */
export class WebhooksPage extends BasePage {
  static URL = '/admin/webhooks';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  // Typography.Title level={2} — renders <h2>, not <h1>.
  get pageHeading() { return this.page.getByRole('heading', { level: 2, name: 'Webhook Testing' }); }

  get docsTab() { return this.page.getByRole('tab', { name: /Endpoint Docs/i }); }
  get testConsoleTab() { return this.page.getByRole('tab', { name: /Live Test Console/i }); }

  /** @param {'ingest'|'test'} routeSuffix */
  endpointDocCard(routeSuffix) {
    return this.page.locator('.ant-card').filter({ hasText: `/api/v1/webhooks/${routeSuffix}` });
  }

  get examplePayloadsCard() {
    return this.page.locator('.ant-card').filter({ hasText: 'Example Payloads' });
  }

  /** @param {string} source one of elastic|sentinel|crowdstrike|defender|sentinelone|manual */
  examplePayloadTab(source) {
    const label = source.charAt(0).toUpperCase() + source.slice(1);
    // Without `exact: true` this is a substring match, and 'Sentinel' also
    // matches the separate 'Sentinelone' tab — strict-mode violation.
    return this.examplePayloadsCard.getByRole('tab', { name: label, exact: true });
  }

  // Live Test Console form — scoped by exact form-item label, same
  // convention as CredentialModal/SocTemplateModal's `_field()` helper.
  _field(label) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return this.page
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: new RegExp(`^${escaped}$`) }) });
  }

  get titleInput()    { return this.page.getByPlaceholder(/Suspicious PowerShell execution detected/i); }
  get severityField()  { return this._field('Severity').locator('.ant-select'); }
  get sourceField()    { return this._field('Source').locator('.ant-select'); }
  get entitiesInput()  { return this.page.getByPlaceholder(/host.*ws-001/i); }

  /** @param {string} source elastic|sentinel|crowdstrike|defender|sentinelone|manual */
  quickFillButton(source) { return this.page.getByRole('button', { name: source, exact: true }); }

  get sendTestWebhookButton() { return this.page.getByRole('button', { name: /Send Test Webhook/i }); }
  get requestPreviewCard()    { return this.page.locator('.ant-card').filter({ hasText: 'Request Preview' }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(WebhooksPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async openDocsTab() {
    await this.docsTab.click();
  }

  async openTestConsoleTab() {
    await this.testConsoleTab.click();
  }

  /** @param {string} source */
  async quickFill(source) {
    await this.quickFillButton(source).click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
    await this.docsTab.waitFor({ state: 'visible' });
    await this.testConsoleTab.waitFor({ state: 'visible' });
  }
}
