// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from '../BasePage.js';

/**
 * Page Object Model for /admin/partners/$id (new-portal/src/routes/
 * admin.partners.$id.tsx).
 *
 * "View as partner" is the ONLY impersonation entry point in the whole app
 * (`staff.caps.impersonate_view`) and it always starts in "view" mode —
 * there is no direct "act" button here. Reaching act-as mode is a two-step
 * flow: click "View as partner" here, then use the `ImpersonationBanner`'s
 * "Switch to act-as" control (see AppShellPage.js) once inside the
 * impersonated session.
 */
export class AdminPartnerDetailPage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.backToPartnersLink = page.getByRole('link', { name: 'Back to partners' });
    this.viewAsPartnerButton = page.getByRole('button', { name: 'View as partner' });
    this.saveChangesButton = page.getByRole('button', { name: 'Save changes' });

    this.companyNameInput = page.getByLabel(/Company name/);
    this.partnerTypeSelect = page.getByLabel(/Partner type/);
    this.statusSelect = page.getByLabel(/^Status/);
    this.accountManagerInput = page.getByLabel(/Account manager/);
    this.internalNotesTextarea = page.getByLabel(/Internal notes/);

    this.teamTable = page.locator('table');
    this.activeSubscriptionsStat = page.getByText('Active subscriptions');
    this.clientsStat = page.getByText('Clients', { exact: true });
    this.teamMembersStat = page.getByText('Team members');
  }

  /** @param {string} partnerId */
  async goto(partnerId) {
    await this.page.goto(`/admin/partners/${partnerId}`);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** Starts impersonation in "view" mode and lands on the impersonated dashboard. */
  async startViewAsPartner() {
    await this.viewAsPartnerButton.click();
    await this.page.waitForURL('/');
  }

  async saveChanges() {
    await this.saveChangesButton.click();
  }

  async expectViewAsPartnerHidden() {
    await expect(this.viewAsPartnerButton).not.toBeVisible();
  }
}
