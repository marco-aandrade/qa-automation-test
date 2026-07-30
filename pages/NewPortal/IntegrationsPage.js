// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for /integrations (new-portal/src/routes/integrations.tsx)
 * — the partner-level integrations screen. Only shows: (a) secret-based PSA
 * connector cards (ConnectWise/Autotask/Zendesk/Freshservice/HaloPSA), each
 * opening a `SecretDialog`, and (b) a read-only "Client cloud connections"
 * roll-up across all clients. OAuth providers (Microsoft 365 / Entra ID) are
 * NOT configured here — that Connect/Disconnect action lives per-client, on
 * the client detail page's Integrations tab (see ClientDetailPage.js,
 * `integrations` tab key).
 */
export class IntegrationsPage extends BasePage {
  static URL = '/integrations';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.clientCloudConnectionsHeading = page.getByText('Client cloud connections');
    this.connectButton = (providerLabel) =>
      this.page.locator('.card, [class*="card"]').filter({ hasText: providerLabel }).getByRole('button', { name: /Connect|Try again/ });
    // SecretDialog
    this.secretDialogHeading = (providerLabel) => page.getByRole('heading', { name: `Connect ${providerLabel}` });
  }

  async goto() {
    await this.page.goto(IntegrationsPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** @param {string} providerLabel e.g. "ConnectWise", "Autotask", "Zendesk", "Freshservice", "HaloPSA" */
  async openSecretDialog(providerLabel) {
    await this.connectButton(providerLabel).click();
    await this.waitForDialog();
  }
}
