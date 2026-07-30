// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Exceptions page (/exceptions) — detection
 * exclusions across all subscribers ("Mirrors the Drupal operations/
 * exception flow", per the source comment). Confirmed as the correct real
 * screen for "Exceptions" — a *different*, unrelated feature from
 * SuppressionRulesPage.js's /admin/suppression ("Suppression Rules": regex
 * auto-close/suppress/reduce-severity rules for raw detections). Do not
 * conflate the two: /exceptions has no Condition/expires_at SuppressionRule
 * model behind it — it proxies a legacy Portal service
 * (backend/app/api/routes/portal_exceptions.py → devmsp-backend).
 *
 * Table columns (DOM order): Subscriber(0) Detection(1) Condition(2)
 * Period(3) Status(4) Actions(5). "Subscriber" shows company + partner name
 * (company_id === 0 renders as "Global"). "Condition" is a SQL-like string
 * rendered in a `<Text code>` span. "Period" is a start → end range.
 *
 * No backend tier gating exists for this screen (any authenticated tier can
 * view/CRUD it) — same no-gating pattern as Cribl/PSA/Assets/DUC Library.
 *
 * The backend exposes GET /api/v1/portal/exceptions/validate (an Aurora
 * Humio dry-run), but there is NO Validate or Preview button wired up in
 * this UI, despite both being described in the legacy Partner/Revamp Portal
 * Gherkin docs — that endpoint is currently dead from the frontend.
 */
class ExceptionsPage {
  static URL = '/exceptions';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.searchInput = page.getByPlaceholder('Search detection / condition / subscriber');

    // NOTE: both filters used to be keyed off their
    // `.ant-select-selection-placeholder` text (e.g. hasText: /^Detection$/)
    // — but AntD removes that placeholder span from the DOM entirely as
    // soon as any value is selected (replaced by
    // `.ant-select-selection-item`/`-overflow`), so any placeholder-based
    // locator resolves to zero elements post-selection. That's exactly
    // what broke `_clearSelect()`'s `filter.hover()` for Detection (called
    // *after* filterByDetection() already picked a value) and what broke
    // the Subscriber locator outright (see below). Target both selects by
    // their stable AntD modifier classes instead, which don't change
    // based on selection state.
    //
    // Detection is `.ant-select-multiple.ant-select-allow-clear`, plain
    // (not a tree-select). Verified live: the tenant switcher and the
    // pagination "page size" select are both `.ant-select-single`, so
    // `:not(.ant-tree-select)` combined with `.ant-select-multiple` is
    // enough to uniquely identify it without needing `.ant-select-sm`
    // exclusions.
    this.detectionFilter = page.locator('.ant-select-multiple.ant-select-allow-clear:not(.ant-tree-select)');
    // Subscriber was previously assumed to be a single-value
    // `.ant-select-single` — verified live that it is actually an AntD
    // TreeSelect (`.ant-tree-select`) rendered as a *multi*-select (it
    // summarizes selections as "N subscriber selected" rather than
    // showing removable tags), so `.ant-select-single...` never matched
    // anything, at any point (selected or not) — that's the actual cause
    // of the `selector_not_found`/timeout failures, not a
    // selected-vs-unselected timing issue. `.ant-tree-select` is unique
    // to this field on the page.
    this.subscriberFilter = page.locator('.ant-select.ant-tree-select');

    this.refreshBtn     = page.getByRole('button', { name: /Refresh/ });
    this.exportCsvBtn   = page.getByRole('button', { name: /Export CSV/ });
    this.newExceptionBtn = page.getByRole('button', { name: 'New Exception' });

    // `.first()` is required, not cosmetic: each expanded "Detection Use
    // Case" group row renders its own exception list as a *nested* AntD
    // Table (own `.ant-table-wrapper`) inside a `.ant-table-cell` of the
    // outer grouping table — verified live once expandAllGroups() runs.
    // Without `.first()` this resolves to 2 elements and any assertion
    // against it throws a strict-mode violation as soon as a group is
    // expanded (which now happens automatically — see
    // expandAllGroups()/waitForTableLoad()). The outer wrapper's opening
    // tag always precedes the nested one in DOM order, so `.first()`
    // reliably means "the real outer table".
    this.table   = page.locator('.ant-table-wrapper').first();
    this.spinner = page.locator('.ant-spin-spinning');

    // Page title also appears in the breadcrumb ("Operations / Exceptions");
    // the heading is the last exact-text match in DOM order, same reasoning
    // as ConnectorsPage.pageTitle.
    this.pageTitle = page.getByText('Exceptions', { exact: true }).last();
  }

  // ── Navigation ──────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(ExceptionsPage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.pageTitle).toBeVisible();
    await this.waitForTableLoad();
  }

  async waitForTableLoad() {
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
    await this.expandAllGroups();
  }

  /**
   * The table groups every exception under a collapsed "Detection Use
   * Case" summary row (e.g. "Ungrouped 100") — verified live that AntD
   * keeps the actual per-exception rows (the ones with Subscriber/
   * Detection/Condition/... cells and row actions) out of the DOM
   * entirely until that group is expanded. Any row-by-text lookup
   * (row(), expectRowVisible()) or row-count/row-content assertion needs
   * the groups expanded first, or it silently sees zero matching rows —
   * this was the direct cause of several `selector_not_found` failures
   * against `.ant-table-tbody .ant-table-row`. Called from
   * waitForTableLoad() so every table-mutating action (goto, search,
   * filter, clear-filter, refresh) re-expands newly rendered groups.
   */
  async expandAllGroups() {
    const expandBtn = this.page.getByRole('button', { name: 'Expand row' });
    let remaining = await expandBtn.count();
    while (remaining > 0) {
      await expandBtn.first().click();
      await expect(expandBtn).toHaveCount(remaining - 1);
      remaining = await expandBtn.count();
    }
  }

  // ── Filtering ───────────────────────────────────────────────────────────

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
   * Multi-select with removable tags. This is a `showSearch` AntD select
   * over the full platform detection list, which is long enough that not
   * every detection is present in the dropdown's initial (unsearched)
   * render — verified live that some valid, real detection names only
   * appear once typed into the select's own search input, same as
   * filterBySubscriber() already does. Typing each label before clicking
   * it is therefore required, not just a resiliency nicety.
   * @param {...string} labels
   */
  async filterByDetection(...labels) {
    await this.detectionFilter.click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    for (const label of labels) {
      await this.detectionFilter.locator('input').fill(label);
      await expect(dropdown.getByTitle(label)).toBeVisible({ timeout: 10_000 });
      await dropdown.getByTitle(label).click();
    }
    await this.page.keyboard.press('Escape');
    await this.waitForTableLoad();
  }

  /** Single showSearch select. @param {string} name */
  async filterBySubscriber(name) {
    await this.subscriberFilter.click();
    await this.subscriberFilter.locator('input').fill(name);
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    await expect(dropdown.getByTitle(name)).toBeVisible({ timeout: 10_000 });
    await dropdown.getByTitle(name).click();
    await this.waitForTableLoad();
  }

  /** @param {import('@playwright/test').Locator} filter */
  async _clearSelect(filter) {
    const tagRemove = filter.locator('.ant-select-selection-item-remove');
    let count = await tagRemove.count();
    if (count > 0) {
      while (count > 0) {
        await tagRemove.first().click();
        count = await tagRemove.count();
      }
    } else {
      await filter.hover();
      await filter.locator('.ant-select-clear').click();
    }
    await this.waitForTableLoad();
  }

  async clearDetectionFilter()  { await this._clearSelect(this.detectionFilter); }
  async clearSubscriberFilter() { await this._clearSelect(this.subscriberFilter); }

  // ── Table helpers ───────────────────────────────────────────────────────

  async getRowCount() {
    return this.page.locator('.ant-table-tbody .ant-table-row').count();
  }

  /**
   * Total exception count across all pages — reads the pagination "total"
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
   * Returns the row whose text contains the given detection name (or any
   * other visible row text, e.g. subscriber/condition substring).
   *
   * `.first()` is intentional: shared detections like "Attack Against
   * Endpoint" have one exception row per subscriber, so `hasText` alone
   * can resolve to several rows (verified live: 5 for the Vijilan role)
   * and throw a Playwright strict-mode violation. Callers here (Related
   * exceptions / Edit / Remove row actions, expectRowVisible) only need
   * *a* representative row for that detection, not a specific one.
   * @param {string} text
   * @returns {import('@playwright/test').Locator}
   */
  row(text) {
    return this.page
      .locator('.ant-table-tbody .ant-table-row')
      .filter({ hasText: text })
      .first();
  }

  /** @param {string} text */
  async getStatus(text) {
    return (await this.row(text).locator('.ant-tag').textContent()) ?? '';
  }

  // ── Row actions ─────────────────────────────────────────────────────────

  /** "Related exceptions" icon button — opens a modal of same-detection exceptions. */
  relatedExceptionsButton(text) {
    return this.row(text)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="branches"]') });
  }

  /** @param {string} text */
  async clickRelatedExceptions(text) {
    await this.relatedExceptionsButton(text).click();
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  editButton(text) {
    return this.row(text)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="edit"]') });
  }

  /**
   * Confirmed live: Edit no longer opens an `.ant-modal-content` -- it
   * navigates to /exceptions/:id/edit (see ExceptionEditPage.js).
   * @param {string} text
   */
  async clickEdit(text) {
    await this.editButton(text).click();
    await this.page.waitForURL(/\/exceptions\/\d+\/edit/, { timeout: 10_000 });
  }

  removeButton(text) {
    return this.row(text)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="delete"]') });
  }

  /** @param {string} text */
  async clickRemove(text) {
    await this.removeButton(text).click();
  }

  get removePopconfirm() {
    return this.page.locator('.ant-popconfirm, .ant-popover').filter({ hasText: /Remove this exception/i });
  }

  async confirmRemove() {
    await this.removePopconfirm.locator('.ant-btn-primary').click();
    await this.waitForTableLoad();
  }

  async cancelRemove() {
    await this.removePopconfirm.locator('.ant-btn:not(.ant-btn-primary)').click();
  }

  // ── Header actions ──────────────────────────────────────────────────────

  async refresh() {
    await this.refreshBtn.click();
    await this.waitForTableLoad();
  }

  async clickExportCsv() {
    await this.exportCsvBtn.click();
  }

  /**
   * Confirmed live: "New Exception" no longer opens an `.ant-modal-content`
   * -- it navigates to /exceptions/new (see ExceptionEditPage.js).
   */
  async clickNewException() {
    await this.newExceptionBtn.click();
    await this.page.waitForURL(/\/exceptions\/new/, { timeout: 10_000 });
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }

  /** @param {string} text */
  async expectRowVisible(text) {
    await expect(this.row(text)).toBeVisible();
  }

  async expectNoResults() {
    await expect(this.page.locator('.ant-empty')).toBeVisible();
  }
}

module.exports = { ExceptionsPage };
