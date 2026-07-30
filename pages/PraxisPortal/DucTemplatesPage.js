// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the DUC Templates page (/duc-templates) — SOC
 * communication templates tied to a Detection Use Case + Detection pair
 * (component DucTemplatesPage, table<SocTemplate>).
 *
 * Vijilan-only: nav-hidden for non-vijilan tiers (client-side, tier ===
 * "vijilan" in AppShell.tsx) AND backend-gated (portal_soc_templates.py
 * uses require_vijilan_global → hard 403 for non-vijilan tiers) — same
 * strict double-gating as Asset Item, unlike every other Praxis screen
 * crawled so far (Cribl, PSA Integrations, Assets/Devices, DUC Library,
 * Exceptions, To-Do List — none of those gate the backend at all).
 *
 * Table columns: Detection Use Case, Detection, Template (truncated body),
 * Updated. Filter bar: search Input placeholder "Search DUC / detection /
 * body" + a "Detection Use Case" Select (showSearch, dynamic options from
 * /soc-templates/filters — not a fixed/virtualized list). Header actions:
 * "New Template" (primary) and "Refresh".
 *
 * Data lives entirely in an external "devmsp Portal" service this backend
 * proxies to (no local DB storage) — actual DUC/template counts in a given
 * environment can't be inferred from this repo; treat volume as unknown.
 */
class DucTemplatesPage {
  static URL = '/duc-templates';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.searchInput = page.getByPlaceholder('Search DUC / detection / body');
    /**
     * The "Detection Use Case" filter Select, scoped to the toolbar
     * `.ant-space` that also contains the search input. Previously matched
     * solely via `.ant-select-selection-placeholder` text — that placeholder
     * node is removed from the DOM (replaced by `.ant-select-selection-item`)
     * as soon as a value is selected, so the old locator stopped resolving
     * to anything right after `filterByDuc()` narrowed the list, breaking
     * the immediately-following `clearDucFilter()` (T-005). Scoping by
     * sibling relationship to the search input instead keeps this locator
     * valid in both the unselected (placeholder) and selected state.
     */
    this.ducFilter = page.locator('.ant-space').filter({ has: this.searchInput }).locator('.ant-select');

    this.newTemplateBtn = page.getByRole('button', { name: 'New Template' });
    this.refreshBtn     = page.getByRole('button', { name: /Refresh/ });

    /** Sidebar nav link — may render as an anchor (Next Link) or plain text depending on the Menu implementation. */
    this.navLink = page.getByRole('link', { name: 'DUC Templates' }).or(page.getByText('DUC Templates', { exact: true }));

    this.table   = page.locator('.ant-table-wrapper');
    this.spinner = page.locator('.ant-spin-spinning');
  }

  // ── Navigation ──────────────────────────────────────────────────────────

  async goto() {
    await this._withTemplatesFetch(() => this.page.goto(DucTemplatesPage.URL));
  }

  /**
   * Waits for the actual `/api/v1/portal/soc-templates?...` list response
   * (excluding the sibling `/soc-templates/filters` endpoint) that
   * `action` is expected to trigger, then waits for the UI to settle.
   *
   * Confirmed via a manual network+DOM timeline probe that the table goes
   * through a transient "no data yet" render — spinner briefly disappears
   * and `.ant-empty` becomes visible for ~40ms — *before* the real fetch
   * even resolves, then the spinner reappears until the actual rows are
   * painted. That transient state is indistinguishable from a genuine
   * empty result by DOM shape alone, which is what made `getRowCount()`
   * race ahead and read 0 in T-008. Anchoring the wait to the network
   * response itself (rather than guessing at a DOM-only stable state)
   * is the fix that doesn't just paper over the flicker with a sleep.
   * @param {() => Promise<void>} action
   */
  async _withTemplatesFetch(action) {
    const responsePromise = this.page.waitForResponse(
      (res) => res.url().includes('/soc-templates?') && res.request().method() === 'GET',
      { timeout: 15_000 },
    );
    await action();
    await responsePromise;
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
    await this.page
      .locator('.ant-table-tbody .ant-table-row')
      .first()
      .or(this.page.locator('.ant-empty'))
      .waitFor({ state: 'visible', timeout: 15_000 });
  }

  // ── Filtering ───────────────────────────────────────────────────────────

  async search(term) {
    await this._withTemplatesFetch(async () => {
      await this.searchInput.fill(term);
      await this.searchInput.press('Enter');
    });
  }

  async clearSearch() {
    await this._withTemplatesFetch(async () => {
      await this.searchInput.clear();
      await this.searchInput.press('Enter');
    });
  }

  /** @param {string} ducName */
  async filterByDuc(ducName) {
    await this.ducFilter.click();
    await this.ducFilter.locator('input').fill(ducName);
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    await expect(dropdown.getByTitle(ducName)).toBeVisible({ timeout: 10_000 });
    await this._withTemplatesFetch(() => dropdown.getByTitle(ducName).click());
  }

  async clearDucFilter() {
    await this.ducFilter.hover();
    await this._withTemplatesFetch(() => this.ducFilter.locator('.ant-select-clear').click());
  }

  // ── Table helpers ───────────────────────────────────────────────────────

  async getRowCount() {
    return this.page.locator('.ant-table-tbody .ant-table-row').count();
  }

  /**
   * Returns the row whose text contains templateName (in practice, the DUC
   * or Detection name, since templates have no name field of their own —
   * only a body).
   * @param {string} templateName
   * @returns {import('@playwright/test').Locator}
   */
  row(templateName) {
    return this.page
      .locator('.ant-table-tbody .ant-table-row')
      .filter({ hasText: templateName });
  }

  // ── Row actions ─────────────────────────────────────────────────────────

  /** @param {string} templateName */
  viewButton(templateName) {
    return this.row(templateName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="eye"]') });
  }

  /** @param {string} templateName */
  editButton(templateName) {
    return this.row(templateName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="edit"]') });
  }

  /** @param {string} templateName */
  removeButton(templateName) {
    return this.row(templateName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="delete"]') });
  }

  /** @param {string} templateName */
  async clickView(templateName) {
    await this.viewButton(templateName).click();
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  /** @param {string} templateName */
  async clickEdit(templateName) {
    await this.editButton(templateName).click();
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  /** @param {string} templateName */
  async clickRemove(templateName) {
    await this.removeButton(templateName).click();
  }

  /** Confirmed exact JSX: <Popconfirm title="Remove this template?" okText="Remove" okButtonProps={{danger:true}}> — no description, default Cancel text. */
  get removePopconfirm() {
    return this.page.locator('.ant-popconfirm, .ant-popover').filter({ hasText: /Remove this template\?/ });
  }

  async confirmRemove() {
    await this._withTemplatesFetch(() => this.removePopconfirm.getByRole('button', { name: 'Remove' }).click());
  }

  async cancelRemove() {
    await this.removePopconfirm.getByRole('button', { name: 'Cancel' }).click();
  }

  // ── Header actions ──────────────────────────────────────────────────────

  async clickNewTemplate() {
    await this.newTemplateBtn.click();
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  async refresh() {
    await this._withTemplatesFetch(() => this.refreshBtn.click());
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }

  /** @param {string} templateName */
  async expectRowVisible(templateName) {
    await expect(this.row(templateName)).toBeVisible();
  }

  async expectNoResults() {
    await expect(this.page.locator('.ant-empty')).toBeVisible();
  }
}

module.exports = { DucTemplatesPage };
