import { test, expect } from '@playwright/test';
const env = require('dotenv').config({path: '.env'});

if (env.error) { throw env.error;}

test('Issues Page - Partner', async ({ page }) => {

//Checkpoint Login
  await page.goto(process.env.DEV_LEGACY_PORTAL_URL, { waitUntil : 'load'});
  await page.click('id=i0116');
  await page.locator('id=i0116').fill(process.env.MS_EMAIL);
  // Next button
  await page.click('id=idSIButton9');
  await page.click('id=i0118');
  await page.locator('id=i0118').fill(process.env.MS_PASSWORD);
  // Submit button
  await page.click('id=i0118');
  // Remember signin YES
  await page.click('id=idSIButton9');

// Access on DEV Partner Portal
  await page.goto(process.env.DEV_LEGACY_PORTAL_URL, { waitUntil : 'load'});
  await page.waitForSelector('id=edit-name');
  await page.click('id=edit-name');
  await page.locator('id=edit-name').fill(process.env.VIJILAN_PARTNER);
  await page.click('id=edit-pass');
  await page.locator('id=edit-pass').fill(process.env.VIJILAN_PASSWORD);
  await page.locator('id=edit-submit').click();
  await page.waitForLoadState('load');

  // Access Issues (Update With Expect)
  await page.goto('https://partner.dev.msp.vijilantest.com/operations/issue', { waitUntil : 'load'});
  await page.pause();
  await expect(page.locator('span').filter({ hasText: 'assigned to' });
  await page.getByText('subscriber', { exact: true }).click();
  await page.locator('#div_content_search').getByText('search', { exact: true }).click();
  await page.getByText('open date', { exact: true }).click();
});



test('[Partner] Issues Page - Assigned To', async ({ page }) => {

//Checkpoint Login
  await page.goto(process.env.DEV_LEGACY_PORTAL_URL, { waitUntil : 'load'});
  await page.click('id=i0116');
  await page.locator('id=i0116').fill(process.env.MS_EMAIL);
  // Next button
  await page.click('id=idSIButton9');
  await page.click('id=i0118');
  await page.locator('id=i0118').fill(process.env.MS_PASSWORD);
  // Submit button
  await page.click('id=i0118');
  // Remember signin YES
  await page.click('id=idSIButton9');

// Access on DEV Partner Portal
  await page.goto(process.env.DEV_LEGACY_PORTAL_URL, { waitUntil : 'load'});
  await page.waitForSelector('id=edit-name');
  await page.click('id=edit-name');
  await page.locator('id=edit-name').fill(process.env.VIJILAN_PARTNER);
  await page.click('id=edit-pass');
  await page.locator('id=edit-pass').fill(process.env.VIJILAN_PASSWORD);
  await page.locator('id=edit-submit').click();
  await page.waitForLoadState('load');

  // Access Issues (Update With Expect)
  await page.goto('https://b25950d7-5a18-464a-aef7-436918eae3f9.us-4.checkpoint.security/operations/issue', { waitUntil : 'load'});
  await page.pause();
  await page.locator('span').filter({ hasText: 'assigned to' }).click();
  await page.getByText('subscriber', { exact: true }).click();
  await page.locator('#div_content_search').getByText('search', { exact: true }).click();
  await page.getByText('open date', { exact: true }).click();

  // Assigned To
  await page.locator('#filter_users_chosen').getByRole('textbox').click();
  await page.locator('#filter_users_chosen').getByText('A11 Facilities').click();
  await page.locator('.chosen-choices').first().click();
  await page.locator('#filter_subscriber_chosen').getByText('A Fowler Gilmore Trading').click();
  await page.getByRole('textbox', { name: 'Search' }).click();
  await page.getByRole('textbox', { name: 'Search' }).fill('teste');

  // Status checkbox
  await page.getByText('New', { exact: true }).click();
  await page.getByText('New', { exact: true }).click();
  await page.getByText('Open', { exact: true }).click();
  await page.getByText('Open', { exact: true }).click();
  await page.getByText('Closed', { exact: true }).click();
  await page.getByText('Closed', { exact: true }).click();
  await page.getByText('Canceled', { exact: true }).click();
  await page.getByText('Canceled', { exact: true }).click();

  // Severity
  await page.locator('#div_content_body_buttons_severity').getByText('Low', { exact: true }).click();
  await page.locator('#div_content_body_buttons_severity').getByText('Low', { exact: true }).click();
  await page.locator('#div_content_body_buttons_severity').getByText('Medium', { exact: true }).click();
  await page.locator('#div_content_body_buttons_severity').getByText('Medium', { exact: true }).click();  
  await page.locator('#div_content_body_buttons_severity').getByText('High', { exact: true }).click();
  await page.locator('#div_content_body_buttons_severity').getByText('High', { exact: true }).click(); 
  
  // Issue Type
  await page.getByText('Alert', { exact: true }).click();  
  await page.getByText('Incident', { exact: true }).click();
  await page.getByText('Request', { exact: true }).click();  


  // COnfirm Search
  await page.getByRole('button', { name: ' search' }).click();
});