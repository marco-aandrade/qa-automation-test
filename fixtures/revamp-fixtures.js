const { test: base, expect } = require('@playwright/test');
const { TicketsPage } = require('../pages/RevampPortal/tickets-page');
const { LoginRevampPage } = require('../pages/RevampPortal/login-revamp-page');
require('dotenv').config({ path: '.env' });

const test = base.extend({

// Revamp page login
  revampPage: async ({ page }, use) => {
    const loginRevamp = new LoginRevampPage(page);

    await loginRevamp.login(
      process.env.VIJILAN_PARTNER,
      process.env.VIJILAN_PARTNER_PASSWORD
    );

    await page.waitForURL(/verify-mfa/);
    console.log('[Fixture] Successfull Login → redirect to MFA');

    await loginRevamp.completeTfa(
      process.env.VIJILAN_PARTNER,
      process.env.VIJILAN_PARTNER_PASSWORD
    );
    console.log('[Fixture] MFA with success → active session');
    await page.waitForLoadState('load');

    await use(page);
  },
// ticketPage
  ticketsPage: async ({ revampPage }, use) => {
    const ticketsPage = new TicketsPage(revampPage);
    await ticketsPage.navigate();
    await ticketsPage.waitForTableToLoad();
    await use(ticketsPage);
  },
});

module.exports = { test, expect };