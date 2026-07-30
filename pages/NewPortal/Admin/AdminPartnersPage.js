// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/**
 * Page Object Model for /admin/partners (new-portal/src/routes/
 * admin.partners.index.tsx) — the paginated partner directory. `admin.
 * partners.tsx` itself is a pure `<Outlet/>` layout, gated by `partner_read`.
 */
export class AdminPartnersPage extends BasePage {
  static URL = '/admin/partners';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Partner Management' });
    this.searchInput = page.getByPlaceholder('Search company name');
    this.table = page.locator('table');
    this.previousPageButton = page.getByRole('button', { name: 'Previous' });
    this.nextPageButton = page.getByRole('button', { name: 'Next' });
    this.pageIndicator = page.getByText(/Page \d+ of \d+/);
  }

  async goto() {
    await this.page.goto(AdminPartnersPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** @param {string} term */
  async search(term) {
    await this.searchInput.fill(term);
  }

  /** @param {string} partnerName */
  row(partnerName) {
    return this.table.locator('tr').filter({ hasText: partnerName });
  }

  /** @param {string} partnerName */
  async openPartner(partnerName) {
    await this.row(partnerName).getByRole('link', { name: 'Open' }).click();
    await this.page.waitForURL(/\/admin\/partners\/[^/]+$/);
  }
}
