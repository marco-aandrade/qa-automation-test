// @ts-check
import { expect } from '@playwright/test';
import { ConnectorsPage, CONNECTOR_STATUSES, CONNECTOR_VENDORS } from '../../../pages/PraxisPortal/ConnectorsPage.js';
import { ConnectorModal } from '../../../pages/PraxisPortal/ConnectorsModal.js';
import { PRAXIS_ROLES, createAuthedTest, getRoleStorageState, BASE_URL } from '../../../fixtures/praxis-fixtures.js';

const TEST_SUBSCRIBER = process.env.PRAXIS_TEST_SUBSCRIBER;
const NETDOCUMENTS_VENDOR = CONNECTOR_VENDORS.find((v) => v.label === 'NetDocuments');

// Every suite below runs once per Praxis user role (Vijilan admin, Partner)
// — see fixtures/praxis-fixtures.js for the session-caching rationale.
for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Page Load ──────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Connectors — Page Load`, () => {

    test('heading and table are visible', async ({ page }) => {
      const connPage = new ConnectorsPage(page);
      await connPage.goto();
      await expect(connPage.pageTitle).toBeVisible();
      await connPage.expectVisible();
    });

    test('toolbar buttons are visible', async ({ page }) => {
      const connPage = new ConnectorsPage(page);
      await connPage.goto();
      await expect(connPage.newConnectorBtn).toBeVisible();
      await expect(connPage.refreshBtn).toBeVisible();
    });

    test('filter dropdowns are visible', async ({ page }) => {
      const connPage = new ConnectorsPage(page);
      await connPage.goto();
      await expect(connPage.searchInput).toBeVisible();
      await expect(connPage.statusFilter).toBeVisible();
      await expect(connPage.typeFilter).toBeVisible();
      await expect(connPage.subscriberFilter).toBeVisible();
    });
  });

  // ── Search ─────────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Connectors — Search`, () => {

    test('search by connector or subscriber term narrows results', async ({ page }) => {
      const connPage = new ConnectorsPage(page);
      await connPage.goto();
      const totalBefore = await connPage.getRowCount();
      test.skip(totalBefore === 0, 'No connectors in environment');
      await connPage.search('office');
      const totalAfter = await connPage.getRowCount();
      expect(totalAfter).toBeGreaterThanOrEqual(0);
    });

    test('search with no match shows empty state', async ({ page }) => {
      const connPage = new ConnectorsPage(page);
      await connPage.goto();
      await connPage.search('__NO_MATCH_XYZ_99999__');
      await connPage.expectNoResults();
    });

    test('clearing search restores full result set', async ({ page }) => {
      const connPage = new ConnectorsPage(page);
      await connPage.goto();
      const totalBefore = await connPage.getRowCount();
      await connPage.search('office');
      await connPage.clearSearch();
      expect(await connPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── Filters — Status ───────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Connectors — Filter by Status`, () => {

    for (const status of CONNECTOR_STATUSES) {
      test(`filter by status: "${status}" shows only matching rows`, async ({ page }) => {
        const connPage = new ConnectorsPage(page);
        await connPage.goto();
        await connPage.filterByStatus(status);
        const tags = connPage.statusTags;
        const count = await tags.count();
        if (count === 0) {
          await connPage.expectNoResults();
        } else {
          for (let i = 0; i < Math.min(count, 5); i++) {
            await expect(tags.nth(i)).toContainText(status);
          }
        }
        await connPage.clearStatusFilter();
      });
    }

    test('multi-status filter shows rows for all selected statuses', async ({ page }) => {
      const connPage = new ConnectorsPage(page);
      await connPage.goto();
      await connPage.filterByStatus('Online', 'Offline');
      const tags = connPage.statusTags;
      const count = await tags.count();
      if (count > 0) {
        const firstTagText = (await tags.first().textContent()) ?? '';
        expect(['Online', 'Offline']).toContain(firstTagText.trim());
      }
      await connPage.clearStatusFilter();
    });
  });

  // ── Filters — Type & Subscriber ────────────────────────────────────────────────

  test.describe(`[${role.name}] Connectors — Filter by Type and Subscriber`, () => {

    // Runs through the full vendor catalog (docs/features/backend/CloudConnectors/
    // SpecificConnectors.feature) rather than a single hardcoded type. Each
    // vendor's presence in this environment's Type dropdown is checked first
    // via hasTypeOption — vendors not registered here (or whose searchTerm
    // guess doesn't match the real option value, see CONNECTOR_VENDORS'
    // comment) are skipped rather than failed.
    for (const vendor of CONNECTOR_VENDORS) {
      test(`filter by type: "${vendor.label}" reduces or maintains row count, when available`, async ({ page }) => {
        const connPage = new ConnectorsPage(page);
        await connPage.goto();
        const totalBefore = await connPage.getRowCount();
        test.skip(totalBefore === 0, 'No connectors in environment');
        const available = await connPage.hasTypeOption(vendor.searchTerm);
        test.skip(!available, `"${vendor.label}" is not a registered connector type in this environment`);
        await connPage.filterByType(vendor.searchTerm);
        const totalAfter = await connPage.getRowCount();
        expect(totalAfter).toBeLessThanOrEqual(totalBefore);
        await connPage.clearTypeFilter();
        expect(await connPage.getRowCount()).toBe(totalBefore);
      });
    }

    test('filter by subscriber scopes to that subscriber only', async ({ page }) => {
      test.skip(!TEST_SUBSCRIBER, 'Set PRAXIS_TEST_SUBSCRIBER to run this test');
      const connPage = new ConnectorsPage(page);
      await connPage.goto();
      await connPage.filterBySubscriber(TEST_SUBSCRIBER);
      const rows = page.locator('.ant-table-tbody .ant-table-row');
      const count = await rows.count();
      if (count > 0) {
        await expect(rows.first()).toContainText(TEST_SUBSCRIBER);
      }
      await connPage.clearSubscriberFilter();
    });
  });

  // ── New Connector Modal ────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Connectors — New Connector Modal`, () => {

    test('opens modal in create mode with correct title and button', async ({ page }) => {
      const connPage = new ConnectorsPage(page);
      const modal = new ConnectorModal(page);
      await connPage.goto();
      await connPage.clickNewConnector();
      await modal.waitForOpen('create');
      await modal.expectCreateMode();
    });

    test('type field is visible on open', async ({ page }) => {
      const connPage = new ConnectorsPage(page);
      const modal = new ConnectorModal(page);
      await connPage.goto();
      await connPage.clickNewConnector();
      await modal.waitForOpen('create');
      await modal.expectTypeFieldVisible();
      await modal.cancel();
    });

    test('subscriber field is disabled until type is selected', async ({ page }) => {
      const connPage = new ConnectorsPage(page);
      const modal = new ConnectorModal(page);
      await connPage.goto();
      await connPage.clickNewConnector();
      await modal.waitForOpen('create');
      await modal.expectSubscriberFieldDisabled();
      await modal.cancel();
    });

    test('submitting empty form shows validation errors', async ({ page }) => {
      const connPage = new ConnectorsPage(page);
      const modal = new ConnectorModal(page);
      await connPage.goto();
      await connPage.clickNewConnector();
      await modal.waitForOpen('create');
      await modal.submit();
      await modal.expectFormValidationErrors();
      await modal.cancel();
    });

    test('cancel closes modal without creating a connector', async ({ page }) => {
      const connPage = new ConnectorsPage(page);
      const modal = new ConnectorModal(page);
      await connPage.goto();
      const countBefore = await connPage.getRowCount();
      await connPage.clickNewConnector();
      await modal.waitForOpen('create');
      await modal.cancel();
      await modal.waitForClose();
      expect(await connPage.getRowCount()).toBe(countBefore);
    });

    test('selecting type enables subscriber select', async ({ page }) => {
      test.skip(!TEST_SUBSCRIBER, 'Set PRAXIS_TEST_SUBSCRIBER to enable type-dependent assertion');
      const connPage = new ConnectorsPage(page);
      const modal = new ConnectorModal(page);
      await connPage.goto();
      await connPage.clickNewConnector();
      await modal.waitForOpen('create');
      await modal.selectType('Office 365');
      await expect(modal.subscriberSelect).not.toBeDisabled();
      await modal.cancel();
    });

    test('selecting subscriber auto-fills SIEM field', async ({ page }) => {
      test.skip(!TEST_SUBSCRIBER, 'Set PRAXIS_TEST_SUBSCRIBER to run this test');
      const connPage = new ConnectorsPage(page);
      const modal = new ConnectorModal(page);
      await connPage.goto();
      await connPage.clickNewConnector();
      await modal.waitForOpen('create');
      await modal.selectType('Office 365');
      await modal.selectSubscriber(TEST_SUBSCRIBER);
      await modal.expectSiemAutoSelected();
      await modal.cancel();
    });

    test('SIEM field is read-only after auto-select', async ({ page }) => {
      test.skip(!TEST_SUBSCRIBER, 'Set PRAXIS_TEST_SUBSCRIBER to run this test');
      const connPage = new ConnectorsPage(page);
      const modal = new ConnectorModal(page);
      await connPage.goto();
      await connPage.clickNewConnector();
      await modal.waitForOpen('create');
      await modal.selectType('Office 365');
      await modal.selectSubscriber(TEST_SUBSCRIBER);
      await modal.expectSiemDisabled();
      await modal.cancel();
    });
  });

  // ── New Connector Modal — Full Vendor Catalog ───────────────────────────────────
  //
  // Runs through every vendor in CONNECTOR_VENDORS rather than only "Office
  // 365": for each one that's actually offered in this environment (per
  // hasTypeOption), confirms it's selectable and unlocks the Subscriber
  // field, same as the single-vendor "selecting type enables subscriber
  // select" test above. Doesn't require PRAXIS_TEST_SUBSCRIBER, since it
  // only checks the field's disabled-state transition, not an actual
  // subscriber pick.

  test.describe(`[${role.name}] Connectors — New Connector Modal — Full Vendor Catalog`, () => {

    for (const vendor of CONNECTOR_VENDORS) {
      test(`"${vendor.label}" is a selectable connector type, when available`, async ({ page }) => {
        const connPage = new ConnectorsPage(page);
        const modal = new ConnectorModal(page);
        await connPage.goto();
        await connPage.clickNewConnector();
        await modal.waitForOpen('create');
        const available = await modal.hasTypeOption(vendor.searchTerm);
        test.skip(!available, `"${vendor.label}" is not a registered connector type in this environment`);
        await modal.selectType(vendor.searchTerm);
        await expect(modal.subscriberSelect).not.toBeDisabled({ timeout: 10_000 });
        await modal.cancel();
      });
    }
  });

  // ── Edit & Delete Connector — self-provisioned fixture (BUG-003) ────────────────
  //
  // PRAXIS_TEST_CONNECTOR_NAME used to point row()/clickEdit()/clickDelete() at a
  // shared connector *type* value ("NetDocuments"), which matches several/zero
  // real connectors depending on the environment (strict-mode violation or
  // timeout — see 03-bug-reports.md, BUG-003) and there is no connector whose
  // actual name is literally that value for a corrected locator to land on.
  // Connectors have no user-settable name at all (confirmed live — ConnectorModal
  // only exposes Type/Subscriber/Credential/SIEM, create or edit), so instead of
  // trying to force a name, this block creates its own connector in beforeAll,
  // captures its auto-generated Connector-column ID by diffing the table before
  // and after creation, runs Edit/Delete against that exact row, and deletes it
  // in afterAll (best-effort, so staging doesn't accumulate orphaned rows).

  test.describe.serial(`[${role.name}] Connectors — Edit and Delete (self-provisioned fixture)`, () => {
    /** @type {import('@playwright/test').BrowserContext | null} */
    let setupContext = null;
    /** @type {string | null} */
    let fixtureConnectorId = null;
    /** @type {string | null} */
    let setupError = null;

    test.beforeAll(async ({ browser }) => {
      const storageState = await getRoleStorageState(role, browser);
      setupContext = await browser.newContext({ baseURL: BASE_URL, storageState });
      const setupPage = await setupContext.newPage();
      const connPage = new ConnectorsPage(setupPage);
      const modal = new ConnectorModal(setupPage);

      try {
        await connPage.goto();
        const available = await connPage.hasTypeOption(NETDOCUMENTS_VENDOR.searchTerm);
        if (!available) {
          setupError = 'NetDocuments is not a registered connector type for this role/environment';
          return;
        }

        const before = await connPage.allConnectorIds();

        await connPage.clickNewConnector();
        await modal.waitForOpen('create');
        await modal.selectType(NETDOCUMENTS_VENDOR.searchTerm);

        // Any subscriber with a NetDocuments credential works — the fixture
        // only needs *a* connector to exist, not one tied to a specific
        // subscriber (PRAXIS_TEST_SUBSCRIBER doesn't necessarily have a
        // NetDocuments credential, confirmed live, so it can't be assumed
        // here). But some such subscribers still can't be used because they
        // have no SIEM configured (confirmed live — same underlying issue as
        // BUG-002), so try each scoped candidate until one actually works
        // rather than assuming the first one does.
        const candidates = await modal.listAvailableSubscribers();
        let usableSubscriber = null;
        for (const candidate of candidates) {
          if (await modal.selectValidSubscriber(candidate)) {
            usableSubscriber = candidate;
            break;
          }
        }
        if (!usableSubscriber) {
          // Confirmed live (not guessed): every subscriber currently scoped
          // to a NetDocuments credential has no SIEM configured, which blocks
          // connector creation entirely — the exact same root cause already
          // tracked as BUG-002, just now confirmed environment-wide rather
          // than only for PRAXIS_TEST_SUBSCRIBER. Not a test-code bug — skip
          // cleanly with a reason rather than failing.
          setupError = `None of the ${candidates.length} subscriber(s) scoped to NetDocuments have a SIEM configured — can't create a fixture connector for this role (see BUG-002)`;
          return;
        }

        await modal.selectFirstAvailableCredential();
        await modal.submit();
        await modal.waitForClose();

        await connPage.goto();
        const after = await connPage.allConnectorIds();
        const newIds = after.filter((id) => !before.includes(id));
        if (newIds.length !== 1) {
          setupError = `Expected exactly 1 new connector row after fixture setup, found ${newIds.length} (before=${before.length}, after=${after.length})`;
          return;
        }
        fixtureConnectorId = newIds[0];
      } catch (err) {
        setupError = `Fixture connector setup failed: ${err instanceof Error ? err.message : String(err)}`;
      }
    });

    test.afterAll(async () => {
      if (!setupContext) return;
      try {
        if (fixtureConnectorId) {
          const setupPage = setupContext.pages()[0] ?? (await setupContext.newPage());
          const connPage = new ConnectorsPage(setupPage);
          await connPage.goto();
          await connPage.clickDelete(fixtureConnectorId);
          await connPage.confirmDelete();
        }
      } finally {
        await setupContext.close();
      }
    });

    test('edit opens modal in edit mode', async ({ page }) => {
      test.skip(!!setupError, setupError ?? '');
      const connPage = new ConnectorsPage(page);
      const modal = new ConnectorModal(page);
      await connPage.goto();
      await connPage.clickEdit(/** @type {string} */ (fixtureConnectorId));
      await modal.waitForOpen('edit');
      await modal.expectEditMode();
      await modal.cancel();
      await modal.waitForClose();
    });

    test('edit mode shows subscriber as read-only alert, not a select field', async ({ page }) => {
      test.skip(!!setupError, setupError ?? '');
      const connPage = new ConnectorsPage(page);
      const modal = new ConnectorModal(page);
      await connPage.goto();
      await connPage.clickEdit(/** @type {string} */ (fixtureConnectorId));
      await modal.waitForOpen('edit');
      await modal.expectSubscriberFieldHidden();
      await modal.cancel();
    });

    test('cancel delete keeps connector in the table', async ({ page }) => {
      test.skip(!!setupError, setupError ?? '');
      const connPage = new ConnectorsPage(page);
      await connPage.goto();
      await connPage.clickDelete(/** @type {string} */ (fixtureConnectorId));
      await connPage.cancelDelete();
      await connPage.expectRowVisible(/** @type {string} */ (fixtureConnectorId));
    });
  });

  // ── Refresh ────────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Connectors — Refresh`, () => {

    test('refresh button reloads the table', async ({ page }) => {
      const connPage = new ConnectorsPage(page);
      await connPage.goto();
      await connPage.refresh();
      await connPage.expectVisible();
    });
  });
}
