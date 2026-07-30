// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Companies page (/companies) — "Subscribers &
 * contracts across all partners".
 *
 * Read-mostly: confirmed via a live crawl that the backend
 * (portal_companies.py) only defines GET routes (list, filters, export.csv,
 * {id}/products) — there is NO POST route, despite the Praxis Gherkin doc
 * (onboarding_and_portal.feature) describing "Partner admin creates a new
 * customer company" via POST /api/v1/portal/companies. The backend file's
 * own docstring confirms this is deliberate: "Read-only — the partner-tier
 * contract mutations live in the partner self-service view, not this
 * vijilan oversight screen." Treat that Gherkin scenario as unimplemented/
 * stale for this screen — there is no create form anywhere.
 *
 * Also unlike the legacy Revamp Portal doc (companiesFilters.feature): no
 * Status filter with values New/Onboarding/Ongoing/On-Hold/Change Request/
 * Canceled — the real filter is "Stage" with a richer, different
 * vocabulary (new, qa, onboarding, ongoing, review, change_request,
 * on-hold, expired, cancel_request, canceling, canceled, cancel_error,
 * deleted), and there's no Apply/Reset button pair — filtering is
 * live/reactive on change.
 *
 * Table columns (DOM order): Subscriber(0, company_name + company_identify
 * · partner_name) Contracts(1, count) Stages(2, comma-separated Tag list)
 * Actions(3, unlabeled — a single "View contracts" icon button).
 *
 * No tier gating at all — confirmed identical UI/component for every role;
 * tenant scoping (Vijilan sees all, Partner sees only their own) is purely
 * backend/JWT-side. The Partner filter select is shown to every role, not
 * conditionally hidden for Partner-tier users.
 */
class CompaniesPage {
  static URL = '/companies';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.searchInput = page.getByPlaceholder('Search subscriber / identify');

    // Partner/Stage have no stable class/testid. They used to be located by
    // their `.ant-select-selection-placeholder` text, but that placeholder
    // disappears the moment a value is selected -- confirmed live: right
    // after filterByFirstAvailableStage()/filterByPartner() pick a value,
    // `this.stageFilter`/`this.partnerFilter` (built off the placeholder)
    // resolve to 0 elements, so the later `.hover()` in
    // clearStageFilter()/clearPartnerFilter() hangs until timeout -- this
    // was the cause of the reported failures. Confirmed live: the toolbar
    // (the ant-space row holding [search, Partner, Stage] -- 3 DOM levels
    // above the search input) always contains exactly these 2 selects in
    // this fixed order (Partner then Stage), regardless of selection state,
    // so position is a stable anchor. Same underlying issue/fix as
    // AssetsPage/DevicesPage/CriblPage's Status/Type/Vendor/Subscriber
    // filters.
    this.filterToolbar = this.searchInput.locator('xpath=../../..');
    this.partnerFilter = this.filterToolbar.locator('.ant-select').nth(0);
    this.stageFilter   = this.filterToolbar.locator('.ant-select').nth(1);

    this.refreshBtn   = page.getByRole('button', { name: /Refresh/ });
    this.exportCsvBtn = page.getByRole('button', { name: /Export CSV/ });

    this.table   = page.locator('.ant-table-wrapper');
    this.spinner = page.locator('.ant-spin-spinning');

    this.pageTitle = page.getByText('Companies', { exact: true }).last();
  }

  // ── Navigation ──────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(CompaniesPage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.pageTitle).toBeVisible();
    await this.waitForTableLoad();
  }

  async waitForTableLoad() {
    // Confirmed live (same race as AssetsPage/DevicesPage): right after
    // triggering a filter/search/clear action there's a short window
    // (tens of ms) before the spinner actually mounts while the new fetch
    // is in flight. Asserting only "not visible" can pass instantly during
    // that window, letting callers read the table before the real reload
    // finishes. Wait for the spinner to appear first (tolerating it not
    // appearing at all for very fast responses), then wait for it to clear.
    await this.spinner.waitFor({ state: 'visible', timeout: 2_000 }).catch(() => {});
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  // ── Filtering ───────────────────────────────────────────────────────────

  /** Live/reactive — no Apply button; filtering happens on Enter. */
  async search(term) {
    await this.searchInput.fill(term);
    await this.searchInput.press('Enter');
    await this.waitForTableLoad();
  }

  async clearSearch() {
    await this.searchInput.clear();
    await this.searchInput.press('Enter');
    await this.waitForTableLoad();
  }

  /**
   * Opens a filter's dropdown by clicking its always-present search input
   * rather than the `.ant-select` container -- once a value is selected it
   * fills the container with a tag/label, and Playwright's default
   * click-center can land on that tag/the clear-icon dead zone instead of
   * opening the dropdown (same fix as AssetsPage/DevicesPage/CriblPage).
   * @param {import('@playwright/test').Locator} filter
   */
  async _openDropdown(filter) {
    await filter.locator('.ant-select-selection-search-input').click();
  }

  /**
   * Clears a filter via its single "clear all" (x) control. Both Partner
   * and Stage have `allowClear` enabled, so this works regardless of
   * select mode (single or multi) or how many values are selected.
   * @param {import('@playwright/test').Locator} filter
   */
  async _clearSelect(filter) {
    const clearBtn = filter.locator('.ant-select-clear');
    if (await clearBtn.count() === 0) return; // nothing selected, nothing to clear
    await filter.hover();
    await clearBtn.click();
    await this.waitForTableLoad();
  }

  /** Single showSearch select. @param {string} name */
  async filterByPartner(name) {
    await this._openDropdown(this.partnerFilter);
    await this.partnerFilter.locator('input').fill(name);
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    await expect(dropdown.getByTitle(name)).toBeVisible({ timeout: 10_000 });
    await dropdown.getByTitle(name).click();
    await this.waitForTableLoad();
  }

  async clearPartnerFilter() {
    await this._clearSelect(this.partnerFilter);
  }

  /** Multi-select with removable tags. @param {...string} labels */
  async filterByStage(...labels) {
    await this._openDropdown(this.stageFilter);
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    for (const label of labels) {
      await dropdown.getByTitle(label).click();
    }
    await this.page.keyboard.press('Escape');
    await this.waitForTableLoad();
  }

  /**
   * Selects the first available Stage option, without assuming specific
   * label text — the exact live vocabulary in a given environment may be a
   * subset of the full STAGE_COLOR map. Returns the selected option's
   * label, or null if the filter has no options.
   */
  async filterByFirstAvailableStage() {
    await this._openDropdown(this.stageFilter);
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    const option = dropdown.locator('.ant-select-item-option').first();
    const hasOption = await option.isVisible().catch(() => false);
    if (!hasOption) {
      await this.page.keyboard.press('Escape');
      return null;
    }
    const label = (await option.textContent()) ?? '';
    await option.click();
    await this.page.keyboard.press('Escape');
    await this.waitForTableLoad();
    return label.trim();
  }

  async clearStageFilter() {
    await this._clearSelect(this.stageFilter);
  }

  // ── Table helpers ───────────────────────────────────────────────────────

  async getRowCount() {
    return this.page.locator('.ant-table-tbody .ant-table-row').count();
  }

  /**
   * Total company count across all pages — reads the pagination "total"
   * text, falling back to the on-page row count when pagination isn't
   * rendered.
   */
  async getTotalCount() {
    const totalText = this.page.locator('.ant-pagination-total-text');
    if (await totalText.count() === 0 || !(await totalText.isVisible())) {
      return this.getRowCount();
    }
    const text = (await totalText.textContent()) ?? '';
    const match = text.replace(/,/g, '').match(/\d+/);
    return match ? parseInt(match[0], 10) : await this.getRowCount();
  }

  /**
   * Returns the row whose text contains the subscriber/company name.
   * @param {string} name
   * @returns {import('@playwright/test').Locator}
   */
  row(name) {
    return this.page
      .locator('.ant-table-tbody .ant-table-row')
      .filter({ hasText: name });
  }

  // ── Row actions ─────────────────────────────────────────────────────────

  /** @param {string} name */
  viewContractsButton(name) {
    return this.row(name)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="profile"]') });
  }

  /** @param {string} name */
  async clickViewContracts(name) {
    await this.viewContractsButton(name).click();
    await this.page.locator('.ant-drawer-content').waitFor({ state: 'visible' });
  }

  // ── Header actions ──────────────────────────────────────────────────────

  async refresh() {
    await this.refreshBtn.click();
    await this.waitForTableLoad();
  }

  async clickExportCsv() {
    await this.exportCsvBtn.click();
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }

  /** @param {string} name */
  async expectRowVisible(name) {
    await expect(this.row(name)).toBeVisible();
  }

  async expectNoResults() {
    await expect(this.page.locator('.ant-empty')).toBeVisible();
  }
}

module.exports = { CompaniesPage };
