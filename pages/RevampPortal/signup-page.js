class SignupPage {
  constructor(page) {
    this.page = page;

    this.companyNameInput = page.getByLabel('Company Name');
    this.emailInput = page.getByLabel('Email address');
    this.firstNameInput = page.getByLabel(/first name/i);
    this.lastNameInput = page.getByLabel(/last name/i);
    this.phoneInput = page.getByLabel(/phone/i);
    this.recaptchaFrame = page.frameLocator('iframe[title="reCAPTCHA"]').getByRole('checkbox');
    this.submitButton = page.getByRole('button', { name: /sign up|submit/i });
    this.loginLink = page.getByText(/log in|already have an account/i);
  }

  async goto() {
    await this.page.goto('/signup');
  }

  async fillForm(data) {
    await this.companyNameInput.fill(data.companyName);
    await this.emailInput.fill(data.email);
    if (data.firstName) await this.firstNameInput.fill(data.firstName);
    if (data.lastName) await this.lastNameInput.fill(data.lastName);
    if (data.phone) await this.phoneInput.fill(data.phone);
  }

  async submit() {
    await this.submitButton.click();
  }
}

module.exports = { SignupPage };