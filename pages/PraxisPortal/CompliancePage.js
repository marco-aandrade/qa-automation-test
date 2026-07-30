// @ts-check
import { BasePage } from './BasePage.js';

/**
 * CompliancePage — /admin/compliance
 *
 * Cross-checked against frontend/app/admin/compliance/page.tsx. Real DOM,
 * corrected from the earlier speculative version:
 *   - There is NO <h1> anywhere on this page. The header is an antd
 *     Typography.Text ("Compliance Dashboard") rendered as a plain
 *     <span class="ant-typography">.
 *   - Three antd Tabs: "Frameworks (SOC2 · ISO27001 · NIS2 · DORA)" (key
 *     "packs", the default), "NIST CSF 2.0" (key "nist"), "CIS Controls v8"
 *     (key "cis"). NIST is its own tab, NOT a pack tab — the earlier POM
 *     wrongly assumed a `pack-tab-NIST` testid.
 *   - Pack tabs (PacksTab) are hand-rolled <button data-testid="pack-tab-
 *     {framework}"> — real testid confirmed, but `{framework}` is whatever
 *     string the backend returns for an imported pack (e.g. "SOC 2",
 *     "ISO 27001:2022", "NIS2", "DORA") — never hardcode a framework name
 *     here, take it as a parameter.
 *   - "Generate audit pack" button: data-testid="generate-audit-pack",
 *     disabled when no pack is selected.
 *   - "Import Pack" opens a Drawer ("Import Compliance Pack from YAML") —
 *     the only pack-level *creating* action in this UI. Consequential (adds
 *     a real global framework pack) — tests must open, assert, and cancel,
 *     never actually import.
 *   - Each active pack tab also shows small icon-only buttons: Export YAML
 *     (DownloadOutlined) and Delete pack (DeleteOutlined, gated behind a
 *     Popconfirm) — Delete is consequential and destructive, so it's the
 *     one exercised assert-then-cancel, matching the Cases "Bulk Close"
 *     convention (`.ant-popconfirm, .ant-popover` / cancel via
 *     `.ant-btn:not(.ant-btn-primary)`).
 *   - There is NO "activate compliance pack for a tenant" control anywhere
 *     in this build. Pack posture is simply read per-tenant (via the global
 *     tenant selector elsewhere in the app) from GET
 *     /api/v1/compliance/packs/{id}/status — the POST .../activate endpoint
 *     in the Gherkin has no corresponding UI trigger at all.
 *   - There is NO "compliance mapper" screen for linking a detection rule to
 *     a compliance requirement (POST /api/v1/compliance) anywhere in the
 *     frontend — confirmed via a repo-wide grep for control_id /
 *     detection_rule_id / ComplianceMapper. Backend-only in this build.
 *   - NIST CSF / CIS Controls tabs are strictly per-tenant: with no tenant
 *     selected they render "Select a tenant to view compliance data."
 *     instead of data — a real, documented state, not a bug.
 */
export class CompliancePage extends BasePage {
  static URL = '/admin/compliance';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading() { return this.page.locator('span.ant-typography', { hasText: 'Compliance Dashboard' }); }

  get packsTabButton() { return this.page.getByRole('tab', { name: /Frameworks/i }); }
  get nistTabButton()  { return this.page.getByRole('tab', { name: 'NIST CSF 2.0' }); }
  get cisTabButton()   { return this.page.getByRole('tab', { name: 'CIS Controls v8' }); }

  // Framework pack tabs — data-testid="pack-tab-{framework}" (framework is
  // whatever string the backend returns; never assume a fixed vocabulary).
  packTab(framework)   { return this.page.getByTestId(`pack-tab-${framework}`); }
  get allPackTabs()     { return this.page.locator('[data-testid^="pack-tab-"]'); }
  get noPacksMessage()  { return this.page.getByText('No packs available. Import a YAML definition to get started.'); }

  get importPackButton()    { return this.page.getByRole('button', { name: 'Import Pack' }); }
  get importDrawer()        { return this.page.locator('.ant-drawer-content').filter({ hasText: 'Import Compliance Pack from YAML' }); }
  get importYamlTextarea()  { return this.importDrawer.locator('textarea'); }
  get importLoadExampleBtn(){ return this.importDrawer.getByRole('button', { name: 'Load example' }); }
  get importCancelButton()  { return this.importDrawer.getByRole('button', { name: 'Cancel' }); }
  get importConfirmButton() { return this.importDrawer.getByRole('button', { name: 'Import' }); }

  get generateAuditPackBtn() { return this.page.getByTestId('generate-audit-pack'); }

  // Per-active-pack icon actions (icon-only buttons — matched by the antd
  // icon class, since neither has any accessible name).
  get exportYamlButton() { return this.page.locator('button:has(.anticon-download)'); }
  get deletePackButton() { return this.page.locator('button:has(.anticon-delete)'); }
  get deletePackPopconfirm() { return this.page.locator('.ant-popconfirm, .ant-popover').filter({ hasText: /Delete ".*"\?/ }); }

  // Pack posture (CompliancePackTab) — read-only.
  get packPostureText() { return this.page.getByText(/— Posture/); }
  get packControlCards() { return this.page.locator('.ant-card'); }

  // NIST CSF tab.
  get nistOverallCoverageText() { return this.page.getByText('Overall NIST CSF 2.0 Coverage'); }
  get nistCategoryCards()       { return this.page.locator('.ant-card'); }

  // CIS Controls tab.
  get cisAverageCoverageText() { return this.page.getByText('Average CIS Controls v8 Coverage'); }
  get cisControlsTableRows()   { return this.page.locator('.ant-table-row'); }

  // Shared per-tenant gating message (NIST + CIS tabs both use this).
  get tenantRequiredMessage() { return this.page.getByText('Select a tenant to view compliance data.'); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(CompliancePage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async openPacksTab() { await this.packsTabButton.click(); }
  async openNistTab()  { await this.nistTabButton.click(); }
  async openCisTab()   { await this.cisTabButton.click(); }

  async selectPack(framework) {
    await this.packTab(framework).click();
  }

  async openImportPackDrawer() {
    await this.importPackButton.click();
    await this.importDrawer.waitFor({ state: 'visible' });
  }

  async cancelImportPack() {
    await this.importCancelButton.click();
    await this.importDrawer.waitFor({ state: 'hidden' });
  }

  async openDeletePackConfirm() {
    await this.deletePackButton.first().click();
    await this.deletePackPopconfirm.waitFor({ state: 'visible' });
  }

  async cancelDeletePack() {
    await this.deletePackPopconfirm.locator('.ant-btn:not(.ant-btn-primary)').click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectCompliancePageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }
}
