// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/**
 * Page Object Model for /admin/integrations (new-portal/src/routes/
 * admin.integrations.tsx) — the platform-wide integration catalog (distinct
 * from the partner-facing /integrations page). Gated by `edit_catalog`.
 */
export class AdminIntegrationsPage extends BasePage {
  static URL = '/admin/integrations';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Integration Catalog' });
    this.addIntegrationButton = page.getByRole('button', { name: 'Add integration' });

    // Add/edit dialog
    this.nameInput = page.locator('#int-name');
    this.vendorInput = page.locator('#int-vendor');
    this.slugInput = page.locator('#int-slug');
    this.descriptionTextarea = page.locator('#int-desc');
    this.logoInput = page.locator('#int-logo');
    this.sortInput = page.locator('#int-sort');

    this.table = page.locator('table');
  }

  async goto() {
    await this.page.goto(AdminIntegrationsPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  async openAddIntegrationDialog() {
    await this.addIntegrationButton.click();
    await this.waitForDialog();
  }

  /** @param {string} name */
  row(name) {
    return this.table.locator('tr').filter({ hasText: name });
  }

  /** @param {string} name */
  async toggleActive(name) {
    await this.row(name).getByRole('switch').click();
  }

  /** @param {string} name */
  async deleteIntegration(name) {
    await this.row(name).locator('button').last().click();
    await this.waitForDialog();
    await expect(this.dialog).toContainText(`Delete "${name}"?`);
  }

  async confirmDelete() {
    await this.dialog.getByRole('button', { name: /Delete/ }).click();
  }
}
