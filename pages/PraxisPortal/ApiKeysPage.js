// @ts-check
import { BasePage } from './BasePage.js';

/**
 * ApiKeysPage — /admin/api-keys
 *
 * Confirmed live against frontend/app/admin/api-keys/page.tsx: this is the
 * one Platform-group page whose speculative page object was reasonably
 * close to reality, with a few corrections:
 *   - The heading is a plain styled <div> ("API Keys", 20px/700), not a
 *     semantic heading element — same "hand-rolled, not a real heading"
 *     pattern as several other Praxis admin pages.
 *   - The Create modal has `footer={null}` — Cancel/Create Key are plain
 *     buttons inside the form body, not `.ant-modal-footer` buttons.
 *   - Tenants is a required multi-select (mode="multiple") distinct from
 *     Scopes (also multi-select: read/write/admin) and Expiry (single
 *     select: 30/90/180 days/Never expires).
 *   - The table never shows a raw key — only a truncated `prefix` column
 *     rendered as `{prefix}...`. The full key is shown exactly once, in a
 *     separate "API Key Created" modal, immediately after a real create —
 *     this suite never creates a key for real, so that modal is never
 *     exercised and the full-key locator below exists purely so a masking
 *     assertion can confirm it is NOT present after the list loads.
 */
export class ApiKeysPage extends BasePage {
  static URL = '/admin/api-keys';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  // Scoped to the layout's <main> (antd Layout.Content) — the exact string
  // "API Keys" is ALSO the sidebar nav link's text, so an unscoped
  // getByText('API Keys', { exact: true }) is a strict-mode violation
  // (matches both the nav link and this page's own heading div).
  get pageHeading()  { return this.page.locator('main.ant-layout-content').getByText('API Keys', { exact: true }); }
  get pageSubtitle() { return this.page.getByText('Create and manage programmatic access keys for integrations and automation'); }
  get keyRows()      { return this.page.locator('.ant-table-row'); }
  get emptyState()   { return this.page.getByText('No API keys yet'); }

  get createKeyButton() { return this.page.getByRole('button', { name: 'Create API Key', exact: true }); }

  // Create modal (footer={null} — buttons are plain form-body buttons)
  get createModal()   { return this.page.locator('.ant-modal').filter({ hasText: 'Create API Key' }); }
  get nameInput()      { return this.createModal.getByLabel('Name', { exact: true }); }
  get tenantsSelect()  { return this.createModal.locator('.ant-form-item').filter({ has: this.page.locator('label', { hasText: /^Tenants$/ }) }).locator('.ant-select'); }
  get scopesSelect()   { return this.createModal.locator('.ant-form-item').filter({ has: this.page.locator('label', { hasText: /^Scopes$/ }) }).locator('.ant-select'); }
  get expirySelect()   { return this.createModal.locator('.ant-form-item').filter({ has: this.page.locator('label', { hasText: /^Expiry$/ }) }).locator('.ant-select'); }
  get createSubmitButton() { return this.createModal.getByRole('button', { name: 'Create Key' }); }
  get createCancelButton() { return this.createModal.getByRole('button', { name: 'Cancel' }); }

  // "API Key Created" reveal-once modal — never triggered by this suite.
  get createdKeyModal()  { return this.page.locator('.ant-modal').filter({ hasText: 'API Key Created' }); }
  get createdKeyValue()  { return this.createdKeyModal.locator('code'); }

  // Per-row
  prefixCell(row) { return row.locator('td').nth(1); }
  revokeButton(row) { return row.getByRole('button', { name: /revoke/i }); }
  get revokePopconfirm() { return this.page.locator('.ant-popover').filter({ hasText: 'Revoke API Key' }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(ApiKeysPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async openCreateKeyModal() {
    await this.createKeyButton.click();
    await this.createModal.waitFor({ state: 'visible' });
  }

  async cancelCreateKeyModal() {
    await this.createCancelButton.click();
    await this.createModal.waitFor({ state: 'hidden' });
  }

  async submitCreateEmpty() {
    await this.createSubmitButton.click();
  }

  /** @param {string} tenantName */
  async selectTenant(tenantName) {
    await this.tenantsSelect.click();
    await this.page.locator('.ant-select-dropdown:visible').getByText(tenantName, { exact: true }).click();
    await this.page.keyboard.press('Escape');
  }

  /** @param {...('read'|'write'|'admin')} scopes */
  async selectScopes(...scopes) {
    await this.scopesSelect.click();
    for (const scope of scopes) {
      await this.page.locator('.ant-select-dropdown:visible').getByText(scope, { exact: true }).click();
    }
    await this.page.keyboard.press('Escape');
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectKeysLoaded() {
    await this.keyRows.first().waitFor({ state: 'visible', timeout: 10_000 });
  }

  /** @param {string} label */
  async expectFieldValidationError(label) {
    const item = this.createModal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: label }) });
    await this.page.locator('.ant-form-item-explain-error').first().waitFor({ state: 'visible' });
    return item;
  }

  /**
   * Real security check (not just UI mechanics): confirms the raw secret
   * value is never present in the DOM once the list has loaded — every
   * "code" cell in the table must be a truncated prefix (short, always
   * ending in the literal "..." the frontend appends), never a full key.
   */
  async expectNoRawSecretsVisible() {
    const codeCells = this.page.locator('.ant-table-tbody code');
    const count = await codeCells.count();
    for (let i = 0; i < count; i++) {
      const text = (await codeCells.nth(i).textContent())?.trim() ?? '';
      expect_ellipsis(text);
    }
  }
}

/** @param {string} text */
function expect_ellipsis(text) {
  if (!text.endsWith('...')) {
    throw new Error(`Expected API key prefix cell to be truncated with "..." but got: "${text}"`);
  }
  // The frontend column renders `{prefix}...` where prefix is a short key
  // identifier (e.g. "sk_live_ab") — a genuinely full secret would be much
  // longer than a reasonable prefix + the 3-char ellipsis suffix.
  if (text.length > 24) {
    throw new Error(`API key cell looks too long to be a truncated prefix (possible raw secret leak), length=${text.length}`);
  }
}
