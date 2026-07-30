// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for /login (new-portal/src/routes/login.tsx).
 *
 * The email/password inputs have no `id` — located by placeholder text
 * ("you@company.com" / "••••••••"), confirmed from source. "Sign in with
 * your organization" is the Entra SSO button for Vijilan staff
 * (@vijilan.com); it's currently inert until the IdP is registered on the
 * Supabase project (surfaces an inline error), so tests should only assert
 * that inline error, never a real SSO redirect.
 */
export class LoginPage extends BasePage {
  static URL = '/login';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.emailInput = page.getByPlaceholder('you@company.com');
    this.passwordInput = page.getByPlaceholder('••••••••');
    this.forgotPasswordLink = page.getByRole('link', { name: 'Forgot password?' });
    this.signInButton = page.getByRole('button', { name: 'Sign in' });
    this.orgSignInButton = page.getByRole('button', { name: 'Sign in with your organization' });
    this.createAccountLink = page.getByRole('link', { name: 'Create one' });
    this.quickLoginPanel = page.getByText('Quick login — demo / testing only');
  }

  async goto() {
    await this.page.goto(LoginPage.URL);
    await expect(this.signInButton).toBeVisible();
  }

  /**
   * @param {string} email
   * @param {string} password
   */
  async login(email, password) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.signInButton.click();
  }

  /**
   * Clicks a quick-login persona button — only rendered when the target
   * build has `VITE_DEV_LOGIN` or `VITE_DEMO_LOGIN` set (see
   * dev-login-panel.tsx). Buttons carry no id; matched by their `title`
   * attribute, which is always the persona's email. A successful click
   * signs out any current session, signs in as the persona, and redirects
   * to "/" — bypassing the MFA gate entirely (isTestAccount()).
   * @param {{email: string}} persona
   */
  async quickLoginAs(persona) {
    await this.page.locator(`button[title="${persona.email}"]`).click();
    await this.page.waitForURL((url) => url.pathname !== LoginPage.URL, { timeout: 15_000 });
  }

  async clickForgotPassword() {
    await this.forgotPasswordLink.click();
  }

  async clickCreateAccount() {
    await this.createAccountLink.click();
  }
}
