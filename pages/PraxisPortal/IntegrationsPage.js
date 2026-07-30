// @ts-check
import { BasePage } from './BasePage.js';

/**
 * IntegrationsPage — /integrations, /integrations/[slug]
 *
 * Tenant-scoped integration catalog: vendor/product cards grouped by
 * capability domain, each showing auth type + "configured"/"Not configured"/
 * "Coming soon" status. Clicking a card (unless "deferred"/coming-soon)
 * navigates to /integrations/[slug] where the tenant can add a connection,
 * inspect its abilities, and view its audit trail.
 *
 * Cross-checked against frontend/app/integrations/page.tsx and
 * frontend/app/integrations/[slug]/page.tsx — several fields on the
 * originally-authored version of this POM did not match the real DOM at
 * all (corrected below):
 *   - Heading is `<Typography.Title level={2}>` (h2), not h1.
 *   - There is no "category" Select — filtering is by "domain" (a Select
 *     with placeholder "All domains"), a status Segmented ("Available" /
 *     "Coming soon" / "All"), and a "configured only" Segmented.
 *   - Cards are plain antd `<Card>`s (optionally wrapped in a `<Link>`),
 *     not anything classed "IntegrationTile".
 *   - The detail page's primary action button reads "New connection", not
 *     "Configure" — it opens `ConfigureDrawer` (components/integrations/ConfigureDrawer.tsx).
 *   - There is no literal "supported connector types" UI text/section
 *     anywhere in this build. The closest UI equivalent to that concept
 *     (per cribl_and_ingestion.feature's "integrator's supported connector
 *     types" scenario) is the detail page's "Abilities" tab, which lists
 *     the abilities (actions) available for that integration/provider.
 */
export class IntegrationsPage extends BasePage {
  static URL = '/integrations';

  constructor(page) {
    super(page);
  }

  // ── Selectors — catalog list (/integrations) ────────────────────────────

  get pageHeading()  { return this.page.getByRole('heading', { level: 2, name: 'Integrations' }); }
  get searchInput()  { return this.page.getByPlaceholder('Search vendor or product'); }
  get domainFilter() { return this.page.locator('.ant-select').first(); }
  get statusSegmented()     { return this.page.locator('.ant-segmented').filter({ hasText: 'Available' }); }
  get configuredSegmented() { return this.page.locator('.ant-segmented').filter({ hasText: 'Configured' }); }
  get integrationCards() { return this.page.locator('.ant-card'); }
  get emptyState()   { return this.page.locator('.ant-empty'); }

  /** @param {string} vendorOrProduct visible card text (vendor or product name) */
  card(vendorOrProduct) {
    return this.integrationCards.filter({ hasText: vendorOrProduct });
  }

  // ── Selectors — detail page (/integrations/[slug]) ──────────────────────

  get detailHeading()        { return this.page.getByRole('heading', { level: 2 }); }
  get newConnectionButton()  { return this.page.getByRole('button', { name: 'New connection' }); }
  get connectionsTab()       { return this.page.getByRole('tab', { name: /connections/i }); }
  get abilitiesTab()         { return this.page.getByRole('tab', { name: /abilities/i }); }
  get auditTab()             { return this.page.getByRole('tab', { name: /audit/i }); }
  get activeTabPanel()       { return this.page.locator('.ant-tabs-tabpane-active'); }
  get unknownIntegrationAlert() { return this.page.locator('.ant-alert').filter({ hasText: /unknown integration/i }); }

  // Configure ("New connection") drawer
  get configureDrawer()   { return this.page.locator('.ant-drawer-content'); }
  get instanceNameInput() { return this.configureDrawer.getByPlaceholder('e.g. production-tenant'); }
  get secretInput()       { return this.configureDrawer.getByPlaceholder(/paste credential/i); }
  get oauthAuthorizeButton()     { return this.configureDrawer.getByRole('button', { name: /authorize with oauth/i }); }
  get saveWithoutTestingButton() { return this.configureDrawer.getByRole('button', { name: /save without testing/i }); }
  get saveAndTestButton()        { return this.configureDrawer.getByRole('button', { name: /save and test/i }); }
  get drawerCancelButton()       { return this.configureDrawer.getByRole('button', { name: 'Cancel' }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(IntegrationsPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async gotoIntegrationDetail(slug) {
    await this.page.goto(`/integrations/${slug}`);
    await this.waitForPageLoad();
  }

  async search(term) {
    await this.searchInput.fill(term);
    await this.page.waitForTimeout(300);
  }

  async clearSearch() {
    await this.searchInput.clear();
    await this.page.waitForTimeout(300);
  }

  async openIntegration(vendorOrProduct) {
    await this.card(vendorOrProduct).first().click();
    await this.waitForPageLoad();
  }

  async openNewConnectionDrawer() {
    await this.newConnectionButton.click();
    await this.waitForDrawer();
  }

  async openAbilitiesTab() {
    await this.abilitiesTab.click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectIntegrationsPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectCatalogLoaded() {
    await this.integrationCards.first().waitFor({ state: 'visible', timeout: 10_000 });
  }

  /**
   * The card grid loads asynchronously after the (static) page heading
   * renders, so counting `integrationCards` immediately after `goto()` is
   * racy — it can read 0 while the catalog API call is still in flight,
   * which is indistinguishable from a genuinely empty catalog. Wait for
   * whichever settles first: at least one card, or the `.ant-empty` state.
   */
  async waitForCatalogSettled() {
    await Promise.race([
      this.integrationCards.first().waitFor({ state: 'visible', timeout: 10_000 }).catch(() => {}),
      this.emptyState.waitFor({ state: 'visible', timeout: 10_000 }).catch(() => {}),
    ]);
  }
}
