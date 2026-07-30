import { test, expect } from '@playwright/test';
const env = require('dotenv').config({path: '.env'});

if (env.error) { throw env.error;}

test('Audit Credentials', async ({ page }) => {

// Access Partner Portal
  await page.goto(process.env.DEV_LEGACY_PORTAL_URL, { waitUntil : 'load'});
  await page.waitForSelector('id=edit-name');
  await page.click('id=edit-name');
  await page.locator('id=edit-name').fill(process.env.VIJILAN_PARTNER);
  await page.click('id=edit-pass');
  await page.locator('id=edit-pass').fill(process.env.VIJILAN_PASSWORD);
  await page.locator('id=edit-submit').click();
  await page.waitForLoadState('load');
 
  // Partner Page
  await page.goto('http://partner.dev.msp.vijilantest.com/operations/credentials', { waitUntil : 'load'});
  await page.getByRole('link', { name: 'ARS-FowlerGilmo-006 ' }).click();
  await expect(page.locator('#modal-content')).toBeVisible();
  await page.locator('.close').click();
});

test('View Credentials', async ({ page }) => {
// Access Partner Portal
  await page.goto(process.env.DEV_LEGACY_PORTAL_URL, { waitUntil : 'load'});
  await page.waitForSelector('id=edit-name');
  await page.click('id=edit-name');
  await page.locator('id=edit-name').fill(process.env.VIJILAN_PARTNER);
  await page.click('id=edit-pass');
  await page.locator('id=edit-pass').fill(process.env.VIJILAN_PASSWORD);
  await page.locator('id=edit-submit').click();
  await page.waitForLoadState('load');
 
  // Partner Page
  await page.pause();
  await page.goto('http://partner.dev.msp.vijilantest.com/operations/credentials', { waitUntil : 'load'});
  await page.locator('tr:nth-child(19) > td > .col-sm-12.pi-padding-15').getByRole('link', { name: 'validate' }).first().click();
  await expect(page.locator('#modal-content')).toBeVisible();
  await page.locator('.close').click();
});

/*



*/