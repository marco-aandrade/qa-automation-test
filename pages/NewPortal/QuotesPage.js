// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/** Status label map from new-portal/src/lib/quotes-data.ts — used to assert `StatusPill` text. */
export const QUOTE_STATUS_LABEL = {
  draft: 'Draft',
  quote_requested: 'Quote requested',
  sent: 'Sent',
  viewed: 'Viewed',
  accepted: 'Accepted',
  expired: 'Expired',
  declined: 'Declined',
};

/**
 * Page Object Model for /quotes (new-portal/src/routes/quotes.tsx) — the
 * quote list plus the `QuoteBuilderDialog` opened from a row's "Open"
 * action. There is no inline quote-creation entry point here: "New quote"
 * simply navigates to /solutions (see SolutionBuilderPage.js), matching the
 * Gherkin's "save a Solution Builder cart as a quote" flow.
 */
export class QuotesPage extends BasePage {
  static URL = '/quotes';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.newQuoteButton = page.getByRole('button', { name: 'New quote' });
    this.table = page.locator('table');

    // Builder dialog tabs
    this.lineItemsTab = page.getByRole('tab', { name: '1. Line items & pricing' });
    this.brandingTab = page.getByRole('tab', { name: '2. Branding & content' });
    this.sendTab = page.getByRole('tab', { name: '3. Send' });

    // Step 1 — line items
    this.discountInput = page.locator('#disc');

    // Step 3 — send
    this.sendToEmailInput = page.getByLabel(/Send to/);
    this.validUntilInput = page.locator('input[type="date"]');
    this.requireSignatureSwitch = page.getByRole('switch', { name: /Require acceptance signature/ });
    this.copyHostedLinkButton = page.getByRole('button', { name: /Copy/ });
    this.downloadPdfButton = page.getByRole('button', { name: /pdf/i });
    this.downloadDocxButton = page.getByRole('button', { name: /word|docx/i });

    // Footer
    this.saveDraftButton = page.getByRole('button', { name: 'Save draft' });
    this.continueButton = page.getByRole('button', { name: 'Continue' });
    this.sendQuoteButton = page.getByRole('button', { name: 'Send quote' });

    // Re-price dialog
    this.repriceSeatsInput = page.locator('#rp-seats');
    this.repriceEndpointsInput = page.locator('#rp-ep');
    this.repriceMarkupInput = page.locator('#rp-markup');
    this.repriceSubmitButton = page.getByRole('button', { name: 'Re-price' });
  }

  async goto() {
    await this.page.goto(QuotesPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** @param {string} quoteNameOrClient */
  row(quoteNameOrClient) {
    return this.table.locator('tr').filter({ hasText: quoteNameOrClient });
  }

  /** @param {string} quoteNameOrClient */
  async openQuote(quoteNameOrClient) {
    await this.row(quoteNameOrClient).getByRole('button', { name: 'Open' }).click();
    await this.waitForDialog();
  }

  /** @param {string} quoteNameOrClient */
  async statusOf(quoteNameOrClient) {
    return this.row(quoteNameOrClient).textContent();
  }

  /** @param {string} quoteNameOrClient */
  async openRepriceDialog(quoteNameOrClient) {
    await this.row(quoteNameOrClient).locator('[title="Re-price (server-side)"]').click();
    await this.waitForDialog();
  }

  /** @param {string} quoteNameOrClient */
  async copyHostedLink(quoteNameOrClient) {
    await this.row(quoteNameOrClient).locator('[title="Copy hosted link"]').click();
  }

  async goToSendTab() {
    await this.sendTab.click();
  }

  /** @param {string} isoDate e.g. "2026-12-31" */
  async setValidUntil(isoDate) {
    await this.validUntilInput.fill(isoDate);
  }

  async saveDraft() {
    await this.saveDraftButton.click();
  }

  async sendQuote() {
    await this.sendQuoteButton.click();
  }
}
