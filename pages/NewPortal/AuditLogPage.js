// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for /audit-log (new-portal/src/routes/audit-log.tsx) —
 * the partner-scoped, append-only inventory audit trail (distinct from the
 * Vijilan-internal /admin/audit log, see Admin/AdminAuditPage.js).
 */
export class AuditLogPage extends BasePage {
  static URL = '/audit-log';

  /** Category filter options confirmed from source. */
  static CATEGORIES = ['all', 'client', 'subscription', 'device', 'invite', 'quote', 'contract', 'auth', 'general'];

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.searchInput = page.getByPlaceholder('Search actor, action, target');
    this.categorySelect = page.getByRole('combobox');
    this.exportCsvButton = page.getByRole('button', { name: 'Export CSV' });
    this.table = page.locator('table');
    this.eventCountText = page.getByText(/\d+ event\(s\)/);
  }

  async goto() {
    await this.page.goto(AuditLogPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** @param {string} term */
  async search(term) {
    await this.searchInput.fill(term);
  }

  /** @param {typeof AuditLogPage.CATEGORIES[number]} category */
  async filterByCategory(category) {
    await this.categorySelect.click();
    await this.page.getByRole('option', { name: new RegExp(category, 'i') }).click();
  }

  /** @param {string} actorOrAction */
  row(actorOrAction) {
    return this.table.locator('tr').filter({ hasText: actorOrAction });
  }

  async exportCsv() {
    const [download] = await Promise.all([
      this.page.waitForEvent('download'),
      this.exportCsvButton.click(),
    ]);
    return download;
  }
}
