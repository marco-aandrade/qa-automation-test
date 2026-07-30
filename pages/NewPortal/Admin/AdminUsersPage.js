// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/**
 * Page Object Model for /admin/users (new-portal/src/routes/admin.users.tsx)
 * — bundles `StaffRoster`, `AccessRequestsCard`, `EntraDirectoryPanel`, and
 * the main "All accounts" table, all on one route. Gated by `manage_staff`.
 */
export class AdminUsersPage extends BasePage {
  static URL = '/admin/users';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Users' });

    // StaffRoster
    this.makeOwnerButton = page.getByRole('button', { name: 'Make owner' });
    this.confirmTransferOwnershipButton = page.getByRole('button', { name: /Transfer platform ownership/ });

    // AccessRequestsCard (only rendered when pending requests exist)
    this.accessRequestApproveButton = page.getByRole('button', { name: 'Approve' });
    this.accessRequestDismissButton = page.getByRole('button', { name: 'Dismiss' });

    // EntraDirectoryPanel — this is where Microsoft Entra directory sync is
    // configured for a partner (docs/features/ui/NewPortal describes this
    // under admin_console.feature's "Integrations configuration" rule; it
    // actually lives on this route, not /admin/integrations).
    this.entraDirectoryPanel = page.getByText(/Entra/i).first();

    // All accounts table
    this.searchInput = page.getByPlaceholder('Search email, name, or partner');
    this.kindSelect = page.getByRole('combobox');
    this.accountsTable = page.locator('table');
  }

  async goto() {
    await this.page.goto(AdminUsersPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** @param {string} email */
  accountRow(email) {
    return this.accountsTable.locator('tr').filter({ hasText: email });
  }

  /** @param {string} email @param {'Change role'|'Assign to partner'|'Make Vijilan staff'|'Suspend account'|'Reactivate account'} action */
  async performRowAction(email, action) {
    await this.accountRow(email).getByRole('button').last().click();
    await this.page.getByRole('menuitem', { name: action }).click();
  }

  /** @param {'All users'|'Partner users'|'Vijilan staff'|'Unassigned'} kind */
  async filterByKind(kind) {
    await this.kindSelect.click();
    await this.page.getByRole('option', { name: kind }).click();
  }
}
