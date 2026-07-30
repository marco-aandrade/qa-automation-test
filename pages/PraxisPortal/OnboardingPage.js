// @ts-check
import { BasePage } from './BasePage.js';

/**
 * OnboardingPage — /onboarding (hub), /onboarding/partner, /onboarding/customer
 *
 * Cross-checked against the live frontend (app/onboarding/page.tsx,
 * app/onboarding/partner/page.tsx, app/onboarding/customer/page.tsx). The
 * original page object was written speculatively and did NOT match the real
 * DOM at all — rewritten here. Highlights:
 *   - The hub is two AntD `<Card hoverable onClick>` tiles ("Onboard a
 *     Partner" / "Onboard a Customer"), not buttons — clicking the card text
 *     navigates.
 *   - Both wizards' headings ("Partner Onboarding" / "Customer Onboarding")
 *     are plain `<h2>` elements (still match getByRole('heading'), just not
 *     level 1).
 *   - Both wizards bootstrap an `OnboardingDraft` via
 *     `POST /onboarding/{partner,customer}/start` on mount and stash its
 *     token in the URL *hash* (`#t=<token>`), not a query param. Loading the
 *     wizard therefore always creates a draft row — this is a harmless,
 *     resumable, uncommitted record (like an abandoned cart); it never
 *     provisions a real tenant. Only the final step's "Go-live" button calls
 *     `.../draft/{token}/complete`, which DOES provision a real tenant +
 *     PartnerProfile/CustomerProfile + SLA + AI budget defaults — this suite
 *     never clicks it.
 *   - Confirmed (components/AppShell.tsx): `/onboarding/partner` is
 *     platform-admin-only on the *backend* (only shown in the nav to
 *     `is_platform_admin` users) — but AuthGuard does NOT front-gate
 *     `/onboarding/*` at all (only `/admin`, `/hunting`, `/agents` are
 *     route-guarded), and `saveStep()`/`next()` in the wizard silently
 *     no-ops on a failed PATCH rather than surfacing an error — so the
 *     wizard UI still renders and steps still visually advance for a
 *     non-platform-admin session even though no draft is persisted
 *     server-side. Client-side step validation is unaffected either way.
 *   - Steps 2–6 of both wizards are hand-rolled (plain React state + Input/
 *     Select/Checkbox.Group), NOT AntD `<Form.Item>` — only step 1 (Profile/
 *     Organization) and the last step's autonomy/branding fields use real
 *     `<Form.Item label=…>` (so only those are `getByLabel`-safe); the rest
 *     are matched by placeholder/role/text.
 *   - Neither wizard has a "Cancel"/"Discard draft" control — abandoning a
 *     draft means simply navigating away, which is what every test below
 *     does instead of ever reaching "Go-live".
 */
export class OnboardingPage extends BasePage {
  static HUB_URL      = '/onboarding';
  static PARTNER_URL  = '/onboarding/partner';
  static CUSTOMER_URL = '/onboarding/customer';
  // Kept for backward compatibility with any existing callers.
  static URL          = '/onboarding';

  constructor(page) {
    super(page);
  }

  // ── Hub (/onboarding) ────────────────────────────────────────────────────

  get hubHeading()          { return this.page.getByRole('heading', { name: 'Onboarding' }); }
  get onboardPartnerCard()  { return this.page.getByText('Onboard a Partner', { exact: true }); }
  get onboardCustomerCard() { return this.page.getByText('Onboard a Customer', { exact: true }); }

  // ── Shared wizard chrome (both /onboarding/partner and /onboarding/customer) ─

  get wizardHeading()   { return this.page.getByRole('heading', { name: /partner onboarding|customer onboarding/i }); }
  get stepsIndicator()  { return this.page.locator('.ant-steps'); }
  get nextButton()      { return this.page.getByRole('button', { name: /^next$/i }); }
  get backButton()      { return this.page.getByRole('button', { name: /^back$/i }); }
  get goLiveButton()     { return this.page.getByRole('button', { name: /go-live/i }); }
  get fieldErrors()     { return this.page.locator('.ant-form-item-explain-error'); }
  get completedResult() { return this.page.locator('.ant-result-success'); }

  /** The step title AntD marks with `ant-steps-item-process` (the current step). */
  get activeStepTitle() {
    return this.page.locator('.ant-steps-item-process .ant-steps-item-title').first();
  }

  // ── Partner wizard — Step 1: Profile ─────────────────────────────────────

  get partnerDisplayNameInput() { return this.page.getByLabel(/partner display name/i); }
  get businessModelSelect()     { return this.page.getByLabel(/^business model$/i); }
  get regionsSelect()           { return this.page.getByLabel(/^regions$/i); }
  get certificationsSelect()    { return this.page.getByLabel(/^certifications$/i); }
  get billingAccountRefInput()  { return this.page.getByLabel(/billing account ref/i); }

  // ── Partner wizard — Step 2: Operating model ─────────────────────────────

  get coverageTierSelect()       { return this.page.getByLabel(/coverage tier/i); }
  get aiAutonomyPostureSelect()  { return this.page.getByLabel(/ai autonomy posture/i); }
  get dailyAiCapInput()          { return this.page.getByLabel(/daily ai cap/i); }

  // ── Partner wizard — Step 3: Managed customers ───────────────────────────

  get managedCustomersTextarea() { return this.page.getByPlaceholder(/Acme Inc, security@acme\.com/); }

  // ── Partner wizard — Step 4: Integrations ────────────────────────────────

  integrationCheckbox(value) { return this.page.getByRole('checkbox', { name: value, exact: true }); }

  // ── Partner/Customer wizard — Escalation step (shared shape) ────────────

  get addContactButton() { return this.page.getByRole('button', { name: '+ Add contact' }); }
  contactNameInput(index)  { return this.page.getByPlaceholder('Name').nth(index); }
  contactEmailInput(index) { return this.page.getByPlaceholder('Email').nth(index); }
  contactPhoneInput(index) { return this.page.getByPlaceholder('Phone').nth(index); }

  // ── Partner wizard — Step 6: Branding ────────────────────────────────────

  get primaryColorInput()   { return this.page.getByLabel(/^primary color$/i); }
  get secondaryColorInput() { return this.page.getByLabel(/^secondary color$/i); }
  get logoUrlInput()        { return this.page.getByLabel(/logo url/i); }
  get brandingPreview()     { return this.page.getByText('Preview · Praxis AI', { exact: true }); }

  // ── Customer wizard — Step 1: Organization ───────────────────────────────

  get orgNameInput()               { return this.page.getByLabel(/organization name/i); }
  get industrySelect()             { return this.page.getByLabel(/^industry$/i); }
  get dataSensitivitySelect()      { return this.page.getByLabel(/data sensitivity/i); }
  get complianceRequirementsSelect() { return this.page.getByLabel(/compliance requirements/i); }

  // ── Customer wizard — Step 2: Users & roles ──────────────────────────────

  get addUserButton() { return this.page.getByRole('button', { name: '+ Add user' }); }
  userEmailInput(index) { return this.page.getByPlaceholder('user@example.com').nth(index); }

  // ── Customer wizard — Step 3: Data sources ───────────────────────────────

  dataSourceCheckbox(labelSubstring) { return this.page.getByRole('checkbox', { name: new RegExp(labelSubstring, 'i') }); }

  // ── Customer wizard — Step 4: Asset inventory ────────────────────────────

  get addAssetButton() { return this.page.getByRole('button', { name: '+ Add asset' }); }
  assetNameInput(index) { return this.page.getByPlaceholder('prod-db-1.example.com').nth(index); }

  // ── Customer wizard — Step 6: Compliance & autonomy ──────────────────────

  get autonomyAlert()               { return this.page.getByText('AI autonomy is the most important policy decision', { exact: true }); }
  get customerAiAutonomyPostureSelect() { return this.page.getByLabel(/ai autonomy posture/i); }
  get customerDailyAiCapInput()     { return this.page.getByLabel(/daily ai cap/i); }
  get provisioningNoticeTag()       { return this.page.getByText(/SLA, approval policy and budget defaults will be provisioned automatically/i); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(OnboardingPage.HUB_URL);
    await this.hubHeading.waitFor({ state: 'visible' });
  }

  async gotoPartnerWizard() {
    await this.page.goto(OnboardingPage.PARTNER_URL);
    await this.wizardHeading.waitFor({ state: 'visible' });
  }

  /**
   * Resumes a specific partner draft via its hash token instead of starting
   * a fresh one — used to test resuming an in-progress draft.
   */
  async gotoPartnerWizardDraft(token) {
    await this.page.goto(`${OnboardingPage.PARTNER_URL}#t=${token}`);
    await this.wizardHeading.waitFor({ state: 'visible' });
  }

  async gotoCustomerWizard() {
    await this.page.goto(OnboardingPage.CUSTOMER_URL);
    await this.wizardHeading.waitFor({ state: 'visible' });
  }

  async gotoCustomerWizardDraft(token) {
    await this.page.goto(`${OnboardingPage.CUSTOMER_URL}#t=${token}`);
    await this.wizardHeading.waitFor({ state: 'visible' });
  }

  async clickNext() {
    await this.nextButton.click();
  }

  async clickBack() {
    await this.backButton.click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectHubVisible() {
    await this.hubHeading.waitFor({ state: 'visible' });
  }

  async expectWizardVisible() {
    await this.wizardHeading.waitFor({ state: 'visible' });
    await this.stepsIndicator.waitFor({ state: 'visible' });
  }

  async expectOnStep(stepTitle) {
    await this.page.getByText(stepTitle, { exact: true }).waitFor({ state: 'visible' });
  }

  async expectCurrentStepTitle(stepTitle) {
    await this.activeStepTitle.filter({ hasText: stepTitle }).waitFor({ state: 'visible' });
  }
}
