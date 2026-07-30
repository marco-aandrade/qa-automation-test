const { test, expect } = require('@playwright/test');
const env = require('dotenv').config({path: '.env'});

if (env.error) { throw env.error;}

class LoginLegacyPage {
  constructor(page) {
    this.page = page;
    this.emailInput = page.locator('id=edit-name');
    this.passwordInput = page.locator('id=edit-pass');
    this.submitButton = page.locator('id=edit-submit');
    this.passwordErrorMessage = page.getByText('Error message Sorry,');
    this.emptyInputMessage = page.getByText('Username or email address field is required.');
  }

  async navigate() {
    await this.page.goto(process.env.PP_BASE_URL, { waitUntil : 'load'});
  }

  async fillEmail(email) {
      await this.emailInput.fill(email);
  }

  async fillPassword(password) {
      await this.passwordInput.fill(password); 
  }

  async clickButton() {
    await this.submitButton.click();
  }

  async login(email, password) {
    await this.navigate();
    await this.fillEmail(email);
    await this.fillPassword(password);
    await this.clickButton();
  }
}

module.exports = { LoginLegacyPage };

/*
getByText('Error message Password field')
getByText('Username or email address field is required.').click();
getByText('Password field is required.')
getByText('Error message Sorry,')

toHaveText('Sorry, unrecognized username or password. Have you forgotten your password?');
toHaveText('Sorry, unrecognized username or password.')
toHaveText('Password field is required.');
toHaveText('Username or email address field is required.');
*/