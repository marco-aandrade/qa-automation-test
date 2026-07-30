// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for /invite/$token (new-portal/src/routes/invite.$token.tsx).
 *
 * Fully text-driven — no ids/testids on any state. `reason` differentiates
 * an already-resolved invite ("not_found" / "expired" / "revoked" / already
 * accepted); all four render "Back to sign in".
 */
export class InviteAcceptPage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.checkingInvitationMessage = page.getByText('Checking invitation…');
    this.checkingSessionMessage = page.getByText('Checking your session…');
    this.invalidLinkMessage = page.getByText('This invitation link is invalid.');
    this.notFoundMessage = page.getByText('This invitation is not valid.');
    this.expiredMessage = page.getByText(/expired\.?$/);
    this.revokedMessage = page.getByText(/revoked\.?$/);
    this.alreadyAcceptedMessage = page.getByText(/already accepted\.?$/);
    this.backToSignInLink = page.getByRole('link', { name: 'Back to sign in' });
    this.signInLink = page.getByRole('link', { name: 'Sign in' });
    this.createAccountLink = page.getByRole('link', { name: 'Create account' });
    this.signOutAndSwitchButton = page.getByRole('button', { name: 'Sign out and switch accounts' });
    this.acceptButton = page.getByRole('button', { name: /^Accept and join / });
  }

  /** @param {string} token */
  async goto(token) {
    await this.page.goto(`/invite/${token}`);
  }

  /** @param {string} sessionEmail @param {string} inviteEmail */
  emailMismatchWarning(sessionEmail, inviteEmail) {
    return this.page.getByText(`You're signed in as ${sessionEmail}, but this invitation is for ${inviteEmail}.`);
  }

  async accept() {
    await this.acceptButton.click();
    await this.page.waitForURL('/');
  }
}
