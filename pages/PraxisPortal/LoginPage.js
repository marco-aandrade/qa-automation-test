// @ts-check
import { BasePage } from './BasePage.js';

/**
 * LoginPage — covers the /login route.
 * Handles the two-step flow: email/password → optional MFA OTP.
 *
 * Cross-checked against frontend/app/login/page.tsx (2026-07-24):
 *   - There is NO semantic heading element anywhere on this page — "Sign in"
 *     and "Two-factor authentication" are plain styled <div>s, not <h1>/<h2>.
 *     pageHeading below points at the Praxis logo image instead, the only
 *     stable "page identity" element available.
 *   - There is NO "forgot password" link in this build at all — the old
 *     `forgotPassword` getter was speculative and has been removed.
 *   - Errors surface via antd's `message.error(...)`, i.e. the same
 *     `.ant-message-error` toast convention used everywhere else in this
 *     suite (BasePage.errorToast) — NOT an `.ant-alert-error`/`[role=alert]`
 *     element, which never appears on this page. Use the inherited
 *     `errorToast` getter instead of a page-specific one.
 *   - The SSO link is a static build-time flag
 *     (`NEXT_PUBLIC_OIDC_ENABLED === "true"`), not conditioned on the typed
 *     email — there is no client-side "is this a Vijilan staff email"
 *     branch in the login form. The identity-aware silent-redirect behavior
 *     described in the Gherkin lives in components/AuthGuard.tsx and fires
 *     for *any* unauthenticated user hitting a protected route while the
 *     build flag is on — see authentication.spec.js's "unauthenticated
 *     protected route" test.
 */
export class LoginPage extends BasePage {
  static URL = '/login';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get emailInput()      { return this.page.getByLabel(/email/i).or(this.page.locator('input[autocomplete="username"]')); }
  get passwordInput()   { return this.page.locator('input[autocomplete="current-password"]'); }
  // Matches "Sign in" (credentials step) and "Verify" (MFA step) — only one
  // of the two steps is ever rendered at a time, so a single button locator
  // is safe to reuse across both.
  get submitButton()    { return this.page.getByRole('button', { name: /sign in|log in|continue|verify/i }); }
  get otpInput()        { return this.page.locator('input[inputmode="numeric"][autocomplete="one-time-code"]'); }
  get pageHeading()     { return this.page.getByAltText('Praxis AI'); }
  get ssoLink()         { return this.page.getByRole('link', { name: /sign in with sso/i }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(LoginPage.URL);
    await this.emailInput.waitFor({ state: 'visible' });
  }

  async fillEmail(email) {
    await this.emailInput.fill(email);
  }

  async fillPassword(password) {
    await this.passwordInput.fill(password);
  }

  async submit() {
    await this.submitButton.click();
  }

  async fillOtp(otp) {
    await this.otpInput.waitFor({ state: 'visible' });
    await this.otpInput.fill(otp);
    await this.submit();
  }

  /**
   * Full login flow. Pass otp only when MFA is enabled.
   */
  async login(email, password, otp = null) {
    await this.fillEmail(email);
    await this.fillPassword(password);
    await this.submit();
    if (otp) {
      await this.fillOtp(otp);
    }
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectLoginPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
    await this.emailInput.waitFor({ state: 'visible' });
    await this.passwordInput.waitFor({ state: 'visible' });
    await this.submitButton.waitFor({ state: 'visible' });
  }

  async expectErrorVisible(text = null) {
    await this.errorToast.waitFor({ state: 'visible' });
    if (text) {
      await this.page.getByText(text).waitFor({ state: 'visible' });
    }
  }

  async expectMfaPrompt() {
    await this.otpInput.waitFor({ state: 'visible' });
  }
}
