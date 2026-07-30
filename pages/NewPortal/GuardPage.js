// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/** Page Object Model for /guard (new-portal/src/routes/guard.tsx) — Vijilan Guard's self-serve tier landing page. */
export class GuardPage extends BasePage {
  static URL = '/guard';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'We Protect the Protectors.' });
    this.nfrBadge = page.getByText('NFR · Internal use only');
  }

  async goto() {
    await this.page.goto(GuardPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  async expectPageIdentity() {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
  }
}
