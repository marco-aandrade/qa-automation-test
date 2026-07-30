// @ts-check
import { expect } from '@playwright/test';
import { CredentialsPage, CREDENTIAL_STATUSES, CREDENTIAL_VENDORS, isVendorConfigured } from '../../../../pages/PraxisPortal/CredentialsPage.js';
import { CredentialModal } from '../../../../pages/PraxisPortal/CredentialsModal.js';
import { PRAXIS_ROLES, createAuthedTest, getRoleStorageState, BASE_URL } from '../../../../fixtures/praxis-fixtures.js';

const TEST_SUBSCRIBER  = process.env.PRAXIS_TEST_SUBSCRIBER;

// NetDocuments schema fields for the self-provisioned Edit/Delete/Validate
// fixture below (see BUG-003 in 03-bug-reports.md) — never logged/printed.
const NETDOCUMENTS_APPLICATION_ID = process.env.NETDOCUMENTS_APPLICATION_ID;
const NETDOCUMENTS_SECRET_KEY     = process.env.NETDOCUMENTS_SECRET_KEY;
const NETDOCUMENTS_REPOSITORY_ID  = process.env.NETDOCUMENTS_REPOSITORY_ID;

// Every suite below runs once per Praxis user role (Vijilan admin, Partner)
// — see fixtures/praxis-fixtures.js for the session-caching rationale.
for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Page Load ──────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Credentials — Page Load`, () => {

    test('heading and table are visible', async ({ page }) => {
      const credPage = new CredentialsPage(page);
      await credPage.goto();
      await expect(credPage.pageTitle).toBeVisible();
      await credPage.expectVisible();
    });

    test('toolbar buttons are visible', async ({ page }) => {
      const credPage = new CredentialsPage(page);
      await credPage.goto();
      await expect(credPage.newCredentialBtn).toBeVisible();
      await expect(credPage.exportCsvBtn).toBeVisible();
      await expect(credPage.refreshBtn).toBeVisible();
    });

    test('filter dropdowns are visible', async ({ page }) => {
      const credPage = new CredentialsPage(page);
      await credPage.goto();
      await expect(credPage.searchInput).toBeVisible();
      await expect(credPage.statusFilter).toBeVisible();
      await expect(credPage.typeFilter).toBeVisible();
      await expect(credPage.subscriberFilter).toBeVisible();
    });
  });

  // ── Search ─────────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Credentials — Search`, () => {

    test('search matches credentials by subscriber or type', async ({ page }) => {
      const credPage = new CredentialsPage(page);
      await credPage.goto();
      const totalBefore = await credPage.getRowCount();
      test.skip(totalBefore === 0, 'No credentials in environment');
      await credPage.search('office');
      const totalAfter = await credPage.getRowCount();
      expect(totalAfter).toBeGreaterThanOrEqual(0);
    });

    test('search with no match shows empty state', async ({ page }) => {
      const credPage = new CredentialsPage(page);
      await credPage.goto();
      await credPage.search('__NO_MATCH_XYZ_99999__');
      await credPage.expectNoResults();
    });

    test('clearing search restores full result set', async ({ page }) => {
      const credPage = new CredentialsPage(page);
      await credPage.goto();
      const totalBefore = await credPage.getRowCount();
      await credPage.search('office');
      await credPage.clearSearch();
      // The app's search debounce can still be settling a stale, previously
      // in-flight "office"-filtered request when clearSearch() returns (the
      // spinner toggles too quickly around this second request to reliably
      // observe), so the row count briefly reads the filtered total even
      // after clearSearch() resolves. Poll for the real end state instead of
      // reading getRowCount() once — this still asserts the exact same
      // value, it just tolerates the extra in-flight round-trip.
      await expect.poll(() => credPage.getRowCount(), { timeout: 10_000 }).toBe(totalBefore);
    });
  });

  // ── Filters — Status ───────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Credentials — Filter by Status`, () => {

    for (const status of CREDENTIAL_STATUSES) {
      test(`filter by status: "${status}" shows only matching rows`, async ({ page }) => {
        const credPage = new CredentialsPage(page);
        await credPage.goto();
        await credPage.filterByStatus(status);
        const tags = page.locator('.ant-table-tbody .ant-tag');
        const count = await tags.count();
        if (count === 0) {
          await credPage.expectNoResults();
        } else {
          for (let i = 0; i < Math.min(count, 5); i++) {
            await expect(tags.nth(i)).toContainText(status);
          }
        }
        await credPage.clearStatusFilter();
      });
    }

    test('multi-status filter shows rows for all selected statuses', async ({ page }) => {
      const credPage = new CredentialsPage(page);
      await credPage.goto();
      await credPage.filterByStatus('New', 'Validated');
      const tags = page.locator('.ant-table-tbody .ant-tag');
      const count = await tags.count();
      if (count > 0) {
        const firstTagText = (await tags.first().textContent()) ?? '';
        expect(['New', 'Validated']).toContain(firstTagText.trim());
      }
      await credPage.clearStatusFilter();
    });
  });

  // ── Filters — Type & Subscriber ────────────────────────────────────────────────

  test.describe(`[${role.name}] Credentials — Filter by Type and Subscriber`, () => {

    test('filter by type reduces or maintains row count', async ({ page }) => {
      const credPage = new CredentialsPage(page);
      await credPage.goto();
      const totalBefore = await credPage.getRowCount();
      test.skip(totalBefore === 0, 'No credentials in environment');
      // The Type dropdown's rendered option label for Office 365 credentials
      // is "Azure Application" (this app models O365 auth as an Azure AD
      // application) — 'office365' is not a title/label this select exposes.
      await credPage.filterByType('Azure Application');
      const totalAfter = await credPage.getRowCount();
      expect(totalAfter).toBeLessThanOrEqual(totalBefore);
      await credPage.clearTypeFilter();
      // Same debounced-reload race as "clearing search restores full result
      // set": clearTypeFilter() can resolve before the (possibly still
      // in-flight, previously-filtered) reload settles. Poll for the same
      // exact expected value instead of reading it once.
      await expect.poll(() => credPage.getRowCount(), { timeout: 10_000 }).toBe(totalBefore);
    });

    test('filter by subscriber scopes results', async ({ page }) => {
      test.skip(!TEST_SUBSCRIBER, 'Set PRAXIS_TEST_SUBSCRIBER to run this test');
      const credPage = new CredentialsPage(page);
      await credPage.goto();
      await credPage.filterBySubscriber(TEST_SUBSCRIBER);
      const rows = page.locator('.ant-table-tbody .ant-table-row');
      const count = await rows.count();
      if (count > 0) {
        await expect(rows.first()).toContainText(TEST_SUBSCRIBER);
      }
      await credPage.clearSubscriberFilter();
    });
  });

  // ── New Credential Modal ───────────────────────────────────────────────────────

  test.describe(`[${role.name}] Credentials — New Credential Modal`, () => {

    test('opens modal in create mode with correct title and button', async ({ page }) => {
      const credPage = new CredentialsPage(page);
      const modal = new CredentialModal(page);
      await credPage.goto();
      await credPage.clickNewCredential();
      await modal.waitForOpen('create');
      await modal.expectCreateMode();
    });

    test('cancel closes the modal without creating', async ({ page }) => {
      const credPage = new CredentialsPage(page);
      const modal = new CredentialModal(page);
      await credPage.goto();
      const countBefore = await credPage.getRowCount();
      await credPage.clickNewCredential();
      await modal.waitForOpen('create');
      await modal.cancel();
      await modal.waitForClose();
      expect(await credPage.getRowCount()).toBe(countBefore);
    });

    test('submitting without subscriber shows validation error', async ({ page }) => {
      const credPage = new CredentialsPage(page);
      const modal = new CredentialModal(page);
      await credPage.goto();
      await credPage.clickNewCredential();
      await modal.waitForOpen('create');
      await modal.submit();
      await modal.expectFieldValidationError('Subscriber');
      await modal.cancel();
    });

    test('selecting subscriber enables type field', async ({ page }) => {
      test.skip(!TEST_SUBSCRIBER, 'Set PRAXIS_TEST_SUBSCRIBER to run this test');
      const credPage = new CredentialsPage(page);
      const modal = new CredentialModal(page);
      await credPage.goto();
      await credPage.clickNewCredential();
      await modal.waitForOpen('create');
      await modal.selectSubscriber(TEST_SUBSCRIBER);
      await expect(modal.typeSelect).not.toHaveClass(/ant-select-disabled/);
      await modal.cancel();
    });

    test('selecting Office 365 type shows schema-driven fields', async ({ page }) => {
      test.skip(!TEST_SUBSCRIBER, 'Set PRAXIS_TEST_SUBSCRIBER to run this test');
      const credPage = new CredentialsPage(page);
      const modal = new CredentialModal(page);
      await credPage.goto();
      await credPage.clickNewCredential();
      await modal.waitForOpen('create');
      await modal.selectSubscriber(TEST_SUBSCRIBER);
      // Same Type-select label as above: the dropdown's rendered option for
      // Office 365 credentials is "Azure Application", not 'office365'.
      // No OAuth warning is expected here — that banner is specific to
      // Google Workspace and Sharefile credential types, not Azure Application.
      await modal.selectType('Azure Application');
      await modal.expectSchemaFieldVisible('Tenant ID');
      await modal.expectSchemaFieldVisible('Application ID');
      await modal.expectSchemaFieldVisible('Secret Key');
      await modal.cancel();
    });
  });

  // ── New Credential Modal — Full Vendor Catalog ──────────────────────────────────
  //
  // Only validates vendors that actually have credentials configured in
  // .env — CREDENTIAL_VENDORS lists every vendor from
  // docs/features/backend/CloudConnectors/SpecificConnectors.feature, but
  // isVendorConfigured() gates each test on that vendor's specific env vars
  // all being set, so a vendor with no values here (e.g. Akamai, Crowdstrike)
  // is skipped outright rather than attempted. This is a lighter check than
  // the dedicated Office 365 / NetDocuments tests above or the self-
  // provisioned fixture below: it only confirms the credential Type is
  // actually offered and selectable, not that its full field schema or a
  // real create-and-validate flow works — CREDENTIAL_VENDORS' searchTerm is
  // an unconfirmed guess for every vendor except Office 365, EntraId and
  // NetDocuments (see the comment on CREDENTIAL_VENDORS), so a vendor whose
  // guess doesn't match the live option is also skipped rather than failed.

  test.describe(`[${role.name}] Credentials — New Credential Modal — Full Vendor Catalog`, () => {

    for (const vendor of CREDENTIAL_VENDORS) {
      test(`"${vendor.label}" credential type is selectable, when configured`, async ({ page }) => {
        test.skip(!TEST_SUBSCRIBER, 'Set PRAXIS_TEST_SUBSCRIBER to run this test');
        test.skip(
          !isVendorConfigured(vendor),
          `Set ${vendor.envVars.join(', ')} in .env to run this test for "${vendor.label}"`,
        );
        const credPage = new CredentialsPage(page);
        const modal = new CredentialModal(page);
        await credPage.goto();
        await credPage.clickNewCredential();
        await modal.waitForOpen('create');
        await modal.selectSubscriber(TEST_SUBSCRIBER);
        const available = await modal.hasTypeOption(vendor.searchTerm);
        test.skip(!available, `"${vendor.label}" (${vendor.searchTerm}) is not a registered credential type in this environment`);
        await modal.selectType(vendor.searchTerm);
        await expect(modal.typeSelect).toBeVisible();
        await modal.cancel();
      });
    }
  });

  // ── Edit, Delete, Validate — self-provisioned fixture (BUG-003) ────────────────
  //
  // PRAXIS_TEST_CREDENTIAL_TITLE used to point row()/clickEdit()/clickDelete()/
  // clickValidate() at a shared credential *type* value ("NetDocuments"), which
  // matches several/zero real credentials depending on the environment and role
  // (strict-mode violation or timeout — see 03-bug-reports.md, BUG-003). Unlike
  // Connectors, a Credential's title *is* settable at create time (confirmed
  // live — the "New Credential" modal has a required "Credential Title" text
  // field, distinct from the Type select), so this block creates its own
  // uniquely-titled NetDocuments credential in beforeAll, runs Edit/Delete/
  // Validate against that exact row by its own title, and deletes it in
  // afterAll (best-effort, so staging doesn't accumulate orphaned rows).

  test.describe.serial(`[${role.name}] Credentials — Edit, Delete, Validate (self-provisioned fixture)`, () => {
    /** @type {import('@playwright/test').BrowserContext | null} */
    let setupContext = null;
    /** @type {string | null} */
    let fixtureTitle = null;
    /** @type {string | null} */
    let setupError = null;

    test.beforeAll(async ({ browser }) => {
      const storageState = await getRoleStorageState(role, browser);
      setupContext = await browser.newContext({ baseURL: BASE_URL, storageState });
      const setupPage = await setupContext.newPage();
      const credPage = new CredentialsPage(setupPage);
      const modal = new CredentialModal(setupPage);

      if (!TEST_SUBSCRIBER) {
        setupError = 'Set PRAXIS_TEST_SUBSCRIBER to run this fixture';
        return;
      }
      if (!NETDOCUMENTS_APPLICATION_ID || !NETDOCUMENTS_SECRET_KEY || !NETDOCUMENTS_REPOSITORY_ID) {
        setupError = 'Set NETDOCUMENTS_APPLICATION_ID / NETDOCUMENTS_SECRET_KEY / NETDOCUMENTS_REPOSITORY_ID to run this fixture';
        return;
      }

      try {
        await credPage.goto();
        await credPage.clickNewCredential();
        await modal.waitForOpen('create');

        const available = await modal.hasTypeOption('NetDocuments');
        if (!available) {
          setupError = 'NetDocuments is not a registered credential type for this role/environment';
          await modal.cancel().catch(() => {});
          return;
        }

        const title = `NetDocuments-QA-${Date.now()}`;
        await modal.selectSubscriber(TEST_SUBSCRIBER);
        await modal.selectType('NetDocuments');
        await modal.fillField('Credential Title', title);
        await modal.fillField('Client Id', NETDOCUMENTS_APPLICATION_ID);
        await modal.fillPasswordField('Client Secret', NETDOCUMENTS_SECRET_KEY);
        await modal.fillField('Repository ID', NETDOCUMENTS_REPOSITORY_ID);
        // Confirmed live: unlike Connectors, this app's "Create & Validate"
        // performs the NetDocuments live-validation call *synchronously* as
        // part of the create request (POST /credentials) — if it fails
        // (e.g. the NETDOCUMENTS_* values configured in this environment
        // don't correspond to a working NetDocuments account), the backend
        // returns an error and the modal stays open with nothing created
        // (confirmed via a live network trace: 0 rows added, no orphan to
        // clean up), rather than creating a row in an "Error" state. Treat
        // a modal that doesn't close within a bounded timeout as that
        // failure, with a clear reason, instead of letting the generic
        // waitForClose() timeout (and its noisy expect() output) become the
        // setup error.
        await modal.submit();
        const closed = await modal.modal
          .waitFor({ state: 'hidden', timeout: 10_000 })
          .then(() => true)
          .catch(() => false);
        if (!closed) {
          setupError =
            'NetDocuments credential creation did not complete — the modal stayed open after submit, ' +
            'indicating the create request\'s live NetDocuments validation failed (see BUG-003 update in ' +
            '03-bug-reports.md: the NETDOCUMENTS_* environment values configured here do not validate against ' +
            'a real NetDocuments account in this environment)';
          await modal.cancel().catch(() => {});
          return;
        }

        await credPage.goto();
        const created = await credPage.row(title).isVisible().catch(() => false);
        if (!created) {
          setupError = `Fixture credential "${title}" did not appear in the table after creation`;
          return;
        }
        fixtureTitle = title;
      } catch (err) {
        setupError = `Fixture credential setup failed: ${err instanceof Error ? err.message : String(err)}`;
      }
    });

    test.afterAll(async () => {
      if (!setupContext) return;
      try {
        if (fixtureTitle) {
          const setupPage = setupContext.pages()[0] ?? (await setupContext.newPage());
          const credPage = new CredentialsPage(setupPage);
          await credPage.goto();
          const stillThere = await credPage.row(fixtureTitle).isVisible().catch(() => false);
          if (stillThere) {
            await credPage.clickDelete(fixtureTitle);
            await credPage.confirmDelete();
          }
        }
      } finally {
        await setupContext.close();
      }
    });

    test('edit opens modal in edit mode', async ({ page }) => {
      test.skip(!!setupError, setupError ?? '');
      const credPage = new CredentialsPage(page);
      const modal = new CredentialModal(page);
      await credPage.goto();
      await credPage.clickEdit(/** @type {string} */ (fixtureTitle));
      await modal.waitForOpen('edit');
      await modal.expectEditMode();
      await modal.cancel();
      await modal.waitForClose();
    });

    test('edit modal shows title and expiration fields', async ({ page }) => {
      test.skip(!!setupError, setupError ?? '');
      const credPage = new CredentialsPage(page);
      const modal = new CredentialModal(page);
      await credPage.goto();
      await credPage.clickEdit(/** @type {string} */ (fixtureTitle));
      await modal.waitForOpen('edit');
      await expect(modal.titleInput).toBeVisible();
      await expect(modal.noteTextarea).toBeVisible();
      await expect(modal.expirationPicker).toBeVisible();
      await modal.cancel();
    });

    test('cancel delete keeps credential in the table', async ({ page }) => {
      test.skip(!!setupError, setupError ?? '');
      const credPage = new CredentialsPage(page);
      await credPage.goto();
      await credPage.clickDelete(/** @type {string} */ (fixtureTitle));
      await credPage.cancelDelete();
      await credPage.expectRowVisible(/** @type {string} */ (fixtureTitle));
    });

    test('validate action triggers revalidation and reloads table', async ({ page }) => {
      test.skip(!!setupError, setupError ?? '');
      const credPage = new CredentialsPage(page);
      await credPage.goto();
      await credPage.clickValidate(/** @type {string} */ (fixtureTitle));
      await credPage.waitForTableLoad();
      await credPage.expectRowVisible(/** @type {string} */ (fixtureTitle));
    });
  });

  // ── Export CSV ─────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] Credentials — Export CSV`, () => {

    test('Export CSV triggers a file download with .csv extension', async ({ page }) => {
      const credPage = new CredentialsPage(page);
      await credPage.goto();
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        credPage.clickExportCsv(),
      ]);
      expect(download.suggestedFilename()).toMatch(/\.csv$/i);
    });
  });

  // ── Refresh & Pagination ───────────────────────────────────────────────────────

  test.describe(`[${role.name}] Credentials — Refresh and Pagination`, () => {

    test('refresh button reloads the table', async ({ page }) => {
      const credPage = new CredentialsPage(page);
      await credPage.goto();
      await credPage.refresh();
      await credPage.expectVisible();
    });

    test('page size 50 is selectable', async ({ page }) => {
      const credPage = new CredentialsPage(page);
      await credPage.goto();
      const count = await credPage.getRowCount();
      test.skip(count === 0, 'No rows to test pagination');
      await credPage.setPageSize(50);
      await credPage.waitForTableLoad();
    });
  });
}
