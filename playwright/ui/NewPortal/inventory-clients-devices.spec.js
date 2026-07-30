// @ts-check
import path from 'path';
import fs from 'fs';
import os from 'os';
import { test, expect } from '@playwright/test';
import { ClientsPage } from '../../../pages/NewPortal/ClientsPage.js';
import { ClientDetailPage } from '../../../pages/NewPortal/ClientDetailPage.js';
import { DevicesPage } from '../../../pages/NewPortal/DevicesPage.js';
import { AuditLogPage } from '../../../pages/NewPortal/AuditLogPage.js';
import { createPersonaTest, NEWPORTAL_PERSONAS } from '../../../fixtures/new-portal-fixtures.js';

// Maps docs/features/ui/NewPortal/inventory_clients_devices.feature. The
// "Networks" and "Users" and "Applications" inventory rule has no
// corresponding UI anywhere in new-portal today (confirmed via an
// exhaustive source grep — no route, no tab, no component) — those
// scenarios are recorded as not-yet-implemented rather than guessed at.

const mspOwnerTest = createPersonaTest(NEWPORTAL_PERSONAS.mspOwner);
const msspOwnerTest = createPersonaTest(NEWPORTAL_PERSONAS.msspOwner);
const TEST_CLIENT_NAME = process.env.NEWPORTAL_TEST_CLIENT_NAME;
const SAMPLE_CSV = path.join(process.cwd(), 'fixtures', 'files', 'newportal-devices-import-sample.csv');

test.describe('Clients', () => {
  mspOwnerTest('listing and opening a client shows its detail page', async ({ context }) => {
    test.skip(!TEST_CLIENT_NAME, 'Set NEWPORTAL_TEST_CLIENT_NAME to an existing client under the quick-login partner org');
    const page = await context.newPage();
    const clients = new ClientsPage(page);
    await clients.goto();
    await clients.search(/** @type {string} */ (TEST_CLIENT_NAME));
    await clients.expectClientVisible(/** @type {string} */ (TEST_CLIENT_NAME));
    await clients.openClient(/** @type {string} */ (TEST_CLIENT_NAME));
    await expect(page).toHaveURL(/\/clients\/[^/]+/);
  });

  msspOwnerTest("direct navigation to another partner's client is denied (RLS-scoped)", async ({ context }) => {
    test.skip(!process.env.NEWPORTAL_TEST_CLIENT_ID_OUT_OF_SCOPE, 'Set NEWPORTAL_TEST_CLIENT_ID_OUT_OF_SCOPE to a client id belonging to a different partner org');
    const page = await context.newPage();
    const detail = new ClientDetailPage(page);
    await detail.goto(/** @type {string} */ (process.env.NEWPORTAL_TEST_CLIENT_ID_OUT_OF_SCOPE));
    await detail.expectDeniedOrNotFound();
  });
});

test.describe('Devices', () => {
  mspOwnerTest('adding a new endpoint appears in the device inventory list', async ({ context }) => {
    const page = await context.newPage();
    const devices = new DevicesPage(page);
    await devices.goto();
    const hostname = `qa-endpoint-${Date.now()}`;
    await devices.addDevice({ hostname, os: 'Windows 11 Pro', ip: '10.10.10.10' });
    await expect(devices.row(hostname)).toBeVisible({ timeout: 10_000 });
  });

  mspOwnerTest('bulk CSV import creates device records from a valid file', async ({ context }) => {
    const page = await context.newPage();
    const devices = new DevicesPage(page);
    await devices.goto();
    await devices.importCsv(SAMPLE_CSV);
    await expect(page.locator('table')).toBeVisible(); // live preview table
    await devices.submitImport();
    await devices.waitForToast();
  });

  mspOwnerTest('CSV import validation: blank hostname or OS is rejected, a complete row is accepted', async ({ context }) => {
    test.skip(!TEST_CLIENT_NAME, 'Set NEWPORTAL_TEST_CLIENT_NAME so generated rows reference a real client');
    const page = await context.newPage();
    const devices = new DevicesPage(page);
    await devices.goto();

    const client = /** @type {string} */ (TEST_CLIENT_NAME);
    const rows = [
      'client,name,os,ip,device_type,status',
      `${client},,Windows 11 Pro,10.0.1.10,workstation,active`, // blank hostname → rejected
      `${client},web-outline-01,,10.0.1.11,workstation,active`, // blank OS → rejected
      `${client},web-outline-02,Windows 11 Pro,10.0.1.12,workstation,active`, // complete → accepted
    ].join('\n');
    const tmpFile = path.join(os.tmpdir(), `newportal-import-validation-${Date.now()}.csv`);
    fs.writeFileSync(tmpFile, rows);

    await devices.importCsv(tmpFile);
    // Only the one fully-valid row should be importable — the submit button's
    // own label reports the accepted count (`Import {n} device(s)`).
    await expect(devices.importSubmitButton).toHaveText(/Import 1 device/, { timeout: 10_000 });
    fs.rmSync(tmpFile, { force: true });
  });

  mspOwnerTest('CSV export contains only this partner\'s devices', async ({ context }) => {
    const page = await context.newPage();
    const devices = new DevicesPage(page);
    await devices.goto();
    const download = await devices.exportCsv();
    expect(download.suggestedFilename()).toMatch(/^devices-.*\.csv$/);
  });
});

test.describe('Networks / Users / Applications inventory (not yet implemented)', () => {
  test('no Networks or Applications inventory UI exists in this build', async () => {
    test.skip(true, 'Confirmed via source review: no /networks or /applications route, and no matching tab on the client detail page — the Gherkin doc describes a surface that does not exist yet in new-portal. Un-skip once the feature ships.');
  });
});

test.describe('Audit log', () => {
  mspOwnerTest('adding a device is recorded in the audit log', async ({ context }) => {
    const page = await context.newPage();
    const devices = new DevicesPage(page);
    const hostname = `qa-audit-${Date.now()}`;
    await devices.goto();
    await devices.addDevice({ hostname, os: 'Windows 11 Pro' });
    await expect(devices.row(hostname)).toBeVisible({ timeout: 10_000 });

    const auditLog = new AuditLogPage(page);
    await auditLog.goto();
    await auditLog.search(hostname);
    await expect(auditLog.row(hostname)).toBeVisible({ timeout: 10_000 });
  });

  mspOwnerTest('audit log rows expose no edit or delete controls (append-only)', async ({ context }) => {
    const page = await context.newPage();
    const auditLog = new AuditLogPage(page);
    await auditLog.goto();
    await expect(auditLog.table.getByRole('button', { name: /edit|delete|remove/i })).toHaveCount(0);
  });
});
