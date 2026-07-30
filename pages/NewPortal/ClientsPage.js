// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for /clients (new-portal/src/routes/clients.index.tsx).
 *
 * Table view renders expandable rows as a `div` grid (`ExpandableRow`), not
 * a plain HTML `<table>` — row lookup here uses text content rather than
 * `<tr>` structure so it works regardless of which view (table/tile) is
 * active.
 */
export class ClientsPage extends BasePage {
  static URL = '/clients';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.searchInput = page.getByPlaceholder('Search clients');
    this.tableViewToggle = page.getByRole('button', { name: 'Table view' });
    this.tileViewToggle = page.getByRole('button', { name: 'Tile view' });
    this.addClientButton = page.getByRole('button', { name: /Add client|New client/ });

    this.statusTab = (label) => page.getByRole('tab', { name: label });
    this.allTab = this.statusTab('All');
    this.activeTab = this.statusTab('Active');
    this.prospectTab = this.statusTab('Prospect');
    this.pendingSowTab = this.statusTab('Pending SOW');
    this.suspendedTab = this.statusTab('Suspended');
    this.decommissionedTab = this.statusTab('Decommissioned');
  }

  async goto() {
    await this.page.goto(ClientsPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** @param {string} clientName */
  clientRow(clientName) {
    return this.page.getByText(clientName, { exact: false }).first();
  }

  /** @param {string} clientName */
  async openClient(clientName) {
    await this.clientRow(clientName).click();
    await this.page.waitForURL(/\/clients\/[^/]+/);
  }

  /** @param {string} term */
  async search(term) {
    await this.searchInput.fill(term);
  }

  async clearSearch() {
    await this.searchInput.clear();
  }

  /** @param {string} clientName */
  async expectClientVisible(clientName) {
    await expect(this.clientRow(clientName)).toBeVisible();
  }

  async expectClientNotVisible(clientName) {
    await expect(this.page.getByText(clientName, { exact: false })).toHaveCount(0);
  }
}
