const { request } = require('@playwright/test');

class RevampAuthService {

  static async getMfaCode(email, password) {

    const api = await request.newContext({
      baseURL: process.env.REVAMP_API_URL
    });

    // LOGIN
    const loginResponse = await api.post('/api/v1/users/login', {
      data: {
        email: email,
        password: password
      }
    });
    if (!loginResponse.ok()) { 
      throw new Error(`Login API failed: ${loginResponse.status()}`);
    }

    const loginBody = await loginResponse.json();

    const accessToken = loginBody.data.access_token;
    const twoFactorCode = loginBody.data.two_factor_code;

    // VERIFY MFA
    const verifyResponse = await api.post('/api/v1/users/verify-mfa', {
      headers: {
        Authorization: `Bearer ${accessToken}`
      },
      data: {
        two_factor_code: twoFactorCode
      }
    });
    if (!verifyResponse.ok()) {
      throw new Error(`MFA verification failed: ${verifyResponse.status()}`);
    }

    return {
      token: accessToken,
      code: twoFactorCode
    };
  }

}

module.exports = { RevampAuthService };