// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/** Page Object Model for /threat-assess (new-portal/src/routes/threat-assess.tsx). */
export class ThreatAssessPage extends BasePage {
  static URL = '/threat-assess';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Full-Platform 60-Day Assessment' });
    this.newAssessmentButton = page.getByRole('button', { name: 'New assessment' });
    this.catalogTab = page.getByRole('tab', { name: 'Catalog' });
    this.myAssessmentsTab = page.getByRole('tab', { name: 'My Assessments' });
  }

  async goto() {
    await this.page.goto(ThreatAssessPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  async expectPageIdentity() {
    await expect(this.heading).toBeVisible({ timeout: 10_000 });
  }
}
