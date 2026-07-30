// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/**
 * Page Object Model for /admin/audit (new-portal/src/routes/admin.audit.tsx)
 * — the Vijilan-internal staff audit log (distinct from the partner-scoped
 * /audit-log, see ../AuditLogPage.js). Gated by `view_audit`.
 */
export class AdminAuditPage extends BasePage {
  static URL = '/admin/audit';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Audit log' });
    this.table = page.locator('table');
  }

  async goto() {
    await this.page.goto(AdminAuditPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** @param {string} actorOrAction */
  row(actorOrAction) {
    return this.table.locator('tr').filter({ hasText: actorOrAction });
  }
}
