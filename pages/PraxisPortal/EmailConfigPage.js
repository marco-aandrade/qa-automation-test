// @ts-check
import { BasePage } from './BasePage.js';

/**
 * EmailConfigPage — /admin/email-config
 *
 * Confirmed live against frontend/app/admin/email-config/page.tsx: this is
 * NOT a generic SMTP settings page (no SMTP host/port/username/SSL-toggle
 * fields, no notification-template tabs like "SLA breach"/"New detection"
 * — the speculative version of this file assumed all of that and none of
 * it exists). The real page configures Microsoft 365 (Graph API) as the
 * single outbound email provider for invitations/escalations/SLA alerts:
 * Directory (Tenant) ID, Application (Client) ID, Client Secret
 * (Input.Password, always blank on load — never re-shown once saved), and
 * Sender Email Address. A single "Save configuration" button submits the
 * whole form (client_secret is only included in the PUT payload if
 * non-empty, so leaving it blank on an edit preserves the existing
 * secret). A separate "Send test email" button (only rendered once
 * `client_secret_set && graph_tenant_id`, i.e. once already configured)
 * opens a Modal with a single recipient-email Input and Send/Cancel.
 *
 * There is no SOC email template list/create UI anywhere on this page —
 * confirmed live: "SOC templates" (SocTemplateModal.tsx) belong to the DUC
 * Templates page (/duc-templates, components/duc-templates/), an entirely
 * different nav group (Automate), out of scope for this Platform-group
 * spec file per the task's own file-ownership boundaries.
 */
export class EmailConfigPage extends BasePage {
  static URL = '/admin/email-config';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  // Typography.Title level={3} — renders <h3>, not <h1>.
  get pageHeading() { return this.page.getByRole('heading', { level: 3, name: 'Email Configuration' }); }

  get configuredAlert()    { return this.page.locator('.ant-alert-success').filter({ hasText: 'Microsoft 365 email is configured' }); }
  get notConfiguredAlert() { return this.page.locator('.ant-alert-warning').filter({ hasText: 'Email not configured' }); }

  get appRegistrationCard() { return this.page.locator('.ant-card').filter({ hasText: 'Microsoft 365 — App Registration' }); }

  get tenantIdInput()  { return this.page.getByLabel('Directory (Tenant) ID'); }
  get clientIdInput()  { return this.page.getByLabel('Application (Client) ID'); }
  get clientSecretInput() { return this.page.getByLabel(/^Client Secret/); }
  get senderAddressInput() { return this.page.getByLabel('Sender Email Address'); }

  get saveConfigButton() { return this.page.getByRole('button', { name: 'Save configuration' }); }
  // Two possible locations: inline in the success Alert's action slot, and
  // inline in the form (only once configured) — scope to whichever is visible.
  get sendTestEmailButton() { return this.page.getByRole('button', { name: 'Send test email' }).first(); }

  get testEmailModal()  { return this.page.locator('.ant-modal').filter({ hasText: 'Send test email' }); }
  get testEmailInput()  { return this.testEmailModal.getByPlaceholder('recipient@example.com'); }
  get testEmailSendButton()   { return this.testEmailModal.getByRole('button', { name: 'Send' }); }
  get testEmailCancelButton() { return this.testEmailModal.getByRole('button', { name: 'Cancel' }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(EmailConfigPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async openTestEmailModal() {
    await this.sendTestEmailButton.click();
    await this.testEmailModal.waitFor({ state: 'visible' });
  }

  async cancelTestEmailModal() {
    await this.testEmailCancelButton.click();
    await this.testEmailModal.waitFor({ state: 'hidden' });
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
    await this.appRegistrationCard.waitFor({ state: 'visible' });
  }

  async isConfigured() {
    return this.configuredAlert.isVisible().catch(() => false);
  }
}
