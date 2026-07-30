// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for the reseller Solution Builder — /solutions
 * (new-portal/src/routes/solutions.index.tsx, a 3-step wizard: Choose
 * solution → Configure → Review) and its enterprise sibling,
 * /solutions/enterprise (a separate deal-registration form, not the same
 * wizard). `solutions.tsx` itself is just an `<Outlet/>` shell.
 *
 * Coverage tiers are product `Card`s with tier buttons, not checkboxes —
 * confirmed from source. The "save as quote" action from the Gherkin docs
 * is actually titled "Save as subscription" in the current UI
 * (`components/solutions/save-quote-dialog.tsx`); the quote's own
 * valid-until date is set later, in the Quotes builder (see QuotesPage.js).
 */
export class SolutionBuilderPage extends BasePage {
  static URL = '/solutions';
  static ENTERPRISE_URL = '/solutions/enterprise';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);

    // Step 1 — Choose solution
    this.productCard = (productName) => page.locator('.card, [class*="card"]').filter({ hasText: productName });
    this.tierButton = (productName, tier) => this.productCard(productName).getByRole('button', { name: tier });

    // Step 2 — Configure
    this.clientSelect = page.locator('select').first();
    this.usersInput = page.getByLabel('Users');
    this.endpointsInput = page.getByLabel('Endpoints');
    this.firewallsInput = page.getByLabel(/Firewalls/);
    this.criticalServersInput = page.getByLabel(/Critical servers/);
    this.annualPrepaySwitch = page.getByRole('switch', { name: /Annual prepay/ });
    this.changeSolutionLink = page.getByRole('button', { name: '← Change solution' });
    this.backButton = page.getByRole('button', { name: 'Back' });
    this.continueToReviewButton = page.getByRole('button', { name: 'Continue to review' });

    // Step 3 — Review
    this.createClientQuoteButton = page.getByRole('button', { name: 'Create Client Quote' });
    this.registerDealButton = page.getByRole('button', { name: 'Register deal for pricing' });
    this.saveAsSubscriptionButton = page.getByRole('button', { name: 'Save as subscription' });

    // Save-as-subscription dialog
    this.subscriptionClientSelect = page.getByRole('combobox').filter({ hasText: /Pick a client|Client/ });
    this.saveSubscriptionButton = page.getByRole('button', { name: 'Save subscription' });

    // Enterprise deal registration (/solutions/enterprise)
    this.endCustomerNameInput = page.getByPlaceholder('Acme Manufacturing Inc.');
    this.currentSiemSelect = page.locator('select').filter({ hasText: /SIEM/ });
    this.estimatedIngestInput = page.getByPlaceholder('250');
    this.whiteLabelSwitch = page.getByRole('switch', { name: /White-label/ });
    this.registerEnterpriseDealButton = page.getByRole('button', { name: /Register Enterprise Deal & Request Scoping Workshop/ });
    this.submitAndRequestWorkshopButton = page.getByRole('button', { name: 'Submit & request workshop' });
  }

  async goto() {
    await this.page.goto(SolutionBuilderPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  async gotoEnterprise() {
    await this.page.goto(SolutionBuilderPage.ENTERPRISE_URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /**
   * @param {string} productName e.g. "ThreatRespond", "ThreatDefend", "ThreatAssess"
   * @param {'Essential'|'Advanced'|'Premium'|'Elite'} tier
   */
  async selectTier(productName, tier) {
    await this.tierButton(productName, tier).click();
  }

  /** @param {string} clientName */
  async selectClient(clientName) {
    await this.clientSelect.selectOption({ label: clientName });
  }

  /** @param {import('@playwright/test').Locator} input @param {string|number} value */
  async setQuantity(input, value) {
    await input.fill(String(value));
  }

  async continueToReview() {
    await this.continueToReviewButton.click();
  }

  async openSaveAsSubscriptionDialog() {
    await this.saveAsSubscriptionButton.click();
    await this.waitForDialog();
  }

  /** @param {string} clientName */
  async saveAsSubscription(clientName) {
    await this.openSaveAsSubscriptionDialog();
    await this.subscriptionClientSelect.click();
    await this.page.getByRole('option', { name: clientName }).click();
    await this.saveSubscriptionButton.click();
  }

  /**
   * @param {{endCustomerName: string, ingestGbPerDay?: string|number, whiteLabel?: boolean}} data
   */
  async fillEnterpriseDealForm({ endCustomerName, ingestGbPerDay, whiteLabel }) {
    await this.endCustomerNameInput.fill(endCustomerName);
    if (ingestGbPerDay !== undefined) await this.estimatedIngestInput.fill(String(ingestGbPerDay));
    if (whiteLabel) await this.whiteLabelSwitch.click();
  }

  async submitEnterpriseDeal() {
    await this.registerEnterpriseDealButton.click();
    await this.waitForDialog();
    await this.submitAndRequestWorkshopButton.click();
  }
}
