// @ts-check
import { expect } from '@playwright/test';
import { BillingPage } from '../../../../pages/PraxisPortal/BillingPage.js';
import { PayCardModal } from '../../../../pages/PraxisPortal/PayCardModal.js';
import { PRAXIS_ROLES, createAuthedTest } from '../../../../fixtures/praxis-fixtures.js';

const TEST_BILLING_COMPANY_ID    = process.env.PRAXIS_TEST_BILLING_COMPANY_ID;
const TEST_BILLING_INVOICE_NUMBER = process.env.PRAXIS_TEST_BILLING_INVOICE_NUMBER;

// Covers docs/features/ui/Praxis/onboarding_and_portal.feature's "Billing
// (Portal bridge)" section — the real /billing screen is materially
// simpler than both that doc and the legacy Partner Portal "Billing
// Summary" doc describe: no Subscriber/Billing Cycle filters, no Search
// button, no "Set Up Payment Method"/"View Billing History"/"Need Help?"
// buttons, no "Scope" summary box, no expandable Monitored Assets
// sub-list. The real layout is a Subscription card (Product/Qty/Price/
// Term/Renews/Status) + a Billed/Outstanding stat, plus an Invoices table
// with PDF/Issue/Sync/Pay row actions via QuickBooks.
//
// Gating nuance: the billing backend router requires require_vijilan_user
// — the SAME dependency class as Cribl and PSA Integrations (gated on
// having a mapped Vijilan identity, not a literal "vijilan" tier string),
// NOT the require_vijilan_global class used by DUC Templates/Asset Item/
// Report Manager. Whether a given Partner-tier test account actually has
// that mapping is environment-specific and unconfirmed, so — same as PSA
// Integrations — the full suite runs for Vijilan only; Partner gets a
// lighter, structural-only suite that doesn't assume real invoice/
// subscription data is reachable.
const vijilanRole = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
const partnerRole = PRAXIS_ROLES.find((r) => r.name === 'Partner');

if (vijilanRole) {
  const test = createAuthedTest(vijilanRole);

  test.describe('[Vijilan] Billing — Page Load', () => {

    test('nav link is visible and the page loads', async ({ page }) => {
      const billingPage = new BillingPage(page);
      await page.goto('/companies');
      await expect(page.getByRole('link', { name: 'Billing' }).or(page.getByText('Billing', { exact: true }))).toBeVisible();
      await billingPage.goto();
      await billingPage.expectVisible();
    });

    test('subscription card, invoices table, and header actions are visible', async ({ page }) => {
      const billingPage = new BillingPage(page);
      await billingPage.goto();
      await expect(billingPage.subscriptionCard).toBeVisible();
      await expect(billingPage.invoicesTable).toBeVisible();
      await expect(billingPage.refreshBtn).toBeVisible();
      await expect(billingPage.generateInvoiceBtn).toBeVisible();
    });

    test('Customer (company id) input is shown when no company is specified', async ({ page }) => {
      const billingPage = new BillingPage(page);
      await billingPage.goto();
      await expect(billingPage.customerIdInput).toBeVisible();
    });

    test('Generate invoice is disabled until a company is specified', async ({ page }) => {
      const billingPage = new BillingPage(page);
      await billingPage.goto();
      await expect(billingPage.generateInvoiceBtn).toBeDisabled();
    });

    test('a known company id loads its billing data', async ({ page }) => {
      test.skip(!TEST_BILLING_COMPANY_ID, 'Set PRAXIS_TEST_BILLING_COMPANY_ID to run this test');
      const billingPage = new BillingPage(page);
      await billingPage.gotoForCompany(TEST_BILLING_COMPANY_ID);
      await expect(billingPage.customerIdInput).not.toBeVisible();
      await expect(billingPage.subscriptionCard).toBeVisible();
    });
  });

  test.describe('[Vijilan] Billing — Refresh', () => {

    test('refresh button reloads the page', async ({ page }) => {
      test.skip(!TEST_BILLING_COMPANY_ID, 'Set PRAXIS_TEST_BILLING_COMPANY_ID to run this test');
      const billingPage = new BillingPage(page);
      await billingPage.gotoForCompany(TEST_BILLING_COMPANY_ID);
      await billingPage.refresh();
      await billingPage.expectVisible();
    });
  });

  // ── Row actions ──────────────────────────────────────────────────────────────
  //
  // Issue, Sync to QuickBooks, and Pay are all real, one-way (or
  // payment-processing) mutations against a live QuickBooks-linked
  // invoice — none of them are ever submitted for real. Only PDF (a
  // read-only download) is actually exercised; Pay is opened and
  // immediately cancelled, matching the cancel-only convention used for
  // every other mutating action in this suite.

  test.describe('[Vijilan] Billing — Row actions', () => {

    test('PDF triggers a download or opens the invoice in a new tab', async ({ page }) => {
      test.skip(!TEST_BILLING_COMPANY_ID || !TEST_BILLING_INVOICE_NUMBER, 'Set PRAXIS_TEST_BILLING_COMPANY_ID and PRAXIS_TEST_BILLING_INVOICE_NUMBER to run this test');
      const billingPage = new BillingPage(page);
      await billingPage.gotoForCompany(TEST_BILLING_COMPANY_ID);
      const hasPdfButton = await billingPage.pdfButton(TEST_BILLING_INVOICE_NUMBER).count() > 0;
      test.skip(!hasPdfButton, 'No PDF action on this invoice row');
      const outcome = await billingPage.clickPdf(TEST_BILLING_INVOICE_NUMBER);
      expect(['download', 'popup']).toContain(outcome.type);
    });

    test('Pay opens a modal for an issued invoice, cancel does not charge a card', async ({ page }) => {
      test.skip(!TEST_BILLING_COMPANY_ID || !TEST_BILLING_INVOICE_NUMBER, 'Set PRAXIS_TEST_BILLING_COMPANY_ID and PRAXIS_TEST_BILLING_INVOICE_NUMBER to run this test');
      const billingPage = new BillingPage(page);
      const payModal = new PayCardModal(page);
      await billingPage.gotoForCompany(TEST_BILLING_COMPANY_ID);
      const isIssued = (await billingPage.getStatus(TEST_BILLING_INVOICE_NUMBER)).trim().toLowerCase() === 'issued';
      test.skip(!isIssued, `Invoice is not in "issued" status in this environment`);
      await billingPage.clickPay(TEST_BILLING_INVOICE_NUMBER);
      await payModal.waitForOpen(TEST_BILLING_INVOICE_NUMBER);
      await expect(payModal.cardNumberInput).toBeVisible();
      await expect(payModal.okBtn).toContainText(/^Pay \$/);
      await payModal.cancel();
      await payModal.waitForClose();
    });
  });
}

if (partnerRole) {
  const test = createAuthedTest(partnerRole);

  test.describe('[Partner] Billing — Page Load', () => {

    test('nav link is visible and the page loads', async ({ page }) => {
      const billingPage = new BillingPage(page);
      await page.goto('/companies');
      await expect(page.getByRole('link', { name: 'Billing' }).or(page.getByText('Billing', { exact: true }))).toBeVisible();
      await billingPage.goto();
      await billingPage.expectVisible();
    });
  });
}

// ── SECURITY: internal margin data must never reach the wire ───────────────────
//
// docs/features/ui/Praxis/onboarding_and_portal.feature is explicit: "the
// response contains only list/subscription pricing fields, and no internal
// cost or margin figures are present." Vijilan is a channel-only reseller
// (see org policy) — internal margin must never be partner-facing, and
// arguably never Vijilan-tier-facing either from this endpoint, since it's
// typed as a partner-scoped billing view.
//
// CONFIRMED CURRENT BEHAVIOR (via reading the frontend's own response
// types, not guessed): both the summary and invoices responses from
// /api/v1/portal/billing/* are typed with an explicit `margin` field. It is
// never rendered in the DOM, but it IS present in the JSON payload — this
// test asserts the SECURE, EXPECTED behavior (no margin key anywhere in
// the response), which is expected to FAIL right now. That failure IS the
// finding: do not weaken this assertion to make it pass — fix the backend
// response to omit `margin` for this portal-bridge endpoint instead.
for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  test.describe(`[${role.name}] Billing — Security`, () => {

    test('billing API responses never expose an internal margin figure', async ({ page }) => {
      /** @type {unknown[]} */
      const bodies = [];
      page.on('response', async (resp) => {
        if (resp.url().includes('/portal/billing') && resp.ok()) {
          try {
            bodies.push(await resp.json());
          } catch {
            // Non-JSON response (e.g. a PDF byte stream) — not relevant here.
          }
        }
      });

      const billingPage = new BillingPage(page);
      if (TEST_BILLING_COMPANY_ID) {
        await billingPage.gotoForCompany(TEST_BILLING_COMPANY_ID);
      } else {
        await billingPage.goto();
      }

      test.skip(bodies.length === 0, 'No /portal/billing API responses captured for this role/environment (possibly 403 or no company scoped)');

      for (const body of bodies) {
        expect(BillingPage.containsMarginKey(body)).toBe(false);
      }
    });
  });
}
