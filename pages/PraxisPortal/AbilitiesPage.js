// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * AbilitiesPage — /abilities, /abilities/[slug]
 *
 * Cross-checked against frontend/app/abilities/page.tsx and
 * frontend/app/abilities/[slug]/page.tsx. The previous version of this file
 * was written speculatively and did not match the real DOM at all — fixed
 * below:
 *   - The list is an Ant Design `<Table>`, NOT a card/list grid — there is no
 *     "ability-card" class anywhere. `abilityCards` has been removed.
 *   - The page title is an antd `<Title level={2}>` (renders `<h2>`), not
 *     `<h1>` — `getByRole('heading', { level: 1 })` never matched.
 *   - AutonomyTag / ReversibilityTag / MitreChip are plain inline-styled
 *     `<span>`/`<a>` elements with NO distinguishing class at all (React
 *     component names are not CSS classes) — `[class*="AutonomyTag"]` etc.
 *     never matched anything live. They're located by their rendered text
 *     instead ("Auto"/"Gated"/"Manual only", "Reversible"/"Partial"/
 *     "Irreversible", MITRE technique IDs as link text).
 *   - There is no "Category" filter control on this page at all (the backend
 *     supports `?category=`, but no UI Select exposes it) — removed; see
 *     abilities-and-playbooks.spec.js for the documented skip.
 *   - The real filters are: Integration, MITRE technique, Autonomy,
 *     Reversibility, Blast radius — all plain antd `Select`s living in one
 *     `<Space>` alongside the search Input. Same lesson as
 *     DucTemplatesPage.js's `ducFilter` comment: matching a Select by its
 *     placeholder TEXT breaks the instant a value is selected (the
 *     placeholder node is replaced by `.ant-select-selection-item`), so each
 *     filter is instead addressed by its stable position within that
 *     `<Space>`.
 *   - Bulk row-selection toolbar (rendered only once >=1 row is selected):
 *     "Raise to manual_only" / "Disable" (behind a Modal.confirm, not a
 *     Popconfirm) / "Clear". Confirmed against abilities/page.tsx: this
 *     toolbar has NO role-based gating in the frontend — it renders and is
 *     clickable for any authenticated user regardless of platform-admin
 *     status, even though the backend's tenant-override PATCH is
 *     platform-admin-only (`set_tenant_override` in abilities.py). See the
 *     spec file's "non-admin" test for the resulting gap.
 *   - There is NO "create ability" / "edit ability" UI control anywhere in
 *     this frontend for any role (confirmed against abilitiesApi.ts — only
 *     listAbilities/getAbility/getAbilityBySlug/testInvokeAbility/
 *     setTenantOverride are exported; POST /api/v1/abilities exists on the
 *     backend — app/api/routes/routes/abilities.py `create_ability` — but has
 *     no frontend caller at all). `runAbilityButton` (invented, assumed a
 *     "Run/Execute" button existed) has been replaced with the real
 *     "Try it out" tab's "Run dry-run" button.
 */
export class AbilitiesPage extends BasePage {
  static URL = '/abilities';

  constructor(page) {
    super(page);
  }

  // ── List page (/abilities) — Selectors ──────────────────────────────────

  get pageHeading()  { return this.page.getByRole('heading', { level: 2, name: 'Abilities' }); }
  get searchInput()  { return this.page.getByPlaceholder(/search name, slug, mitre/i); }

  /** The `<Space>` holding the search Input and all five filter Selects — a stable scope to index into. */
  get filterBar() { return this.page.locator('.ant-space').filter({ has: this.searchInput }); }

  get integrationFilter()   { return this.filterBar.locator('.ant-select').nth(0); }
  get mitreFilter()         { return this.filterBar.locator('.ant-select').nth(1); }
  get autonomyFilter()      { return this.filterBar.locator('.ant-select').nth(2); }
  get reversibilityFilter() { return this.filterBar.locator('.ant-select').nth(3); }
  get blastRadiusFilter()   { return this.filterBar.locator('.ant-select').nth(4); }

  get table()      { return this.page.locator('.ant-table-wrapper'); }
  get abilityRows(){ return this.page.locator('.ant-table-tbody .ant-table-row'); }
  get emptyState() { return this.page.locator('.ant-empty').filter({ hasText: 'No abilities match these filters' }); }
  get spinner()    { return this.page.locator('.ant-spin-spinning'); }

  // Bulk toolbar — only rendered once selectedIds.length > 0.
  get selectedCountLabel()      { return this.page.getByText(/^\d+ selected$/); }
  get raiseToManualOnlyButton() { return this.page.getByRole('button', { name: /raise to manual_only/i }); }
  get bulkDisableButton()       { return this.page.getByRole('button', { name: /^disable$/i }); }
  get clearSelectionButton()    { return this.page.getByRole('button', { name: /^clear$/i }); }

  // Modal.confirm (not a Popconfirm) — confirmed via `confirmBulk()` in abilities/page.tsx.
  get bulkConfirmModal()      { return this.page.locator('.ant-modal-confirm'); }
  get bulkConfirmCancelBtn()  { return this.bulkConfirmModal.getByRole('button', { name: /^cancel$/i }); }

  // ── Detail page (/abilities/[slug]) — Selectors ─────────────────────────

  get backToAbilitiesLink() { return this.page.getByRole('link', { name: /back to abilities/i }); }
  get notFoundAlert()       { return this.page.locator('.ant-alert-warning'); }
  get abilityTitle()        { return this.page.getByRole('heading', { level: 2 }); }
  get headerTagsSpace()     { return this.page.locator('header .ant-space'); }
  /** AutonomyTag renders exactly one of these three labels, or nothing if the ability has no tier. */
  get autonomyBadge()       { return this.headerTagsSpace.getByText(/^(Auto|Gated|Manual only)$/); }
  get reversibilityBadge()  { return this.headerTagsSpace.getByText(/^(Reversible|Partial|Irreversible)$/); }
  get impactBadge()         { return this.headerTagsSpace.getByText(/^impact: (critical|high|medium|low)$/); }
  get mitreChips()          { return this.page.locator('a[href*="attack.mitre.org/techniques"]'); }

  get tabOverview()      { return this.page.getByRole('tab', { name: /overview/i }); }
  get tabInputSchema()   { return this.page.getByRole('tab', { name: /input schema/i }); }
  get tabOutputSchema()  { return this.page.getByRole('tab', { name: /output schema/i }); }
  get tabExamples()      { return this.page.getByRole('tab', { name: /examples/i }); }
  get tabTryItOut()      { return this.page.getByRole('tab', { name: /try it out/i }); }
  get tabTenantOverride(){ return this.page.getByRole('tab', { name: /tenant override/i }); }

  get activeTabPanel() { return this.page.locator('.ant-tabs-tabpane-active'); }

  // Overview tab (Descriptions)
  get requiresApprovalValue() {
    return this.activeTabPanel
      .locator('.ant-descriptions-item')
      .filter({ hasText: 'Requires approval' })
      .locator('.ant-descriptions-item-content');
  }

  // Tenant override tab — never toggled/changed by this suite; assert-only.
  get tenantOverrideEnabledSwitch() { return this.activeTabPanel.locator('.ant-switch'); }
  get tenantOverrideAutonomySelect(){ return this.activeTabPanel.locator('.ant-select'); }

  // Try it out tab
  get runDryRunButton() { return this.page.getByRole('button', { name: /run dry-run/i }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(AbilitiesPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async gotoAbilityDetail(slug) {
    await this.page.goto(`/abilities/${slug}`);
    // Either the real title or the "not found" alert — never neither.
    await this.abilityTitle.or(this.notFoundAlert).waitFor({ state: 'visible' });
  }

  async search(term) {
    await this.searchInput.fill(term);
    // Client-side filter over the already-loaded `abilities` array (useMemo) — no network round trip to wait for.
    await this.page.waitForTimeout(400);
  }

  async clearSearch() {
    await this.searchInput.clear();
    await this.page.waitForTimeout(400);
  }

  /**
   * Opens a filter Select and picks an option by visible text, scoped to the
   * open dropdown popup (avoids collisions with the same text rendered
   * elsewhere on the page, e.g. inside table cells).
   */
  async _selectFilterOption(filterLocator, optionText) {
    await filterLocator.click();
    await this.page.locator('.ant-select-dropdown:visible').getByText(optionText, { exact: true }).click();
  }

  async filterByIntegration(label)   { await this._selectFilterOption(this.integrationFilter, label); }
  async filterByAutonomy(label)      { await this._selectFilterOption(this.autonomyFilter, label); }
  async filterByReversibility(label) { await this._selectFilterOption(this.reversibilityFilter, label); }

  async clearIntegrationFilter()   { await this.integrationFilter.hover(); await this.integrationFilter.locator('.ant-select-clear').click(); }
  async clearAutonomyFilter()      { await this.autonomyFilter.hover(); await this.autonomyFilter.locator('.ant-select-clear').click(); }
  async clearReversibilityFilter() { await this.reversibilityFilter.hover(); await this.reversibilityFilter.locator('.ant-select-clear').click(); }

  row(text) {
    return this.abilityRows.filter({ hasText: text });
  }

  async getRowCount() {
    return this.abilityRows.count();
  }

  async selectRowByText(text) {
    await this.row(text).getByRole('checkbox').check();
  }

  async openBulkDisableConfirm() {
    await this.bulkDisableButton.click();
    await this.bulkConfirmModal.waitFor({ state: 'visible' });
  }

  async cancelBulkConfirm() {
    await this.bulkConfirmCancelBtn.click();
    await this.bulkConfirmModal.waitFor({ state: 'hidden' });
  }

  async openTab(tabLocator) {
    await tabLocator.click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectAbilitiesPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectRowsLoaded() {
    await this.abilityRows.first().waitFor({ state: 'visible', timeout: 10_000 });
  }

  async expectNoResults() {
    await this.emptyState.waitFor({ state: 'visible' });
  }

  async expectTabActive(tabLocator) {
    await expect(tabLocator).toHaveAttribute('aria-selected', 'true');
  }
}
