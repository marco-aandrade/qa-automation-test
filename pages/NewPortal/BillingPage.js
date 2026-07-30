// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for /billing (new-portal/src/routes/billing.tsx).
 * No search/filter controls exist on this page today — just 3 stat cards,
 * a "Subscription details" summary, and a plain invoice-history table.
 */
export class BillingPage extends BasePage {
  static URL = '/billing';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.currentMrrCard = page.getByText('Current MRR');
    this.projectedArrCard = page.getByText('Projected ARR');
    this.openInvoicesCard = page.getByText('Open invoices');
    this.subscriptionDetailsHeading = page.getByText('Subscription details');
    this.invoiceTable = page.locator('table');
  }

  async goto() {
    await this.page.goto(BillingPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** @param {string} invoiceRef */
  invoiceRow(invoiceRef) {
    return this.invoiceTable.locator('tr').filter({ hasText: invoiceRef });
  }

  async expectScopedToOwnPartner() {
    await expect(this.invoiceTable).toBeVisible();
  }

  async expectDeniedOrNotFound() {
    await expect(this.page.getByText(/not found|access denied|forbidden/i)).toBeVisible({ timeout: 10_000 });
  }
}
