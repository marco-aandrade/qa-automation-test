// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/**
 * Page Object Model for /admin/onboarding (new-portal/src/routes/
 * admin.onboarding.tsx) — staff-facing onboarding queue + subscriptions
 * tabs. Gated by `partner_write`.
 */
export class AdminOnboardingPage extends BasePage {
  static URL = '/admin/onboarding';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Onboarding & Support' });
    this.onboardingQueueTab = page.getByRole('tab', { name: /Onboarding queue/ });
    this.subscriptionsTab = page.getByRole('tab', { name: /Subscriptions/ });
    this.startOnboardingButton = page.getByRole('button', { name: 'Start onboarding' });
    this.openClientLink = page.getByRole('link', { name: 'Open client' });
  }

  async goto() {
    await this.page.goto(AdminOnboardingPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** @param {string} clientName */
  queueRow(clientName) {
    return this.page.locator('tr, li').filter({ hasText: clientName });
  }

  /** @param {string} clientName */
  async manage(clientName) {
    await this.queueRow(clientName).getByRole('button', { name: 'Manage' }).click();
    await this.waitForDialog();
  }
}
