import { test, expect } from '@playwright/test';
const env = require('dotenv').config({path: '.env'});

if (env.error) { throw env.error;}

test('Validate Credentials - Office365', async ({ page }) => {
  // Login on Partner portal
  await page.goto(process.env.DEV_LEGACY_PORTAL_URL, { waitUntil : 'load'});
  await page.waitForSelector('id=edit-name');
  await page.click('id=edit-name');
  await page.locator('id=edit-name').fill(process.env.VIJILAN_PARTNER);
  await page.click('id=edit-pass');
  await page.locator('id=edit-pass').fill(process.env.VIJILAN_PASSWORD);
  await page.locator('id=edit-submit').click();
  await page.waitForLoadState('load');

  // Credentials Page and find Office365 Credentials
  //await page.pause();
  await page.goto('http://partner.dev.msp.vijilantest.com:8000/operations/credentials', { waitUntil : 'load'});
  await page.locator('#datatable_collector_credential').getByText('A Fowler Gilmore Trading');
  await page.locator('tr:nth-child(35) > td > .col-sm-12.pi-padding-15 > .row.pi-small-text.pi-margin-top-5 > .col-sm-12 > .btn.pi-btn-smaller.pi-btn-base').click();

  // Office365 Title
  await expect(page.getByRole('heading', { name: 'Microsoft 365' })).toHaveText('Microsoft 365');
  // Management Activity API
  await expect(page.getByText('Authentication:').first()).toHaveText('Authentication:');
  await expect(page.getByText('ActivityFeed.Read:')).toHaveText('ActivityFeed.Read:');
  await expect(page.getByText('ActivityFeed.ReadDlp:')).toHaveText('ActivityFeed.ReadDlp:');
  // Graph API
  await expect(page.getByText('Authentication:').nth(1)).toHaveText('Authentication:');
  await expect(page.getByText('Directory.Read.All:')).toHaveText('Directory.Read.All:');
  await expect(page.getByText('SecurityEvents.Read.All:')).toHaveText('SecurityEvents.Read.All:');
  await expect(page.getByText('User.Read.All:')).toHaveText('User.Read.All:');
  
  await page.locator('.close').click();
});

test('Validate Credentials - Microsoft Defender', async ({ page }) => {
  // Login on Partner portal
  await page.goto(process.env.DEV_LEGACY_PORTAL_URL, { waitUntil : 'load'});
  await page.waitForSelector('id=edit-name');
  await page.click('id=edit-name');
  await page.locator('id=edit-name').fill(process.env.VIJILAN_PARTNER);
  await page.click('id=edit-pass');
  await page.locator('id=edit-pass').fill(process.env.VIJILAN_PASSWORD);
  await page.locator('id=edit-submit').click();
  await page.waitForLoadState('load');

  // Credentials Page and find Office365 Credentials
  //await page.pause();
  await page.goto('http://partner.dev.msp.vijilantest.com:8000/operations/credentials', { waitUntil : 'load'});
  await page.locator('#datatable_collector_credential').getByText('A Fowler Gilmore Trading');
  await page.locator('tr:nth-child(39) > td > .col-sm-12.pi-padding-15 > .row.pi-small-text.pi-margin-top-5 > .col-sm-12 > .btn.pi-btn-smaller.pi-btn-base').click();

  // Microsoft Defender Title
  await expect(page.getByRole('heading', { name: 'Microsoft Defender' })).toHaveText('Microsoft Defender');
  // Endpoint API
  await expect(page.getByText('Authentication:').first()).toHaveText('Authentication:');
  await expect(page.getByText('SecurityAlert.Read.All:')).toHaveText('SecurityAlert.Read.All:');
  await expect(page.getByText('SecurityEvents.Read.All:')).toHaveText('SecurityEvents.Read.All:');
  await expect(page.getByText('SecurityIncident.Read.All:')).toHaveText('SecurityIncident.Read.All:');
  
  await page.locator('.close').click();
});


test('Validate Credentials - EntraID', async ({ page }) => {
  // Login on Partner portal
  await page.goto(process.env.DEV_LEGACY_PORTAL_URL, { waitUntil : 'load'});
  await page.waitForSelector('id=edit-name');
  await page.click('id=edit-name');
  await page.locator('id=edit-name').fill(process.env.VIJILAN_PARTNER);
  await page.click('id=edit-pass');
  await page.locator('id=edit-pass').fill(process.env.VIJILAN_PASSWORD);
  await page.locator('id=edit-submit').click();
  await page.waitForLoadState('load');

  // Credentials Page and find Office365 Credentials
  //await page.pause();
  await page.goto('http://partner.dev.msp.vijilantest.com:8000/operations/credentials', { waitUntil : 'load'});
  await page.locator('#datatable_collector_credential').getByText('A Fowler Gilmore Trading');
  await page.locator('tr:nth-child(36) > td > .col-sm-12.pi-padding-15 > .row.pi-small-text.pi-margin-top-5 > .col-sm-12 > .btn.pi-btn-smaller.pi-btn-base').click();

  // Microsoft Entra ID Title
  await expect(page.getByRole('heading', { name: 'Microsoft Entra ID' })).toHaveText('Microsoft Entra ID');
  // Endpoint API
  await expect(page.getByText('Authentication:').first()).toHaveText('Authentication:');
  await expect(page.getByText('Directory.Read.All:')).toHaveText('Directory.Read.All:');
  await expect(page.getByText('AuditLog.Read.All:')).toHaveText('AuditLog.Read.All:');
  
  await page.locator('.close').click();
});
