// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Tab key → { param, label }, from new-portal/src/routes/clients.$id.tsx.
 * `param` is the exact `?tab=` query value the route reads (kebab-case);
 * `label` is the visible tab text (some carry a live count, matched loosely).
 */
export const CLIENT_TABS = {
  onboarding: { param: 'onboarding', label: 'Onboarding' },
  incidentResponse: { param: 'incident-response', label: 'Incident Response' },
  coverage: { param: 'coverage', label: 'Coverage' },
  issues: { param: 'issues', label: /Issues/ },
  devices: { param: 'devices', label: /Devices/ },
  simulations: { param: 'simulations', label: 'Simulations' },
  integrations: { param: 'integrations', label: 'Integrations' },
  subscriptions: { param: 'subscriptions', label: /Subscriptions/ },
  contracts: { param: 'contracts', label: /Contracts/ },
  billing: { param: 'billing', label: /Billing/ },
  info: { param: 'info', label: 'Company info' },
};

/**
 * Page Object Model for /clients/$id (new-portal/src/routes/clients.$id.tsx).
 * Devices tab uses a real `<table>`; Subscriptions/Contracts are plain
 * `<ul>` lists; Info is a `<dl>` — reflected in the getters below rather
 * than assuming one shared table shape.
 */
export class ClientDetailPage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.tab = (key) => page.getByRole('tab', { name: CLIENT_TABS[key].label });

    // Devices tab
    this.devicesTable = page.locator('table');
    this.addDeviceButton = page.getByRole('button', { name: 'Add device' });

    // Billing tab
    this.viewAllInvoicesLink = page.getByRole('link', { name: /View all invoices/ });

    // Info tab
    this.infoList = page.locator('dl');
  }

  /** @param {string} clientId @param {keyof typeof CLIENT_TABS} [tabKey] */
  async goto(clientId, tabKey) {
    const query = tabKey ? `?tab=${encodeURIComponent(CLIENT_TABS[tabKey].param)}` : '';
    await this.page.goto(`/clients/${clientId}${query}`);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** @param {keyof typeof CLIENT_TABS} key */
  async openTab(key) {
    await this.tab(key).click();
  }

  /** @param {string} deviceName */
  deviceRow(deviceName) {
    return this.devicesTable.locator('tr').filter({ hasText: deviceName });
  }

  async expectDeniedOrNotFound() {
    await expect(
      this.page.getByText(/not found|access denied|forbidden/i),
    ).toBeVisible({ timeout: 10_000 });
  }
}
