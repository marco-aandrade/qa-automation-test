// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/**
 * Page Object Model for /admin/catalog (new-portal/src/routes/admin.catalog.tsx)
 * — platform pricing + per-tier availability matrix. Gated by `edit_catalog`;
 * the "Platform pricing" numeric inputs are additionally disabled unless
 * the caller is `isOwner`.
 */
export class AdminCatalogPage extends BasePage {
  static URL = '/admin/catalog';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Catalog & Pricing' });

    // Platform pricing card
    this.platformMarkupInput = page.locator('#pm');
    this.platformPriceInput = page.locator('#pp');
    this.discountMaxInput = page.locator('#dm');
    this.savePlatformSettingsButton = page.getByRole('button', { name: 'Save settings' });

    // Availability & pricing mode matrix
    this.availabilityMatrix = page.locator('table').filter({ hasText: /Hidden|List|Wholesale|Quote/ });

    // Tier price-books
    this.tierPriceBooksHeading = page.getByText('Tier price-books');
  }

  async goto() {
    await this.page.goto(AdminCatalogPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  async expectPlatformPricingReadOnly() {
    await expect(this.platformMarkupInput).toBeDisabled();
  }

  async savePlatformSettings() {
    await this.savePlatformSettingsButton.click();
  }

  /** @param {string} tierName */
  tierRow(tierName) {
    return this.page.locator('tr').filter({ hasText: tierName });
  }

  /** @param {string} tierName */
  async saveTierRow(tierName) {
    await this.tierRow(tierName).getByRole('button', { name: 'Save' }).click();
  }
}
