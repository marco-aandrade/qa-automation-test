// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for /subscriptions (new-portal/src/routes/subscriptions.tsx).
 * Rendered as a vertical stack of Cards (one per subscription), not a
 * table — "New subscription" simply navigates to /solutions, same pattern
 * as QuotesPage's "New quote".
 */
export class SubscriptionsPage extends BasePage {
  static URL = '/subscriptions';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.newSubscriptionButton = page.getByRole('button', { name: 'New subscription' });
    this.cards = page.locator('.card, [class*="card"]');
  }

  async goto() {
    await this.page.goto(SubscriptionsPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** @param {string} clientName */
  subscriptionCard(clientName) {
    return this.cards.filter({ hasText: clientName });
  }

  async clickNewSubscription() {
    await this.newSubscriptionButton.click();
    await this.page.waitForURL(/\/solutions$/);
  }
}
