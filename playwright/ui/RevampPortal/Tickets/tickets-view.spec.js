const { test, expect, page } = require('@playwright/test');
const { TicketsPage } = require('../../../../pages/RevampPortal/tickets-page');
const { LoginRevampPage } = require('../../../../pages/RevampPortal/login-revamp-page');

const env = require('dotenv').config({path: '.env'});

test.describe('E2E tests for ticketOperationsDetails.feature', () =>{
    let loginRevamp;
    let ticketsPage;


  test.beforeEach(async ({page}) => {
    ticketsPage = new TicketsPage(page);
    loginRevamp = new LoginRevampPage(page);

    await loginRevamp.login(
      process.env.VIJILAN_PARTNER,
      process.env.VIJILAN_PARTNER_PASSWORD);
    
    await loginRevamp.completeTfa(
      process.env.VIJILAN_PARTNER,
      process.env.VIJILAN_PARTNER_PASSWORD);
  });

  test("View Tickets", async ({page}) => {
      await ticketsPage.navigate();
      await expect(ticketsPage.pageTitle).toBeVisible();
  });

});
