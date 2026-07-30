const { test, expect } = require('@playwright/test');
const { PricingPage } = require('../../../pages/ProspectPortal/msp-pricing-page');
const { AuthPage } = require('../../../pages/ProspectPortal/auth-page');

const env = require('dotenv').config({path: '.env'});

test.describe('E2E tests for msp-pricing.feature', () =>{
    let authProspect;
    let pricingPage;
    
    

    test.beforeEach(async ({page}) => {
       authProspect = new AuthPage(page);
       await authProspect.navigate();
       await authProspect.authenticate();
    });

    test('Scenario: Export Quote PDF', async ({page}) => {
        pricingPage = new PricingPage(page);
        await pricingPage.navigate();
        
        const [download] = await Promise.all([
            page.waitForEvent('download'),
            pricingPage.exportPdfButton.click()
        ]);
      
        expect(download.suggestedFilename()).toMatch(/\.pdf$/);
        expect(await download.failure()).toBeNull();
    });

    test('Scenario Outline:  [CW-6887] Quick actions Buttons redirect', async ({page}) => {
        pricingPage = new PricingPage(page);
        await pricingPage.navigate();
        await pricingPage.allResourcesButton.click();
        await expect(page).toHaveURL('https://prospect.vijilan.com/portal/resources');

        await pricingPage.navigate();
        await pricingPage.downloadResourcesButton.click(); //
        await expect(page).toHaveURL('https://prospect.vijilan.com/portal/resources');

        await pricingPage.navigate();
        await pricingPage.launchPocButton.click();
        await expect(page).toHaveURL('https://prospect.vijilan.com/portal/poc');

        await pricingPage.navigate();
        await pricingPage.contactSupportButton.click();
        await expect(page).toHaveURL('https://vijilan.com/contact-us/');
    });

    test('Scenario:  Reset Quote', async ({page}) => {
        pricingPage = new PricingPage(page);
        await pricingPage.navigate();

        await pricingPage.fillTrxEndpoint('10');
        await pricingPage.fillTrxIdentity('15');
        await pricingPage.resetQuoteButton.click();

        await expect(pricingPage.subtotal.first()).toContainText('0');
    });    

    test('Scenario Outline: Unexpected values for Client Email in Save Quote feature', async ({page}) => {
        const dataset = ['@domain','@domain.com','email@domain','email@','string','123','2026/12/12'];

        pricingPage = new PricingPage(page);
        await pricingPage.navigate();

        await pricingPage.saveQuoteButton.click();
        await pricingPage.fillQuoteClientName('Test Quote to mail');

        for (const email_input of dataset) {  
            await test.step('Validating email input: ${email_input}', async () => {    
                await pricingPage.fillQuoteClientEmail(email_input);
                await pricingPage.quoteSave.click();  
                await expect(page.getByText('Invalid input data')).toBeVisible();
            });
        }
    });

    test('Scenario: Annual discount appliance', async ({page}) => {
        pricingPage = new PricingPage(page);
        await pricingPage.navigate();

        await pricingPage.fillTrxEndpoint('10');
        await pricingPage.fillCriticalServices('20');
        await pricingPage.annualTrigger.click();
        await expect(pricingPage.annualDiscount).toBeVisible();

    });
    test('Scenario: Bundle Discount appliance', async ({page}) => {
        pricingPage = new PricingPage(page);
        await pricingPage.navigate();

        await pricingPage.fillTrxEndpoint('100');
        await pricingPage.fillTrxIdentity('500');
        await pricingPage.fillCriticalServices('100');
        await pricingPage.enableTrxVisibility();
        await expect(pricingPage.bundleDiscount).toBeVisible();
    });
});
