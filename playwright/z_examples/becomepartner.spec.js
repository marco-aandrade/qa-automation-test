import { test, expect } from '@playwright/test';
const env = require('dotenv').config({path: '.env'});

if (env.error) { throw env.error;}

test('Become a Partner - Signup with existing email', async ({ page }) => {
// Access on DEV Partner Portal
  await page.goto('http://partner.dev.msp.vijilantest.com/signup', { waitUntil : 'load'});
    // First name
  await page.waitForSelector('id=edit-first-name');
  await page.click('id=edit-first-name');
  await page.locator('id=edit-first-name').fill('Automated-FirstName');
    // LastName
  await page.click('id=edit-last-name');
  await page.locator('id=edit-last-name').fill('Test-LastName');  
    // Company Email
  await page.click('id=edit-email');
  await page.locator('id=edit-email').fill('marco.andrade@vijilan.com');
    // Company Name
  await page.click('id=edit-company-name');
  await page.locator('id=edit-company-name').fill('Automated Test Partner');  
    // Submit Button
  await page.pause();
  await page.locator('id=edit-submit-button').click();
  await page.waitForLoadState('load');
    // Eror message
  await expect(page.locator('#div_message_signup_sign_in')).toContainText('Error message Hello! It appears your company already has a Vijilan account. Please contact your administrator to be added as a user. If you have any questions, please contact support@vijilan.com.'); 
});

test('Become a Partner - Signup new email', async ({ page }) => {
// Access on DEV Partner Portal
  await page.goto('http://partner.dev.msp.vijilantest.com/signup', { waitUntil : 'load'});
    // First name
  await page.waitForSelector('id=edit-first-name');
  await page.click('id=edit-first-name');
  await page.locator('id=edit-first-name').fill('Automated-FirstName');
    // LastName
  await page.click('id=edit-last-name');
  await page.locator('id=edit-last-name').fill('Test-LastName');  
    // Company Email
  await page.click('id=edit-email');
  await page.locator('id=edit-email').fill('marco.andrade+300@vijilan.com');
    // Company Name
  await page.click('id=edit-company-name');
  await page.locator('id=edit-company-name').fill('Automated Test Partner');  
    // Submit Button
  await page.locator('id=edit-submit-button').click();
  await page.waitForLoadState('load');
    // Validation Email Sent
  await expect(page.getByRole('heading', { name: ' Validation Email Sent' })).toBeVisible();
});