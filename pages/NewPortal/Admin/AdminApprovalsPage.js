// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/**
 * Page Object Model for /admin/approvals (new-portal/src/routes/admin.approvals.tsx).
 * Gated by the `approve_partners` capability — a caller without it is
 * redirected to /admin via the route's own `beforeLoad`.
 */
export class AdminApprovalsPage extends BasePage {
  static URL = '/admin/approvals';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Partner approvals' });
    this.table = page.locator('table');
    this.emptyStateMessage = page.getByText('No partners awaiting approval');
    this.rejectReasonInput = page.getByRole('textbox');
    this.confirmRejectButton = page.getByRole('button', { name: 'Reject partner' });
  }

  async goto() {
    await this.page.goto(AdminApprovalsPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** @param {string} partnerName */
  row(partnerName) {
    return this.table.locator('tr').filter({ hasText: partnerName });
  }

  /** @param {string} partnerName */
  async approve(partnerName) {
    await this.row(partnerName).getByRole('button', { name: 'Approve' }).click();
  }

  /** @param {string} partnerName @param {string} [reason] */
  async reject(partnerName, reason) {
    await this.row(partnerName).getByRole('button', { name: 'Reject' }).click();
    await this.waitForDialog();
    await expect(this.dialog).toContainText(`Reject ${partnerName}?`);
    if (reason) await this.rejectReasonInput.fill(reason);
    await this.confirmRejectButton.click();
  }

  async expectRedirectedToAdmin() {
    await this.page.waitForURL('/admin');
  }
}
