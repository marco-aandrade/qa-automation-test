// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Credentials list page (/credentials).
 *
 * Ant Design note: filter selects have no stable class/testid, and locating
 * them by their placeholder text breaks the moment a value is selected (the
 * placeholder disappears). Instead they're located by fixed position within
 * the filter toolbar (the container the search input shares with the three
 * selects), which stays stable across selection/clearing.
 */
class CredentialsPage {
  static URL = '/credentials';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.searchInput = page.getByPlaceholder('Search subscriber / type');

    // Toolbar = the flex row containing [search, Status, Type, Subscriber].
    this.filterToolbar = this.searchInput.locator('xpath=../../..');
    this.statusFilter     = this.filterToolbar.locator('.ant-select').nth(0);
    this.typeFilter       = this.filterToolbar.locator('.ant-select').nth(1);
    this.subscriberFilter = this.filterToolbar.locator('.ant-select').nth(2);

    this.refreshBtn       = page.getByRole('button', { name: /Refresh/ });
    this.exportCsvBtn     = page.getByRole('button', { name: 'Export CSV' });
    this.newCredentialBtn = page.getByRole('button', { name: 'New Credential' });
    this.table            = page.locator('.ant-table-wrapper');
    this.spinner          = page.locator('.ant-spin-spinning');
    this.pagination       = page.locator('.ant-pagination');

    // The page title renders as a plain styled <div>, not a semantic
    // <h1>/[role=heading] — getByRole('heading', ...) never matches it.
    // "Credentials" also appears in the breadcrumb; the title is the second
    // (last) exact-text match in DOM order.
    this.pageTitle = page.getByText('Credentials', { exact: true }).last();
  }

  // ── Navigation ──────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(CredentialsPage.URL);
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

  /** @param {string} term */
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
   * Valid labels: 'New' | 'Validated' | 'Expired' | 'Error' | 'Removed'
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
    for (const t of typeNames) {
      await dropdown.getByTitle(t).click();
    }
    await this.page.keyboard.press('Escape');
    await this.waitForTableLoad();
  }

  /**
   * Same virtualized-Ant-Design-list pattern already fixed for
   * CredentialModal.selectSubscriber() (confirmed live: this filter's
   * `.ant-select-selection-search-input` is a real search box — the
   * unfiltered dropdown only mounts the first couple of numeric-prefixed
   * subscribers, e.g. "1 - Monthly", "1 - TI", so a subscriber further down
   * the alphabet (e.g. "A1 Facilities Management") never mounts for a plain
   * `getByTitle(...).click()`). Typing into the select's own search input
   * narrows the option list, forcing the match to mount before it's clicked.
   * @param {string} name
   */
  async filterBySubscriber(name) {
    await this.subscriberFilter.click();
    await this.subscriberFilter.locator('input').fill(name);
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    await expect(dropdown.getByTitle(name)).toBeVisible({ timeout: 10_000 });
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
   * Returns the table row whose text contains credentialTitle.
   * @param {string} credentialTitle
   * @returns {import('@playwright/test').Locator}
   */
  row(credentialTitle) {
    return this.page
      .locator('.ant-table-tbody .ant-table-row')
      .filter({ hasText: credentialTitle });
  }

  /** @param {string} credentialTitle */
  async getStatus(credentialTitle) {
    return (await this.row(credentialTitle).locator('.ant-tag').textContent()) ?? '';
  }

  /**
   * Column order: Subscriber(0) Credential(1) Type(2) Status(3) Expires(4) Actions(5)
   * @param {string} credentialTitle
   */
  async getExpiresText(credentialTitle) {
    return (await this.row(credentialTitle).locator('td').nth(4).textContent()) ?? '';
  }

  /** Only present for wef_certificate credentials. @param {string} credentialTitle */
  async isDownloadCertificateVisible(credentialTitle) {
    return this.row(credentialTitle)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="download"]') })
      .isVisible();
  }

  // ── Row actions ──────────────────────────────────────────────────────────

  /** Clicks Validate and waits for the table to reload. @param {string} credentialTitle */
  async clickValidate(credentialTitle) {
    await this.row(credentialTitle)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="check-circle"]') })
      .click();
    await this.waitForTableLoad();
  }

  /** @param {string} credentialTitle */
  async clickEdit(credentialTitle) {
    await this.row(credentialTitle)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="edit"]') })
      .click();
  }

  /** Only available for wef_certificate type. @param {string} credentialTitle */
  async clickDownloadCertificate(credentialTitle) {
    await this.row(credentialTitle)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="download"]') })
      .click();
  }

  /** @param {string} credentialTitle */
  async clickDelete(credentialTitle) {
    await this.row(credentialTitle)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="delete"]') })
      .click();
  }

  async confirmDelete() {
    await this.page.locator('.ant-popconfirm .ant-btn-primary').click();
    await this.waitForTableLoad();
  }

  async cancelDelete() {
    await this.page.locator('.ant-popconfirm .ant-btn:not(.ant-btn-primary)').click();
  }

  // ── Header actions ──────────────────────────────────────────────────────

  async clickNewCredential() {
    await this.newCredentialBtn.click();
  }

  async clickExportCsv() {
    await this.exportCsvBtn.click();
  }

  async refresh() {
    await this.refreshBtn.click();
    await this.waitForTableLoad();
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }

  /** @param {string} credentialTitle */
  async expectRowVisible(credentialTitle) {
    await expect(this.row(credentialTitle)).toBeVisible();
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
const CREDENTIAL_STATUSES = ['New', 'Validated', 'Expired', 'Error', 'Removed'];

/**
 * The full credential vendor catalog, per
 * docs/features/backend/CloudConnectors/SpecificConnectors.feature (same
 * source as ConnectorsPage.CONNECTOR_VENDORS). Each entry names the env vars
 * that must all be set for that vendor to be considered "configured" in this
 * environment — see isVendorConfigured(). Only `searchTerm` values for
 * Office 365 ("Azure Application"), EntraId ("Microsoft Entra ID") and
 * NetDocuments are confirmed against the live app (.qa-run/03-bug-reports.md,
 * BUG-003/BUG-004); the rest are unconfirmed guesses at the Type select's
 * option value — same caveat as CONNECTOR_VENDORS, so any test against them
 * must gate on CredentialModal.hasTypeOption() rather than assume the guess
 * is right.
 */
const CREDENTIAL_VENDORS = [
  { label: 'Azure Audit',      searchTerm: 'Azure Audit',      envVars: ['AZURE_AUDIT_CLIENT_ID', 'AZURE_AUDIT_CLIENT_SECRET', 'AZURE_AUDIT_TENANT_ID'] },
  { label: 'Akamai',           searchTerm: 'Akamai',           envVars: ['AKAMAI_CLIENT_TOKEN', 'AKAMAI_CLIENT_SECRET', 'AKAMAI_CONFIG_ID', 'AKAMAI_ACCESS_TOKEN', 'AKAMAI_HOST'] },
  { label: 'Cisco Umbrella',   searchTerm: 'Cisco Umbrella',   envVars: ['CISCOUMBRELLA_CLIENT_ID', 'CISCOUMBRELLA_SECRET_ID', 'CISCOUMBRELLA_ORG_ID'] },
  { label: 'Office 365',       searchTerm: 'Azure Application', envVars: ['OFFICE365_TENANT_ID', 'OFFICE365_APPLICATION_ID', 'OFFICE365_SECRET_KEY'] },
  { label: 'Defender',         searchTerm: 'Defender',         envVars: ['DEFENDER_TENANT_ID', 'DEFENDER_APPLICATION_ID', 'DEFENDER_SECRET_KEY'] },
  { label: 'EntraId',          searchTerm: 'Microsoft Entra ID', envVars: ['ENTRAID_TENANT_ID', 'ENTRAID_APPLICATION_ID', 'ENTRAID_SECRET_KEY'] },
  { label: 'Cisco Duo',        searchTerm: 'Cisco Duo',        envVars: ['CISCODUO_CLIENT_ID', 'CISCODUO_SECRET_KEY', 'CISCODUO_BASE_URL'] },
  { label: 'AWS Cloud Trail',  searchTerm: 'AWS Cloud Trail',  envVars: ['AWS_CLOUDTRAIL_ACCOUNT_ID', 'AWS_CLOUDTRAIL_ACCESS_KEY_ID', 'AWS_CLOUDTRAIL_SECRET_ACCESS_KEY', 'AWS_CLOUDTRAIL_REGION', 'AWS_CLOUDTRAIL_BUCKET', 'AWS_CLOUDTRAIL_ORGANIZATION_ID'] },
  { label: 'Proofpoint',       searchTerm: 'Proofpoint',       envVars: ['PROOFPOINT_PRINCIPAL', 'PROOFPOINT_SECRET'] },
  { label: 'Mimecast',         searchTerm: 'Mimecast',         envVars: ['MIMECAST_CLIENT_ID', 'MIMECAST_SECRET_KEY', 'MIMECAST_APP_KEY', 'MIMECAST_ACCESS_KEY', 'MIMECAST_BASE_URL', 'MIMECAST_VERSION'] },
  { label: 'Sophos',           searchTerm: 'Sophos',           envVars: ['SOPHOS_CLIENT_ID', 'SOPHOS_CLIENT_SECRET', 'SOPHOS_TENANT_ID', 'SOPHOS_BASE_URL', 'SOPHOS_AUTH_URL'] },
  { label: 'Carbon Black',     searchTerm: 'Carbon Black',     envVars: ['CARBONBLACK_API_ID', 'CARBONBLACK_API_KEY', 'CARBONBLACK_ORG_KEY', 'CARBONBLACK_ORG_ID', 'CARBONBLACK_BASE_URL'] },
  { label: 'Google Workspace', searchTerm: 'Google Workspace', envVars: ['GOOGLE_WORKSPACE_KEY', 'GOOGLE_WORKSPACE_REFRESH_TOKEN'] },
  { label: 'Okta',             searchTerm: 'Okta',             envVars: ['OKTA_SECRET_KEY', 'OKTA_BASE_URL'] },
  { label: 'Sharefile',        searchTerm: 'Sharefile',        envVars: ['SHAREFILE_ACCESS_TOKEN', 'SHAREFILE_SUBDOMAIN', 'SHAREFILE_APICP'] },
  { label: 'Crowdstrike',      searchTerm: 'Crowdstrike',      envVars: ['CROWDSTRIKE_CLIENT_ID', 'CROWDSTRIKE_CLIENT_SECRET', 'CROWDSTRIKE_BASE_URL'] },
  { label: 'Sentinel One',     searchTerm: 'Sentinel One',     envVars: ['SENTINELONE_URL', 'SENTINELONE_KEY'] },
  { label: 'NetDocuments',     searchTerm: 'NetDocuments',     envVars: ['NETDOCUMENTS_APPLICATION_ID', 'NETDOCUMENTS_SECRET_KEY', 'NETDOCUMENTS_REPOSITORY_ID'] },
];

/**
 * True when every env var a vendor needs is set (checked at call time, not
 * import time, so it reflects whatever's in `.env` when the test actually runs).
 * @param {{envVars: string[]}} vendor
 */
function isVendorConfigured(vendor) {
  return vendor.envVars.every((name) => !!process.env[name]);
}

module.exports = { CredentialsPage, CREDENTIAL_STATUSES, CREDENTIAL_VENDORS, isVendorConfigured };
