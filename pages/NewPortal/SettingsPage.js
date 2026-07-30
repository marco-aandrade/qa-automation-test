// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for /settings (new-portal/src/routes/settings.tsx),
 * including `NotificationPreferencesCard` and `BrandingTab`.
 *
 * Switches have no per-switch `id` — located by their adjacent `<Label>`
 * text via `getByRole('switch', {name})`, which Radix's `Switch` (shadcn)
 * exposes correctly through its `aria-label`/associated label.
 */
export class SettingsPage extends BasePage {
  static URL = '/settings';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.profileTab = page.getByRole('tab', { name: 'Profile' });
    this.notificationsTab = page.getByRole('tab', { name: 'Notifications' });
    this.brandingTab = page.getByRole('tab', { name: 'Branding' });

    // Notifications
    this.notificationPreferencesHeading = page.getByText('Notification preferences');
    this.quoteSentSwitch = page.getByRole('switch', { name: 'Quote sent' });
    this.contractSignedSwitch = page.getByRole('switch', { name: 'Contract signed' });
    this.invoiceDueSwitch = page.getByRole('switch', { name: 'Invoice due' });
    this.psmNotificationsSwitch = page.getByRole('switch', { name: 'PSM notifications' });
    this.marketingEmailsSwitch = page.getByRole('switch', { name: 'Marketing emails' });
    this.phoneInput = page.locator('#np-phone');
    this.smsAlertsSwitch = page.getByRole('switch', { name: 'SMS alerts' });
    this.savePreferencesButton = page.getByRole('button', { name: 'Save preferences' });

    // Branding
    this.uploadLogoButton = page.getByRole('button', { name: 'Upload logo' });
    this.removeLogoButton = page.getByRole('button', { name: 'Remove' });
    this.accentColorInput = page.locator('input[type="color"]');
    this.saveBrandingButton = page.getByRole('button', { name: 'Save branding' });

    // Danger zone
    this.logOutButton = page.getByRole('button', { name: 'Log out' });
  }

  async goto() {
    await this.page.goto(SettingsPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  async openNotificationsTab() {
    await this.notificationsTab.click();
    await expect(this.notificationPreferencesHeading).toBeVisible();
  }

  async openBrandingTab() {
    await this.brandingTab.click();
  }

  /** @param {string} phone E.164 format, e.g. "+15551234567" */
  async setPhone(phone) {
    await this.phoneInput.fill(phone);
  }

  async savePreferences() {
    await this.savePreferencesButton.click();
  }
}
