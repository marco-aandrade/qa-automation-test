// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for /team (new-portal/src/routes/team.tsx).
 *
 * Only `canManage` users (owner/admin) see "Invite teammate" and the
 * per-row action dropdowns — plain members see a read-only roster. There is
 * no visible invite-link display anywhere in this UI; the invite is only
 * ever delivered by email (Resend) or, on send failure, surfaced via a
 * toast telling the inviter to "share link manually" with no link actually
 * shown — flag this as a gap if a manual-share flow is ever expected to
 * work from this screen.
 */
export class TeamPage extends BasePage {
  static URL = '/team';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.inviteTeammateButton = page.getByRole('button', { name: 'Invite teammate' });
    this.noPartnerMessage = page.getByText("You're not assigned to a partner account yet.");

    // Invite dialog
    this.inviteEmailInput = page.locator('#invite-email');
    this.inviteRoleSelect = page.locator('#invite-role');
    this.sendInvitationButton = page.getByRole('button', { name: 'Send invitation' });
    this.cancelInviteButton = page.getByRole('button', { name: 'Cancel' });

    // Pending invitations
    this.pendingInvitationsHeading = page.getByText(/Pending invitations \(\d+\)/);
    this.revokeButton = page.getByRole('button', { name: 'Revoke' });

    // Members table
    this.membersTable = page.locator('table');
  }

  async goto() {
    await this.page.goto(TeamPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  async openInviteDialog() {
    await this.inviteTeammateButton.click();
    await this.waitForDialog();
  }

  /** @param {string} email @param {'owner'|'admin'|'sales'|'marketing'|'technician'|'billing'|'viewer'} role */
  async inviteTeammate(email, role) {
    await this.openInviteDialog();
    await this.inviteEmailInput.fill(email);
    await this.inviteRoleSelect.click();
    await this.page.getByRole('option', { name: this._roleLabel(role) }).click();
    await this.sendInvitationButton.click();
  }

  /** @param {string} role */
  _roleLabel(role) {
    return {
      owner: 'Owner',
      admin: 'Admin',
      sales: 'Sales',
      marketing: 'Marketing',
      technician: 'Technician',
      billing: 'Finance / Billing',
      viewer: 'Viewer',
    }[role];
  }

  /** @param {string} email */
  pendingInviteRow(email) {
    return this.page.locator('tr, li').filter({ hasText: email });
  }

  /** @param {string} email */
  async revokeInvite(email) {
    await this.pendingInviteRow(email).getByRole('button', { name: 'Revoke' }).click();
  }

  /** @param {string} name */
  memberRow(name) {
    return this.membersTable.locator('tr').filter({ hasText: name });
  }

  /**
   * Removing a member is guarded by a native `window.confirm()`, not a
   * shadcn dialog — must be handled via the page's `dialog` event.
   * @param {string} name
   */
  async removeMember(name) {
    await this.acceptNextConfirm(async () => {
      await this.memberRow(name).getByRole('button').last().click();
    });
  }
}
