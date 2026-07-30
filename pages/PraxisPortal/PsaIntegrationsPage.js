// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the PSA Integrations page (/psa-integrations).
 *
 * The Praxis Gherkin docs describe this domain as "Integrators" (Portal
 * bridge — GET /api/v1/portal/integrators) with a "crowdstrike-integrator"
 * example. The real backend router (portal_integrators.py) is PSA-only:
 * "Covers Halo, Autotask, ConnectWise, Zendesk and Freshservice via
 * devmsp's unified integrator backend." There is no separate "/integrators"
 * route and no crowdstrike-integrator entry — this IS the "Integrators"
 * screen. It is also distinct from the generic security-vendor catalog at
 * /integrations (CrowdStrike/SentinelOne/Okta/etc. — see IntegrationsPage.js),
 * which is a third, unrelated concept.
 *
 * Layout is an Ant `Card` grid, not a table — one card per PSA.
 */
class PsaIntegrationsPage {
  static URL = '/psa-integrations';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.refreshBtn = page.getByRole('button', { name: 'Refresh' });

    // Title also appears in the breadcrumb ("Operations / PSA Integrations");
    // the page heading is the last exact-text match in DOM order, same
    // reasoning as ConnectorsPage.pageTitle.
    this.pageTitle = page.getByText('PSA Integrations', { exact: true }).last();
  }

  // ── Navigation ──────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(PsaIntegrationsPage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.pageTitle).toBeVisible();
    await this.waitForCardsLoaded();
  }

  /**
   * The card grid itself renders immediately, but each card's
   * connected/not-connected badge and action buttons (Connect vs.
   * Configure/Disconnect) come from an async status fetch that resolves
   * after the page title is already visible. isConfigured() /
   * findConfiguredPsa() / findUnconfiguredPsa() read button counts
   * synchronously, so without this wait they can race that response —
   * observed live: a check for an already-connected PSA's "Configure"
   * button returned 0 because it ran before the status data arrived,
   * causing callers to treat an already-configured PSA as unconfigured.
   * Wait for the first card's action button to render before doing any
   * button-count-based reads.
   */
  async waitForCardsLoaded() {
    await expect(this.page.locator('.ant-card')).toHaveCount(PSA_INTEGRATORS.length);
    await this.page
      .locator('.ant-card')
      .first()
      .getByRole('button', { name: /\bConnect\b|\bConfigure\b/i })
      .waitFor({ state: 'visible' });
  }

  // ── Cards ───────────────────────────────────────────────────────────────

  /**
   * Returns the Card for a given PSA.
   * @param {string} psaLabel one of PSA_INTEGRATORS
   */
  card(psaLabel) {
    return this.page.locator('.ant-card').filter({ hasText: psaLabel });
  }

  /**
   * Matches the button whose accessible name is exactly "Connect" — a plain
   * substring/name match would also match a card's "Disconnect" button
   * (since "Disconnect" contains "Connect" as a substring), which caused
   * clickConnect() to silently hit Disconnect on already-configured cards.
   * Confirmed live: getByRole('button', { name: 'Connect' }) on a connected
   * PSA's card resolved to its "Disconnect" button.
   */
  connectButton(psaLabel) {
    return this.card(psaLabel).getByRole('button', { name: /\bConnect\b/i });
  }

  configureButton(psaLabel) {
    return this.card(psaLabel).getByRole('button', { name: 'Configure' });
  }

  disconnectButton(psaLabel) {
    return this.card(psaLabel).getByRole('button', { name: 'Disconnect' });
  }

  /** @param {string} psaLabel */
  async isConfigured(psaLabel) {
    return (await this.configureButton(psaLabel).count()) > 0;
  }

  /** First PSA label that is already configured, or null if none are. */
  async findConfiguredPsa() {
    for (const label of PSA_INTEGRATORS) {
      if (await this.isConfigured(label)) return label;
    }
    return null;
  }

  /** First PSA label that is not yet configured, or null if all are. */
  async findUnconfiguredPsa() {
    for (const label of PSA_INTEGRATORS) {
      if (!(await this.isConfigured(label))) return label;
    }
    return null;
  }

  // ── Actions ─────────────────────────────────────────────────────────────

  /** @param {string} psaLabel */
  async clickConnect(psaLabel) {
    await this.connectButton(psaLabel).click();
    await this.waitForModal();
  }

  /** @param {string} psaLabel */
  async clickConfigure(psaLabel) {
    await this.configureButton(psaLabel).click();
    await this.waitForModal();
  }

  async waitForModal() {
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  /** @param {string} psaLabel */
  async clickDisconnect(psaLabel) {
    await this.disconnectButton(psaLabel).click();
    await this.disconnectConfirmModal.waitFor({ state: 'visible' });
  }

  get disconnectConfirmModal() {
    return this.page.locator('.ant-modal-confirm');
  }

  /** @param {string} psaLabel */
  async confirmDisconnect(psaLabel) {
    await expect(this.disconnectConfirmModal).toContainText(`Disconnect ${psaLabel}?`);
    await this.disconnectConfirmModal.getByRole('button', { name: 'Disconnect' }).click();
  }

  async cancelDisconnect() {
    await this.disconnectConfirmModal.getByRole('button', { name: 'Cancel' }).click();
  }

  async refresh() {
    await this.refreshBtn.click();
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectVisible() {
    await expect(this.pageTitle).toBeVisible();
  }

  /** @param {string} psaLabel */
  async expectCardVisible(psaLabel) {
    await expect(this.card(psaLabel)).toBeVisible();
  }
}

/**
 * The five PSA card labels rendered on this page. Verified against the live
 * app (PSA Integrations page + Connect modal title): the product's real
 * label is "HaloPSA", not "Halo" — the card header, the "Connect HaloPSA" /
 * "Configure HaloPSA" modal title, and the Disconnect confirm dialog
 * ("Disconnect HaloPSA?") all use the full "HaloPSA" label.
 */
const PSA_INTEGRATORS = ['HaloPSA', 'Autotask', 'ConnectWise', 'Zendesk', 'Freshservice'];

module.exports = { PsaIntegrationsPage, PSA_INTEGRATORS };
