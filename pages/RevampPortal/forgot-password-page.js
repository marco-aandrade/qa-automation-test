class ForgotPasswordPage {
  constructor(page) {
    this.page = page;

    this.emailInput = page.getByLabel('Email address');
    this.recaptchaFrame = page.frameLocator('iframe[title="reCAPTCHA"]').getByRole('checkbox');
    this.requestNewPasswordButton = page.getByRole('button', {
      name: /request new password/i,
    });
    this.emailErrorMessage = page.locator('p').filter({ hasText: /email/i }).first();
  }

  async goto() {
    await this.page.goto('/forgot-password');
  }

  async requestPasswordReset(email) {
    await this.emailInput.fill(email);
    await this.requestNewPasswordButton.click();
  }

  async solveRecaptcha() {
    // In test environments, reCAPTCHA is usually mocked or bypassed.
    // If needed, interact via: await this.recaptchaFrame.click();
  }
}

module.exports = { ForgotPasswordPage };