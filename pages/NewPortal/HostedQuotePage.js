// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for the public hosted quote page — /c/$slug
 * (new-portal/src/routes/c.$slug.tsx). Unauthenticated by design (client
 * end-customers view/sign here without a portal account); only viewable
 * when the quote's status is publicly-viewable ("sent"/"accepted") per
 * `isPubliclyViewable()`.
 */
export class HostedQuotePage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.downloadPdfButton = page.getByRole('link', { name: 'Download PDF' });
    this.nameInput = page.locator('#acc-name');
    this.emailInput = page.locator('#acc-email');
    this.reviewAndSignButton = page.getByRole('button', { name: 'Review & sign' });
    this.acceptQuoteButton = page.getByRole('button', { name: 'Accept quote' });
    this.acceptedMessage = page.getByText('Quote accepted');
    this.notFoundMessage = page.getByText(/not found|not available|no longer available/i);
    this.lineItemTables = page.locator('table');
  }

  /** @param {string} slug */
  async goto(slug) {
    await this.page.goto(`/c/${slug}`);
  }

  /** @param {{name: string, email: string}} data */
  async fillSignerIdentity({ name, email }) {
    await this.nameInput.fill(name);
    await this.emailInput.fill(email);
  }

  async acceptWithoutSignature() {
    await this.acceptQuoteButton.click();
  }

  async proceedToSign() {
    await this.reviewAndSignButton.click();
  }

  async expectAccepted() {
    await expect(this.acceptedMessage).toBeVisible({ timeout: 10_000 });
  }

  async expectNotViewable() {
    await expect(this.notFoundMessage).toBeVisible({ timeout: 10_000 });
  }

  async expectCostAndMarginHidden() {
    await expect(this.page.getByText(/margin/i)).toHaveCount(0);
    await expect(this.page.getByText(/\bcost\b/i)).toHaveCount(0);
  }
}
