// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for /devices (new-portal/src/routes/devices.tsx),
 * including the `NewEndpointDialog` (add-device form) and
 * `ImportDevicesDialog` (CSV bulk import).
 *
 * CSV import/export headers (confirmed from source): `client,name,os,ip,
 * device_type,status` on import, plus a trailing `last_seen_at` on export.
 * The `client` column is ignored by the import when the dialog is opened
 * already scoped to one client (`clientId` locked).
 */
export class DevicesPage extends BasePage {
  static URL = '/devices';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.searchInput = page.getByPlaceholder('name, client, vendor');
    this.workstationsTab = page.getByRole('tab', { name: /Workstations/ });
    this.serversTab = page.getByRole('tab', { name: /Servers/ });
    this.sensorsTab = page.getByRole('tab', { name: /ThreatSensor/ });

    this.addDeviceButton = page.getByRole('button', { name: 'Add device' });
    this.importButton = page.getByRole('button', { name: 'Import' });
    this.exportButton = page.getByRole('button', { name: 'Export' });

    this.table = page.locator('table');

    // NewEndpointDialog
    this.hostnameInput = page.locator('#ep-host');
    this.osInput = page.locator('#ep-os');
    this.ipInput = page.locator('#ep-ip');
    this.categorySelect = page.getByRole('combobox').filter({ hasText: /Workstation|Server|ThreatSensor|Category/ });
    this.statusSelect = page.getByRole('combobox').filter({ hasText: /active|inactive|decommissioned|Status/i });
    this.submitAddDeviceButton = page.getByRole('button', { name: 'Add device' }).last();

    // ImportDevicesDialog
    this.chooseCsvFileButton = page.getByRole('button', { name: 'Choose CSV file' });
    this.csvFileInput = page.locator('input[type="file"][accept*="csv"]');
    this.loadTemplateButton = page.getByRole('button', { name: 'Load template' });
    this.importSubmitButton = page.getByRole('button', { name: /^Import \d+ device/ });
  }

  async goto() {
    await this.page.goto(DevicesPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** @param {string} deviceName */
  row(deviceName) {
    return this.table.locator('tr').filter({ hasText: deviceName });
  }

  async openAddDeviceDialog() {
    await this.addDeviceButton.click();
    await this.waitForDialog();
  }

  /** @param {{hostname: string, os: string, ip?: string}} data */
  async addDevice({ hostname, os, ip }) {
    await this.openAddDeviceDialog();
    await this.hostnameInput.fill(hostname);
    await this.osInput.fill(os);
    if (ip) await this.ipInput.fill(ip);
    await this.submitAddDeviceButton.click();
  }

  async openImportDialog() {
    await this.importButton.click();
    await this.waitForDialog();
  }

  /** @param {string} filePath absolute path to a CSV file with headers client,name,os,ip,device_type,status */
  async importCsv(filePath) {
    await this.openImportDialog();
    await this.csvFileInput.setInputFiles(filePath);
  }

  async submitImport() {
    await this.importSubmitButton.click();
  }

  async exportCsv() {
    const [download] = await Promise.all([
      this.page.waitForEvent('download'),
      this.exportButton.click(),
    ]);
    return download;
  }
}
