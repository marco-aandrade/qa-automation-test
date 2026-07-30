const env = require('dotenv').config({path: '.env'});

if (env.error) { throw env.error;}

class AuthPage {
  constructor(page) {
    this.page = page;
    this.emailInput = page.getByRole('textbox', { name: 'you@example.com' });
    this.passwordInput = page.getByRole('textbox', { name: '••••••••' });
    this.submitButton = page.getByRole('button', { name: 'Sign In' });
  }

  async navigate() {
    await this.page.goto(process.env.PROSPECT_AUTH_URL, { waitUntil : 'load'});
  }

  async authenticate() {
      await this.emailInput.click();
      await this.emailInput.fill(process.env.PROSPECT_USER);
      await this.passwordInput.click();
      await this.passwordInput.fill(process.env.PROSPECT_PASS);
      await this.submitButton.click();
      await this.page.waitForURL('**/portal/**');
  }
  async authenticateProspect(email, password) {
      await this.emailInput.click();
      await this.emailInput.fill(email);
      await this.passwordInput.click();
      await this.passwordInput.fill(password);
      await this.submitButton.click();
      await this.page.waitForURL('**/portal/**');
  }  

}

module.exports = {AuthPage} ;