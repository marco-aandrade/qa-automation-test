import { test, expect } from '@playwright/test';
const env = require('dotenv').config({path: '.env'});

if (env.error) { throw env.error;}

test('Office365', async ({ page }) => {

// Login on Partner portal
  await page.goto(process.env.DEV_LEGACY_PORTAL_URL, { waitUntil : 'load'});
  await page.waitForSelector('id=edit-name');
  await page.click('id=edit-name');
  await page.locator('id=edit-name').fill(process.env.VIJILAN_PARTNER);
  await page.click('id=edit-pass');
  await page.locator('id=edit-pass').fill(process.env.VIJILAN_PASSWORD);
  await page.locator('id=edit-submit').click();
  await page.waitForLoadState('load');

  // Create Credentials Forms
  await page.goto('http://partner.dev.msp.vijilantest.com/operations/credentials/create', { waitUntil : 'load'});
  await page.waitForLoadState('networkidle');
  await page.locator('a').filter({ hasText: 'Click to select the Company' }).click();
  await page.locator('#edit_subscriber_chosen').getByRole('textbox').fill('org');
  await page.locator('#edit_subscriber_chosen').getByText('VSL-awsviji (org-1) DO NOT').click();
  await page.waitForLoadState('networkidle');
  await page.locator('a').filter({ hasText: 'Click to select the product' }).dblclick();
  await page.locator('#edit_service__2_chosen').first().waitFor({ state: 'visible' });
  await page.locator('#edit_service__2_chosen').getByRole('textbox').fill('Office');
  await page.locator('#edit_service__2_chosen').getByText('Office 365 & Defender').click();
  
  // Fill Microsoft Office365 Credentials
  await page.locator('#title').click();
  await page.locator('#title').fill('created-automation-credential-office365');
  await page.locator('#organization_id').click();
  await page.locator('#organization_id').fill(process.env.OFFICE365_TENANT_ID);
  await page.locator('#client_id').click();
  await page.locator('#client_id').fill(process.env.OFFICE365_APPLICATION_ID);
  await page.locator('#client_secret').click();
  await page.locator('#client_secret').fill(process.env.OFFICE365_SECRET_KEY);
  await page.locator('.search-choice-close').click();
  await page.locator('.chosen-choices').click();
  await page.locator('#edit_application_scope_chosen').getByText('Office').click();
  await page.locator('#expiration_date').click();
  await page.locator('#expiration_date').fill('2026-12-31');
  await page.locator('#expiration_date').click();
  await page.locator('#expiration_date').fill('2026-12-31');

  // Save and assert
  await page.getByRole('button', { name: 'Save' }).click();
  await page.waitForLoadState('networkidle');
  await page.getByText('Status message Office365').click();
  await expect(page.getByText('Status message Office365')).toContainText('Office365 credential was successfully created!');
});

test('Microsoft Defender', async ({ page }) => {

// Login on Partner portal
  await page.goto(process.env.DEV_LEGACY_PORTAL_URL, { waitUntil : 'load'});
  await page.waitForSelector('id=edit-name');
  await page.click('id=edit-name');
  await page.locator('id=edit-name').fill(process.env.VIJILAN_PARTNER);
  await page.click('id=edit-pass');
  await page.locator('id=edit-pass').fill(process.env.VIJILAN_PASSWORD);
  await page.locator('id=edit-submit').click();
  await page.waitForLoadState('networkidle');

  // Create Credentials Forms
  await page.goto('http://partner.dev.msp.vijilantest.com/operations/credentials/create', { waitUntil : 'load'});
  await page.waitForLoadState('load');
  await page.locator('a').filter({ hasText: 'Click to select the Company' }).click();
  await page.locator('#edit_subscriber_chosen').getByRole('textbox').fill('org');
  await page.locator('#edit_subscriber_chosen').getByText('VSL-awsviji (org-1) DO NOT').click();
  await page.waitForLoadState('networkidle');
  await page.locator('a').filter({ hasText: 'Click to select the product' }).dblclick();
  await page.locator('#edit_service__2_chosen').first().waitFor({ state: 'visible' });
  await page.locator('#edit_service__2_chosen').getByRole('textbox').fill('Office');
  await page.locator('#edit_service__2_chosen').getByText('Office 365 & Defender').click();

  // Fill Microsoft Defender Credentials
  await page.locator('#title').click();
  await page.locator('#title').fill('created-automation-credential-defender');
  await page.locator('#organization_id').click();
  await page.locator('#organization_id').fill(process.env.DEFENDER_TENANT_ID);
  await page.locator('#client_id').click();
  await page.locator('#client_id').fill(process.env.DEFENDER_APPLICATION_ID);
  await page.locator('#client_secret').click();
  await page.locator('#client_secret').fill(process.env.DEFENDER_SECRET_KEY);
  await page.locator('.search-choice-close').click();
  await page.locator('.chosen-choices').click();
  await page.locator('#edit_application_scope_chosen').getByText('Microsoft Defender').click();
  await page.locator('#expiration_date').click();
  await page.locator('#expiration_date').fill('2026-12-31');

  // Save and assert
  await page.getByRole('button', { name: 'Save' }).click();
  await page.waitForLoadState('networkidle');
  await page.getByText('Status message Office365').click();
  await expect(page.getByText('Status message Office365')).toContainText('Office365 credential was successfully created!');
});


test('Entra ID', async ({ page }) => {

// Login on Partner portal
  await page.goto(process.env.DEV_LEGACY_PORTAL_URL, { waitUntil : 'load'});
  await page.waitForSelector('id=edit-name');
  await page.click('id=edit-name');
  await page.locator('id=edit-name').fill(process.env.VIJILAN_PARTNER);
  await page.click('id=edit-pass');
  await page.locator('id=edit-pass').fill(process.env.VIJILAN_PASSWORD);
  await page.locator('id=edit-submit').click();
  await page.waitForLoadState('networkidle');

  // Create Credentials Forms
  await page.goto('http://partner.dev.msp.vijilantest.com/operations/credentials/create', { waitUntil : 'load'});
  await page.waitForLoadState('load');
  await page.locator('a').filter({ hasText: 'Click to select the Company' }).click();
  await page.locator('#edit_subscriber_chosen').getByRole('textbox').fill('org');
  await page.locator('#edit_subscriber_chosen').getByText('VSL-awsviji (org-1) DO NOT').click();
  await page.waitForLoadState('networkidle');
  await page.locator('a').filter({ hasText: 'Click to select the product' }).dblclick();
  await page.locator('#edit_service__2_chosen').first().waitFor({ state: 'visible' });
  await page.locator('#edit_service__2_chosen').getByRole('textbox').fill('Office');
  await page.locator('#edit_service__2_chosen').getByText('Office 365 & Defender').click();
  
  // Fill Microsoft Defender Credentials
  await page.locator('#title').click();
  await page.locator('#title').fill('created-automation-credential-entraid');
  await page.locator('#organization_id').click();
  await page.locator('#organization_id').fill(process.env.ENTRAID_TENANT_ID);
  await page.locator('#client_id').click();
  await page.locator('#client_id').fill(process.env.ENTRAID_APPLICATION_ID);
  await page.locator('#client_secret').click();
  await page.locator('#client_secret').fill(process.env.ENTRAID_SECRET_KEY);
  await page.locator('.search-choice-close').click();
  await page.locator('.chosen-choices').click();
  await page.locator('#edit_application_scope_chosen').getByText('Microsoft Entra ID').click();
  await page.locator('#expiration_date').click();
  await page.locator('#expiration_date').fill('2026-12-31');

  // Save and assert
  await page.getByRole('button', { name: 'Save' }).click();
  await page.waitForLoadState('networkidle');
  await page.getByText('Status message Office365').click();
  await expect(page.getByText('Status message Office365')).toContainText('Office365 credential was successfully created!');
});
