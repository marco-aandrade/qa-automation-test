// @ts-check
import { BasePage } from './BasePage.js';

/**
 * AdminPage — /admin
 * Admin home: quick action shortcuts, tenant hierarchy, users, and integration summary.
 */
export class AdminPage extends BasePage {
  static URL = '/admin';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()         { return this.page.getByRole('heading', { level: 1 }); }
  get quickActions()        { return this.page.locator('[class*="quick-action"]'); }
  get tenantHierarchy()     { return this.page.locator('[class*="tenant-hierarchy"]'); }
  get usersTable()          { return this.page.locator('.ant-table').first(); }
  get integrationsSection() { return this.page.getByText(/integrations/i).first(); }

  // Quick action links
  get addUserQuickAction()  { return this.quickActions.filter({ hasText: /add.*user|user/i }); }
  get addTenantQuickAction(){ return this.quickActions.filter({ hasText: /add.*tenant|tenant/i }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(AdminPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectAdminHomeVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }
}
