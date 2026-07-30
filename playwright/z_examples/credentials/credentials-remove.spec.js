import { test, expect } from '@playwright/test';
const env = require('dotenv').config({path: '.env'});

if (env.error) { throw env.error;}

test('Remove Credentials', async ({ page }) => {
  // Login on Partner portal
  await page.goto(process.env.DEV_LEGACY_PORTAL_URL, { waitUntil : 'load'});
  await page.waitForSelector('id=edit-name');
  await page.click('id=edit-name');
  await page.locator('id=edit-name').fill(process.env.VIJILAN_PARTNER);
  await page.click('id=edit-pass');
  await page.locator('id=edit-pass').fill(process.env.VIJILAN_PASSWORD);
  await page.locator('id=edit-submit').click();
  await page.waitForLoadState('load');

  // Credentials Page and filter by new and validated
  await page.pause();
  await page.goto('http://partner.dev.msp.vijilantest.com/operations/credentials', { waitUntil : 'load'});
  await page.locator('.cursor-pointer.pi-margin-right-20.filter_status.pi-smaller-text.pi-text-grey > .fa-stack > .fa.fa-check').click();
  await page.locator('.cursor-pointer.pi-margin-right-20.filter_status.pi-smaller-text.pi-text-red > .fa-stack > .fa.fa-check').click();
  await page.locator('.cursor-pointer.pi-margin-right-20.filter_status.pi-smaller-text.pi-text-dark > .fa-stack > .fa.fa-check').click();
  await page.getByRole('button', { name: ' search' }).click();
  await page.waitForLoadState('load');
  await page.locator('#datatable_collector_credential').getByText('A Fowler Gilmore Trading');
  await page.getByRole('link', { name: 'Expired-MSDefender-' });
  await page.getByText('Expired-MSDefender-Credentials');
  await page.locator('tr:nth-child(13) > td > .col-sm-12.pi-padding-15 > .row.pi-small-text.pi-margin-top-5 > .col-sm-12 > .btn.pi-btn-smaller.pi-btn-red').click()
  await page.getByRole('button', { name: 'Confirm' }).click();

});
