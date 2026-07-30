const { request } = require('@playwright/test');
const env = require('dotenv').config({path: '.env'});

class LoginRevampPage {

  constructor(page) {
    this.page = page;
    this.emailInput = page.getByRole('textbox', { name: 'Email address' });
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    this.loginButton = page.getByRole('button', { name: 'Log in' });

    this.tfaSubmit = page.getByRole('button', { name: 'LOGIN' });
  }

  async login(email, password) {
    await this.page.goto(process.env.REVAMP_BASE_URL);

    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);

    await this.loginButton.click();
    console.log("Login Completed - Redirected to MFA");
    await this.page.waitForURL(/verify-mfa/);
  }

  async getTfaCode(email, password) {
    const api = await request.newContext({
       baseURL: process.env.REVAMP_BASE_URL
    });

    const loginResponse = await api.post('/api/v1/users/login', {
      data: {
        email: email,
        password: password
      }
    });
    const body = await loginResponse.json();
    const twoFactorCode = body.data.two_factor_code;

    return twoFactorCode;
  }

  async completeTfa(email, password) {
    const tfa_code = String(await this.getTfaCode(email, password));
    const inputs = await this.page.locator('input.pincode-input-text').all();
    for (let i = 0; i < tfa_code.length; i++) {
      await inputs[i].click();
      await inputs[i].type(tfa_code[i], { delay: 50 });
    }
    await this.tfaSubmit.click();
    await this.page.waitForURL(/dashboard/);
    console.log("MFA Completed - Redirected to Home Page");
  }
}

module.exports = { LoginRevampPage };


/* Other TFA automatic fill options

  // Manual input (simulate keyboard)
  async completeTfa(email, password) {
    const tfa_code = String(await this.getTfaCode(email, password));
    await this.page.locator('input.pincode-input-text').first().click();

    for (const digit of tfa_code) {
      await this.page.keyboard.type(digit);
      await this.page.waitForTimeout(50); // Pequena pausa entre dígitos
    }

    await this.tfaSubmit.click();
  }
  
  // Fill by Event
  async completeTfa(email, password) {
    const tfa_code = String(await this.getTfaCode(email, password)); 

    const inputs = await this.page.locator('input.pincode-input-text').all();

    for (let i = 0; i < tfa_code.length; i++) {
      const input = inputs[i];

      await input.fill(tfa_code[i]);
      await input.evaluate((el, value) => {
        el.value = value;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, tfa_code[i]);
    }

    await this.tfaSubmit.click();
  }
*/