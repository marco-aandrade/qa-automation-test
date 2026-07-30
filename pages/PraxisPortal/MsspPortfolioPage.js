// @ts-check
import { BasePage } from './BasePage.js';

/**
 * MsspPortfolioPage — /admin/mssp, /admin/mssp/[tenantId], and the partner
 * provisioning wizard at /onboarding/partner.
 *
 * Cross-checked against the live frontend (app/admin/mssp/page.tsx,
 * app/admin/mssp/[tenantId]/page.tsx, app/onboarding/partner/page.tsx). The
 * original page object was written speculatively and did NOT match the
 * real DOM — corrected here:
 *   - The portfolio page's heading is an AntD `<Typography.Title
 *     level={3}>` ("MSSP Portfolio Dashboard"), not an `<h1>`.
 *   - The tenant table IS a genuine AntD `<Table>` here (unlike most other
 *     hand-rolled pages in this suite) — `.ant-table-row` is correct.
 *   - There is NO search input, status/tier filter, or "Add Tenant" button
 *     anywhere on this page — it is purely a KPI-card row + a read-only
 *     tenant table with a per-row "View" button. Portfolio stats are:
 *     Total Tenants, Avg Health Score, Total Open, Critical Open, At Risk
 *     Tenants — there is no "Active Tenants" stat.
 *   - The tenant detail page's heading is a plain `<h2>` (not AntD), and
 *     the page has NO Integrations/Users/Billing tabs, no Edit button, and
 *     no Suspend button — it is a KPI-card row plus a read-only incidents
 *     list, and a single "Onboard customer" button
 *     (`data-testid="mssp-onboard-customer"`) that navigates to
 *     `/onboarding/customer`, for onboarding a *customer* under this
 *     partner — not for editing/suspending the partner tenant itself.
 *   - Provisioning a brand-new PARTNER tenant is NOT done from
 *     `/admin/mssp` at all (no button there triggers it) — it is a
 *     separate 6-step wizard at `/onboarding/partner` (Profile → Operating
 *     model → Managed customers → Integrations → Escalation → Branding),
 *     reachable in the live app via the `/onboarding` hub. Visiting the
 *     wizard immediately POSTs `/api/v1/onboarding/partner/start`, which
 *     only creates a resumable *draft* (harmless, comparable to an
 *     abandoned shopping cart) — the real, consequential
 *     `POST /api/v1/provisioning`-equivalent call only fires from the
 *     final step's "Go-live" button, which this suite never clicks.
 */
export class MsspPortfolioPage extends BasePage {
  static URL = '/admin/mssp';
  static PARTNER_WIZARD_URL = '/onboarding/partner';

  constructor(page) {
    super(page);
  }

  // ── Portfolio page ───────────────────────────────────────────────────────

  get pageHeading()          { return this.page.getByRole('heading', { level: 3, name: 'MSSP Portfolio Dashboard' }); }
  get tenantRows()           { return this.page.locator('.ant-table-row'); }
  get viewTenantButtons()    { return this.page.getByRole('button', { name: /^view$/i }); }
  get totalTenantsCard()     { return this.page.getByText('Total Tenants', { exact: true }); }
  get avgHealthScoreCard()   { return this.page.getByText('Avg Health Score', { exact: true }); }
  get totalOpenCard()        { return this.page.getByText('Total Open', { exact: true }); }
  get criticalOpenCard()     { return this.page.getByText('Critical Open', { exact: true }); }
  get atRiskTenantsCard()    { return this.page.getByText('At Risk Tenants', { exact: true }); }
  get portfolioUnavailableMessage() { return this.page.getByText('Portfolio data unavailable', { exact: true }); }
  get emptyTablePlaceholder() { return this.page.locator('.ant-empty'); }

  // ── Tenant detail page (/admin/mssp/[tenantId]) ─────────────────────────

  get backToPortfolioButton()   { return this.page.getByRole('button', { name: /back to mssp portfolio/i }); }
  get tenantDetailHeading()     { return this.page.getByRole('heading', { level: 2 }); }
  get onboardCustomerButton()   { return this.page.locator('[data-testid="mssp-onboard-customer"]'); }
  get incidentsHeading()        { return this.page.getByText('Incidents', { exact: true }); }
  get noIncidentsMessage()      { return this.page.getByText('No incidents found', { exact: true }); }

  // ── Partner provisioning wizard (/onboarding/partner) ───────────────────

  get partnerWizardHeading()      { return this.page.getByRole('heading', { name: 'Partner Onboarding' }); }
  get partnerDisplayNameInput()   { return this.page.getByLabel(/partner display name/i); }
  get businessModelSelect()       { return this.page.getByLabel(/business model/i); }
  get wizardNextButton()          { return this.page.getByRole('button', { name: /^next$/i }); }
  get wizardStepsIndicator()      { return this.page.locator('.ant-steps'); }
  get wizardFieldErrors()         { return this.page.locator('.ant-form-item-explain-error'); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(MsspPortfolioPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async gotoTenantDetail(tenantId) {
    await this.page.goto(`/admin/mssp/${tenantId}`);
    await this.tenantDetailHeading.waitFor({ state: 'visible' });
  }

  async openFirstTenant() {
    await this.tenantRows.first().click();
    await this.tenantDetailHeading.waitFor({ state: 'visible' });
  }

  async gotoPartnerWizard() {
    await this.page.goto(MsspPortfolioPage.PARTNER_WIZARD_URL);
    await this.partnerWizardHeading.waitFor({ state: 'visible' });
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectPortfolioPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async getTenantRowCount() {
    return this.tenantRows.count();
  }
}
