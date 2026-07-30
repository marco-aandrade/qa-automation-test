// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/**
 * Page Object Model for /admin (new-portal/src/routes/admin.tsx layout +
 * admin.index.tsx overview). The layout's tab bar mirrors `STAFF_NAV` from
 * AppShellPage.js — reused here via `STAFF_NAV` import so both POMs key off
 * the same href map instead of duplicating it.
 */
export class AdminDashboardPage extends BasePage {
  static URL = '/admin';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.title = page.getByText('Vijilan Admin');
    this.overviewHeading = page.getByRole('heading', { name: 'Platform overview' });
    this.requestAccessCard = page.getByText(/request access/i);
    this.financialsLockedMessage = page.getByText("Your role doesn't include platform financials.");
    this.partnersKpi = page.getByText('Partners', { exact: true });
    this.clientMrrKpi = page.getByText(/Client MRR/);
    this.clientsKpi = page.getByText('Clients', { exact: true });
    this.openPipelineKpi = page.getByText('Open pipeline');
    this.recentActivityCard = page.getByText('Recent activity');
  }

  async goto() {
    await this.page.goto(AdminDashboardPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  async expectForbiddenOrRedirected() {
    await expect(this.page).not.toHaveURL(/\/admin$/);
  }

  async expectAdminDashboardVisible() {
    await expect(this.overviewHeading.or(this.requestAccessCard)).toBeVisible({ timeout: 10_000 });
  }
}
