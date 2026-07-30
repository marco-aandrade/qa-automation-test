// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for /signup (new-portal/src/routes/signup.tsx).
 *
 * Public self-serve signup is a build-time switch (`VITE_PUBLIC_SIGNUP`).
 * When it's off, the form is replaced by an invite-only notice
 * (`SignupClosed`) — `expectClosed()` / `expectFormVisible()` assert
 * whichever state the current build is in, so specs can branch instead of
 * assuming the form always renders.
 */
export class SignupPage extends BasePage {
  static URL = '/signup';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.emailInput = page.locator('#signup-email');
    this.passwordInput = page.locator('#signup-password');
    this.showPasswordButton = page.getByRole('button', { name: /Show password|Hide password/ });
    this.companyInput = page.locator('#signup-company');
    this.accountTypeSelect = page.locator('#signup-type');
    this.acceptTermsCheckbox = page.getByRole('checkbox', { name: 'Accept terms' });
    this.termsLink = page.getByRole('link', { name: 'Terms of Service' });
    this.privacyLink = page.getByRole('link', { name: 'Privacy Policy' });
    this.submitButton = page.getByRole('button', { name: 'Request beta access' });
    this.signInInsteadLink = page.getByRole('link', { name: 'Sign in instead' });
    this.resetPasswordLink = page.getByRole('link', { name: 'Reset password' });
    this.registrationClosedHeading = page.getByRole('heading', { name: 'Registration is by invitation' });
    this.goToSignInLink = page.getByRole('link', { name: 'Go to sign in' });
    this.thankYouHeading = page.getByRole('heading', { name: /Request received/ });
    this.resendWelcomeEmailButton = page.getByRole('button', { name: 'Resend' });
    this.goToPortalLink = page.getByRole('link', { name: 'Go to portal' });
  }

  async goto() {
    await this.page.goto(SignupPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  async expectClosed() {
    await expect(this.registrationClosedHeading).toBeVisible();
  }

  async expectFormVisible() {
    await expect(this.submitButton).toBeVisible();
  }

  /**
   * @param {{email: string, password: string, company: string, accountType: 'msp'|'var'|'vciso'|'enterprise', acceptTerms?: boolean}} data
   */
  async fillForm({ email, password, company, accountType, acceptTerms = true }) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.companyInput.fill(company);
    await this.accountTypeSelect.click();
    await this.page.getByRole('option', { name: this._accountTypeLabel(accountType) }).click();
    if (acceptTerms) await this.acceptTermsCheckbox.check();
  }

  /** @param {'msp'|'var'|'vciso'|'enterprise'} value */
  _accountTypeLabel(value) {
    return {
      msp: 'MSP / MSSP',
      var: 'VAR / Distributor',
      vciso: 'vCISO / Consultant',
      enterprise: 'Enterprise',
    }[value];
  }

  async submit() {
    await this.submitButton.click();
  }

  async expectThankYou() {
    await expect(this.thankYouHeading).toBeVisible({ timeout: 15_000 });
  }
}
