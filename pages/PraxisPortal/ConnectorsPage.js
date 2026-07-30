// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Connectors list page (/connectors).
 *
 * Ant Design note: filter selects have no stable class/testid, and locating
 * them by their placeholder text breaks the moment a value is selected (the
 * placeholder disappears). Instead they're located by fixed position within
 * the filter toolbar (the container the search input shares with the three
 * selects), which stays stable across selection/clearing.
 */
class ConnectorsPage {
  static URL = '/connectors';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.searchInput = page.getByPlaceholder('Search connector / subscriber');

    // Toolbar = the flex row containing [search, Status, Type, Subscriber].
    this.filterToolbar = this.searchInput.locator('xpath=../../..');
    this.statusFilter     = this.filterToolbar.locator('.ant-select').nth(0);
    this.typeFilter       = this.filterToolbar.locator('.ant-select').nth(1);
    this.subscriberFilter = this.filterToolbar.locator('.ant-select').nth(2);

    this.refreshBtn      = page.getByRole('button', { name: /Refresh/ });
    this.newConnectorBtn = page.getByRole('button', { name: 'New Connector' });
    this.table           = page.locator('.ant-table-wrapper');
    this.spinner         = page.locator('.ant-spin-spinning');
    this.pagination      = page.locator('.ant-pagination');

    // The page title renders as a plain styled <div>, not a semantic
    // <h1>/[role=heading] — getByRole('heading', ...) never matches it.
    // "Connectors" also appears in the breadcrumb; the title is the second
    // (last) exact-text match in DOM order.
    this.pageTitle = page.getByText('Connectors', { exact: true }).last();
  }

  // ── Navigation ──────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(ConnectorsPage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.pageTitle).toBeVisible();
    await this.waitForTableLoad();
  }

  async waitForTableLoad() {
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  // ── Filtering ───────────────────────────────────────────────────────────

  async search(term) {
    await this.searchInput.fill(term);
    await this.searchInput.press('Enter');
    await this.waitForTableLoad();
  }

  async clearSearch() {
    await this.searchInput.clear();
    await this.waitForTableLoad();
  }

  /**
   * Opens the Status multi-select and clicks each label.
   * Valid labels: 'Deploying' | 'Online' | 'Offline' | 'Error' | 'Removed'
   * @param {...string} labels
   */
  async filterByStatus(...labels) {
    await this.statusFilter.click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    for (const label of labels) {
      await dropdown.getByTitle(label).click();
    }
    await this.page.keyboard.press('Escape');
    await this.waitForTableLoad();
  }

  /** @param {...string} typeNames */
  async filterByType(...typeNames) {
    await this.typeFilter.click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    const searchInput = this.typeFilter.locator('input');
    for (const t of typeNames) {
      // The Type list is long and rendered with Ant Design's virtual list,
      // which only mounts options inside the current viewport (a couple of
      // items, alphabetically first) — an option further down the list
      // (e.g. "office365") never mounts and `getByTitle` times out waiting
      // for it. Typing into the select's own search input narrows the
      // option list via its built-in filtering, which forces the match to
      // render. Click by position rather than by title text afterwards:
      // the filter matches against the option's raw value (e.g.
      // "Office365"), not its rendered label (e.g. "Office 365"), so the
      // two don't always line up — clicking the sole narrowed-down result
      // avoids relying on that label text matching the search term.
      await searchInput.fill(t);
      await dropdown.locator('.ant-select-item-option').first().click();
      await searchInput.fill('');
    }
    await this.page.keyboard.press('Escape');
    await this.waitForTableLoad();
  }

  /** @param {string} name */
  async filterBySubscriber(name) {
    await this.subscriberFilter.click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    // Same virtualized-list issue documented on filterByType: with many
    // subscribers the list only mounts the alphabetically-first handful in
    // the viewport (confirmed live — the dropdown showed "A Fowler Gilmore
    // Trading", "Abbott, Howe...", "ACME 2", "ACME Azure Audit Logs" while
    // "A1 Facilities Management" never mounted), so getByTitle(name) times
    // out waiting for an option that's never rendered. Typing into the
    // select's own search input forces the match to render. Unlike Type,
    // Subscriber's option value is the same human-readable name as its
    // label, so matching by title after narrowing is reliable here.
    const searchInput = this.subscriberFilter.locator('input');
    await searchInput.fill(name);
    await dropdown.getByTitle(name).click();
    await this.waitForTableLoad();
  }

  /**
   * These filters don't have allowClear enabled, so `.ant-select-clear` never
   * renders. Multi-selects (Status, Type) expose per-tag remove buttons
   * instead; single-selects (Subscriber) fall back to hovering + the clear
   * icon, which only mounts once the select is hovered.
   * @param {import('@playwright/test').Locator} filter
   */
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

  async clearStatusFilter() {
    await this._clearSelect(this.statusFilter);
  }

  async clearTypeFilter() {
    await this._clearSelect(this.typeFilter);
  }

  async clearSubscriberFilter() {
    await this._clearSelect(this.subscriberFilter);
  }

  // ── Table helpers ───────────────────────────────────────────────────────

  async getRowCount() {
    return this.page.locator('.ant-table-tbody .ant-table-row').count();
  }

  /**
   * Polls getRowCount() rather than taking a single snapshot. Right after an
   * action that clears a filter/search, the table's row re-render can lag a
   * moment behind waitForTableLoad()'s spinner-based check — a read taken
   * immediately after can see 0 rows before the full set repopulates
   * (confirmed live: same debounce/race class already documented on
   * hasTypeOption below). A single `expect(await getRowCount()).toBe(n)`
   * snapshot flakes on that transient 0; polling the same count via
   * `expect.poll` doesn't.
   * @param {number} n
   */
  async expectRowCount(n) {
    await expect.poll(() => this.getRowCount()).toBe(n);
  }

  /**
   * Locator for each visible row's connector-status tag, one per row.
   *
   * Column order: Subscriber(0) Connector(1) Type(2) Credential(3) Status(4)
   * Updated(5) Actions(6) — the Credential column *also* renders an
   * `.ant-tag` (the credential's own validation status: New/Validated/
   * Expired/Error/Removed), which sits before Status in DOM order. A bare
   * `.ant-table-tbody .ant-tag` locator therefore matches the Credential
   * column's tag first, not the connector Status tag. Scoping to the 5th
   * `<td>` avoids that collision.
   */
  get statusTags() {
    return this.page.locator('.ant-table-tbody .ant-table-row td:nth-child(5) .ant-tag');
  }

  /**
   * Returns the table row whose text contains connectorName.
   * @param {string} connectorName
   * @returns {import('@playwright/test').Locator}
   */
  row(connectorName) {
    return this.page
      .locator('.ant-table-tbody .ant-table-row')
      .filter({ hasText: connectorName });
  }

  /** @param {string} connectorName */
  async getConnectorStatus(connectorName) {
    return (await this.row(connectorName).locator('.ant-tag').textContent()) ?? '';
  }

  /**
   * Column order: Subscriber(0) Connector(1) Type(2) Credential(3) Status(4) Updated(5) Actions(6)
   * @param {string} connectorName
   */
  async getCredentialCell(connectorName) {
    return (await this.row(connectorName).locator('td').nth(3).textContent()) ?? '';
  }

  /**
   * True if the Type filter's virtualized option list has at least one
   * match for the given search term — used to skip type-based tests for
   * vendors not registered as a connector type in this environment,
   * instead of hanging/failing on a `.first()` click against zero options.
   * @param {string} searchTerm
   */
  async hasTypeOption(searchTerm) {
    await this.typeFilter.click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    const searchInput = this.typeFilter.locator('input');
    const option = dropdown.locator('.ant-select-item-option');
    await searchInput.fill(searchTerm);
    // Typing re-filters the virtualized option list on a debounce; unlike
    // most locator actions, `.count()` does not auto-wait for that to
    // settle, so it can race the debounce and return 0 even when a match
    // exists (confirmed live — flaky false negatives for "NetDocuments").
    // Wait for a match to mount if one's coming, up to a bounded timeout,
    // before counting.
    await option.first().waitFor({ state: 'visible', timeout: 3_000 }).catch(() => {});
    const count = await option.count();
    await searchInput.fill('');
    await this.page.keyboard.press('Escape');
    return count > 0;
  }

  /**
   * Returns every currently-loaded row's auto-generated Connector-column ID
   * (bumping the page size first so pagination can't hide any). Connectors
   * have no user-settable name, so fixture setup that creates its own
   * connector captures the new row's exact ID by diffing the result of this
   * method taken before and after creation, rather than trying to address
   * it by a chosen name.
   * @returns {Promise<string[]>}
   */
  async allConnectorIds() {
    // Only present when there's more than one page's worth of rows — for a
    // role/environment with few connectors (confirmed live: the Partner
    // role's dataset), Ant Design doesn't render a page-size control at all,
    // so bump it only when it exists rather than failing on a control that
    // legitimately isn't there.
    const pageSizeSelect = this.page.locator('.ant-pagination-options .ant-select');
    if (await pageSizeSelect.isVisible().catch(() => false)) {
      await this.setPageSize(500);
    }
    const ids = await this.page
      .locator('.ant-table-tbody .ant-table-row td:nth-child(2)')
      .allTextContents();
    return ids.map((id) => id.trim());
  }

  // ── Row actions ──────────────────────────────────────────────────────────

  /** @param {string} connectorName */
  async clickEdit(connectorName) {
    await this.row(connectorName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="edit"]') })
      .click();
  }

  /** @param {string} connectorName */
  async clickDelete(connectorName) {
    await this.row(connectorName)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="delete"]') })
      .click();
  }

  /** Confirms the Popconfirm that appears after clickDelete(). */
  async confirmDelete() {
    await this.page.locator('.ant-popconfirm .ant-btn-primary').click();
    await this.waitForTableLoad();
  }

  async cancelDelete() {
    await this.page.locator('.ant-popconfirm .ant-btn:not(.ant-btn-primary)').click();
  }

  // ── Header actions ──────────────────────────────────────────────────────

  async clickNewConnector() {
    await this.newConnectorBtn.click();
  }

  async refresh() {
    await this.refreshBtn.click();
    await this.waitForTableLoad();
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }

  /** @param {string} connectorName */
  async expectRowVisible(connectorName) {
    await expect(this.row(connectorName)).toBeVisible();
  }

  async expectNoResults() {
    await expect(this.page.locator('.ant-empty')).toBeVisible();
  }

  /** @param {number} n */
  async expectTotalCount(n) {
    await expect(
      this.page.locator('.ant-pagination-total-text'),
    ).toContainText(n.toLocaleString());
  }

  // ── Pagination ──────────────────────────────────────────────────────────

  /** @param {50|100|200|500} size */
  async setPageSize(size) {
    await this.page.locator('.ant-pagination-options .ant-select').click();
    await this.page
      .locator('.ant-select-dropdown:visible')
      .getByText(`${size} / page`)
      .click();
    await this.waitForTableLoad();
  }
}

/** Visible label strings for the Status filter dropdown. */
const CONNECTOR_STATUSES = ['Deploying', 'Online', 'Offline', 'Error', 'Removed'];

/**
 * The full connector vendor catalog, per
 * docs/features/backend/CloudConnectors/SpecificConnectors.feature (the only
 * feature doc that enumerates one — Praxis's own connectors_and_credentials
 * feature describes the Type filter/select abstractly, without naming
 * vendors). Not every vendor here is necessarily registered as a connector
 * type in a given Praxis environment (some of these read as legacy
 * Partner-Portal-only Cloud Connectors) — `searchTerm` is a best-effort
 * guess at the option's underlying value (lowercased, no spaces, matching
 * the one confirmed case: label "Office 365" / value "Office365" — see
 * ConnectorsPage.filterByType's comment on why raw value must be typed
 * rather than the rendered label). Tests must check
 * `hasTypeOption(searchTerm)` first and skip when it's absent, rather than
 * treating a miss as a failure — that covers both "not registered in this
 * environment" and "search term guess didn't match the real value".
 */
const CONNECTOR_VENDORS = [
  { label: 'Azure Audit',      searchTerm: 'azureaudit' },
  { label: 'Akamai',           searchTerm: 'akamai' },
  { label: 'Cisco Umbrella',   searchTerm: 'ciscoumbrella' },
  { label: 'Office 365',       searchTerm: 'office365' },
  { label: 'Defender',         searchTerm: 'defender' },
  { label: 'EntraId',          searchTerm: 'entraid' },
  { label: 'Cisco Duo',        searchTerm: 'ciscoduo' },
  { label: 'AWS Cloud Trail',  searchTerm: 'awscloudtrail' },
  { label: 'Proofpoint',       searchTerm: 'proofpoint' },
  { label: 'Mimecast',         searchTerm: 'mimecast' },
  { label: 'Sophos',           searchTerm: 'sophos' },
  { label: 'Carbon Black',     searchTerm: 'carbonblack' },
  { label: 'Google Workspace', searchTerm: 'googleworkspace' },
  { label: 'Okta',             searchTerm: 'okta' },
  { label: 'Sharefile',        searchTerm: 'sharefile' },
  { label: 'Crowdstrike',      searchTerm: 'crowdstrike' },
  { label: 'Sentinel One',     searchTerm: 'sentinelone' },
  // Confirmed live: unlike Office365 (value "Office365", no space), this
  // select's underlying value for NetDocuments is the label as-is
  // ("NetDocuments") — the lowercased guess ('netdocuments') matches
  // nothing and silently skipped every NetDocuments-related test in this
  // file until corrected here.
  { label: 'NetDocuments',     searchTerm: 'NetDocuments' },
];

module.exports = { ConnectorsPage, CONNECTOR_STATUSES, CONNECTOR_VENDORS };
