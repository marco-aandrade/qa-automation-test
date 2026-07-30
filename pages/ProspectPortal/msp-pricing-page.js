const { expect } = require('@playwright/test');
const env = require('dotenv').config({path: '.env'});
if (env.error) { throw env.error;}

class PricingPage {
  constructor(page) {
    this.page = page;

    // buttons 
    this.exportPdfButton = page.getByRole('button', { name: 'Export PDF' });
    this.resetQuoteButton = page.getByRole('button', { name: 'Reset Quote' });
    this.saveQuoteButton = page.getByRole('button', { name: 'Save Quote' });
    this.allResourcesButton = page.getByRole('link', { name: 'View All Resources' });
    this.downloadResourcesButton = page.getByRole('link', { name: 'Download Resources' });
    this.launchPocButton = page.getByRole('link', { name: 'Launch POC' });
    this.contactSupportButton = page.getByRole('link', { name: 'Contact Support' });
    
    // save quote locators
    this.quoteClientName = page.getByRole('textbox').first();
    this.quoteClientEmail = page.locator('input[type="email"]');
    this.quoteSave = page.locator('#modal-root').getByRole('button', { name: 'Save Quote' });
    this.quoteCancel = page.getByRole('button', { name: 'Cancel' });

    // service inputs
    this.trxEndpoint = page.getByRole('row', { name: '🛡️ TRX Endpoint (EDR/XDR)' }).getByRole('spinbutton');
    this.trxIdentity = page.getByRole('row', { name: '🔐 TRX Identity (ITDR) TRX' }).getByRole('spinbutton');
    this.trxVisibilityTrigger = page.locator('.flex.items-center.justify-end > div > .flex.items-center.gap-2 > .relative > .w-5');
    this.cloudSources = page.getByRole('row', { name: '☁️ Cloud Sources M365, Google' }).getByRole('spinbutton');
    this.criticalServices = page.getByRole('row', { name: '🖥️ Critical Servers Domain' }).getByRole('spinbutton');
    this.firewalls = page.getByRole('row', { name: '🔥 Firewalls & Appliances' }).getByRole('spinbutton');
    this.memberServers = page.locator('tr:nth-child(7) > td:nth-child(3) > .flex > .w-24');

    // discounts
    this.bundleDiscount = page.getByText('Bundle Discount (15%)');
    this.annualDiscount = page.getByText('Annual Discount (15%)');
    this.annualTrigger = page.locator('.flex.items-start > .flex.items-center.gap-2 > .relative > .w-5');
    this.subtotal = page.locator('.flex.justify-between > .font-semibold');
  }

  async navigate() {
    await this.page.goto("https://prospect.vijilan.com/portal/pricing", { waitUntil : 'load'});
    await this.page.waitForLoadState('load');
  }

  // Quote inputs
  async fillQuoteClientName(name) {
    await this.quoteClientName.click();
    await this.quoteClientName.fill(name);
  }  
  async fillQuoteClientEmail(email) {
    await this.quoteClientEmail.click();
    await this.quoteClientEmail.fill(email);
  }   

  // Service quantity fillers
  async fillTrxEndpoint(quantity) {
    await this.trxEndpoint.fill(quantity);
  }
  async fillTrxIdentity(quantity) {
    await this.trxIdentity.fill(quantity);
  }  
  async enableTrxVisibility() {
    await this.trxVisibilityTrigger.click();
  }     
  async fillCloudSources(quantity) {
    await this.cloudSources.fill(quantity);
  }  
  async fillCriticalServices(quantity) {
    await this.criticalServices.fill(quantity);
  }  
  async fillFirewalls(quantity) {
    await this.firewalls.fill(quantity);
  }  
  async fillMemberServers(quantity) {
    await this.memberServers.fill(quantity);
  }
}

module.exports = { PricingPage };