// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/**
 * Page Object Model for /admin/activity (new-portal/src/routes/
 * admin.activity.tsx) — two cross-partner tables, no capability gate (any
 * signed-in staff member can view it).
 */
export class AdminActivityPage extends BasePage {
  static URL = '/admin/activity';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Activity' });
    this.quotesHeading = page.getByText('Quotes — all partners');
    this.clientsHeading = page.getByText('Clients — all partners');
    this.tables = page.locator('table');
  }

  async goto() {
    await this.page.goto(AdminActivityPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }
}
