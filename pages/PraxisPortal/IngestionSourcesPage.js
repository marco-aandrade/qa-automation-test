// @ts-check
import { BasePage } from './BasePage.js';

/**
 * IngestionSourcesPage — /admin/ingestion-sources
 *
 * Per-tenant push/pull connector management. Cross-checked against
 * frontend/app/admin/ingestion-sources/page.tsx — the originally-authored
 * version of this POM assumed a "source_type" (syslog/S3-style) + status
 * model that does NOT exist in this build. The real model is
 * vendor/product (via VENDOR_PRESETS, e.g. "crowdstrike/falcon",
 * "microsoft/sentinel") + an `auth_type` (webhook_hmac, api_key, oauth2,
 * service_principal, mtls, basic) — there is no "syslog" or "s3"
 * source_type anywhere in the UI, and no cursor/resumability indicator is
 * rendered on this page (IngestionSourceCursor is a backend-only concept
 * here). Corrections:
 *   - Heading is `<Typography.Title level={3}>` (h3), not h1.
 *   - "New source" button is disabled until a tenant is selected.
 *   - Create/Edit uses a Drawer (not a Modal), with a "Preset" Select that
 *     pre-fills Vendor/Product/Auth method, plus required Vendor, Product,
 *     and Auth method fields (antd Form validation errors on submit).
 *   - Table actions per row: Copy webhook URL, Test (fires a real synthetic
 *     ping — never used here), Edit, Delete (Modal.confirm).
 */
export class IngestionSourcesPage extends BasePage {
  static URL = '/admin/ingestion-sources';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()     { return this.page.getByRole('heading', { level: 3, name: 'Ingestion Sources' }); }
  get sourceRows()      { return this.page.locator('.ant-table-tbody .ant-table-row'); }
  get newSourceButton() { return this.page.getByRole('button', { name: 'New source' }); }
  get refreshButton()   { return this.page.getByRole('button', { name: 'Refresh' }); }
  get tenantSelectorControl() { return this.page.locator('.ant-select').first(); }
  get statSources()  { return this.page.locator('.ant-statistic').filter({ hasText: 'Sources' }); }
  get statEnabled()  { return this.page.locator('.ant-statistic').filter({ hasText: 'Enabled' }); }
  get statTested()   { return this.page.locator('.ant-statistic').filter({ hasText: 'Tested OK' }); }
  get emptyText()    { return this.page.locator('.ant-empty-description'); }

  /** @param {string} vendorOrProduct e.g. "crowdstrike" or the source_id fragment */
  row(vendorOrProduct) {
    return this.sourceRows.filter({ hasText: vendorOrProduct });
  }

  // Create/Edit drawer
  get drawer()            { return this.page.locator('.ant-drawer-content'); }
  get drawerTitle()       { return this.page.locator('.ant-drawer-title'); }
  get presetSelect()      { return this.drawer.locator('.ant-select').first(); }
  get vendorInput()       { return this.drawer.getByPlaceholder('e.g. crowdstrike'); }
  get productInput()      { return this.drawer.getByPlaceholder('e.g. falcon'); }
  get authMethodSelect()  { return this.drawer.locator('.ant-select').nth(1); }
  get secretInput()       { return this.drawer.locator('input[type="password"]'); }
  get scopesInput()       { return this.drawer.getByPlaceholder('detections, audit_logs'); }
  get retentionInput()    { return this.drawer.locator('.ant-input-number-input').last(); }
  get enabledSwitch()     { return this.drawer.locator('.ant-switch'); }
  get drawerCancelButton() { return this.drawer.getByRole('button', { name: 'Cancel' }); }
  get drawerSubmitButton() { return this.drawer.getByRole('button', { name: /^(Create|Save)$/ }); }
  get validationErrors()   { return this.drawer.locator('.ant-form-item-explain-error'); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(IngestionSourcesPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
    await this.page.waitForLoadState('networkidle').catch(() => {});
  }

  async openCreateDrawer() {
    await this.newSourceButton.click();
    await this.waitForDrawer();
  }

  async openEditDrawer(vendorOrProduct) {
    await this.row(vendorOrProduct).getByRole('button').nth(2).click(); // Copy, Test, Edit, Delete
    await this.waitForDrawer();
  }

  async cancelDrawer() {
    await this.drawerCancelButton.click();
    await this.page.locator('.ant-drawer-content').waitFor({ state: 'hidden' });
  }

  async submitEmpty() {
    await this.drawerSubmitButton.click();
  }

  async getRowCount() {
    return this.sourceRows.count();
  }

  async refresh() {
    await this.refreshButton.click();
    await this.waitForPageLoad();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectSourcesLoaded() {
    await this.sourceRows.first().waitFor({ state: 'visible', timeout: 10_000 });
  }
}
