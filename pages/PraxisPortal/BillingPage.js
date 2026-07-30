// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Billing page (/billing) — "Your Praxis
 * subscription, invoices and payments (via QuickBooks)".
 *
 * Much simpler than the legacy Partner Portal's "Billing Summary" doc
 * describes: no Subscriber/Billing Cycle filter selects, no Search button,
 * no "Set Up Payment Method"/"View Billing History"/"Need Help?" buttons,
 * no "Scope" summary box (Security Appliances/Network Appliances/Servers/
 * Agents/Users/Workstations counts), and no expandable Monitored Assets
 * sub-list with per-vendor pricing — none of that exists in this rewrite.
 *
 * Real layout: a left-column Subscription card (a single "Monthly
 * recurring" Statistic + a non-expandable Descriptions block per active
 * subscription: Product/Qty/Price/Term/Renews/Status) plus a small
 * Billed/Outstanding Statistic card, and a right-column Invoices table
 * (columns: Invoice, Period, Status, Total, Due, QBO, Actions).
 *
 * When no `?company_id=` query param is in the URL, a manual "Customer
 * (company id):" InputNumber (placeholder "e.g. 16490") is shown instead of
 * data for a specific company — this app has no company/subscriber
 * picker Select, just a raw numeric ID field.
 *
 * SECURITY NOTE (see expectNoMarginInResponse()): the fetched JSON payload
 * from /api/v1/portal/billing/* is typed with an explicit `margin` field on
 * both the summary and invoices responses. It is never rendered in the
 * DOM, but it IS present on the wire — which conflicts with the Praxis
 * Gherkin doc's explicit requirement ("no internal cost or margin figures
 * are present") if that requirement is meant to cover the response payload
 * and not just what's drawn on screen. Confirmed via reading the frontend's
 * own TypeScript response types, not guessed.
 */
class BillingPage {
  static URL = '/billing';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    // NOTE: the "Customer (company id):" text is rendered as a plain text
    // node next to the Ant Design InputNumber, with no <label for>/
    // aria-labelledby association (confirmed via accessibility snapshot on
    // failure) — getByLabel() and a .ant-form-item-wrapper fallback both
    // fail to resolve. This is a real accessibility defect (flagged
    // separately), but the input itself has a stable identifying feature:
    // its placeholder "e.g. 16490", which becomes its accessible name
    // (role "spinbutton") since there's no label to override it. Target
    // that directly instead of relying on the broken label association or
    // on brittle DOM structure.
    this.customerIdInput = page.getByRole('spinbutton', { name: 'e.g. 16490' }).or(
      page.getByLabel('Customer (company id):'),
    );

    this.refreshBtn        = page.getByRole('button', { name: /Refresh/ });
    this.generateInvoiceBtn = page.getByRole('button', { name: /Generate invoice/i });

    this.quickbooksAlert   = page.locator('.ant-alert').filter({ hasText: 'QuickBooks is not connected' });
    this.connectQuickbooksBtn = page.getByRole('button', { name: /Connect QuickBooks/i });

    this.subscriptionCard = page.locator('.ant-card').filter({ hasText: 'Subscription' }).first();

    this.invoicesTable = page.locator('.ant-table-wrapper');
    this.spinner = page.locator('.ant-spin-spinning');

    this.pageTitle = page.getByText('Billing', { exact: true }).last();
  }

  // ── Navigation ──────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(BillingPage.URL);
    await this.waitForLoad();
  }

  /** @param {string | number} companyId */
  async gotoForCompany(companyId) {
    await this.page.goto(`${BillingPage.URL}?company_id=${companyId}`);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.pageTitle).toBeVisible();
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  /** @param {string | number} companyId */
  async enterCustomerId(companyId) {
    await this.customerIdInput.fill(String(companyId));
    await this.customerIdInput.press('Enter');
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  // ── Table helpers ───────────────────────────────────────────────────────

  async getInvoiceCount() {
    return this.page.locator('.ant-table-tbody .ant-table-row').count();
  }

  /**
   * Returns the invoice row whose text contains invoiceNumber.
   * @param {string} invoiceNumber
   * @returns {import('@playwright/test').Locator}
   */
  row(invoiceNumber) {
    return this.page
      .locator('.ant-table-tbody .ant-table-row')
      .filter({ hasText: invoiceNumber });
  }

  /** @param {string} invoiceNumber */
  async getStatus(invoiceNumber) {
    return (await this.row(invoiceNumber).locator('[class*="StatusChip"], .ant-tag').first().textContent()) ?? '';
  }

  // ── Row actions ─────────────────────────────────────────────────────────

  /** @param {string} invoiceNumber */
  pdfButton(invoiceNumber) {
    return this.row(invoiceNumber)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="download"]') });
  }

  /** Draft-only. @param {string} invoiceNumber */
  issueButton(invoiceNumber) {
    return this.row(invoiceNumber)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="file-done"]') });
  }

  /** Non-draft, not yet synced. @param {string} invoiceNumber */
  syncButton(invoiceNumber) {
    return this.row(invoiceNumber)
      .locator('button')
      .filter({ has: this.page.locator('[aria-label="sync"]') });
  }

  /** Issued-only. @param {string} invoiceNumber */
  payButton(invoiceNumber) {
    return this.row(invoiceNumber).getByRole('button', { name: 'Pay' });
  }

  /**
   * The PDF action either triggers a real download or opens a new tab with
   * the base64 blob (ambiguous from the source alone) — race both events.
   * @param {string} invoiceNumber
   */
  async clickPdf(invoiceNumber) {
    const [outcome] = await Promise.all([
      Promise.race([
        this.page.waitForEvent('download', { timeout: 10_000 }).then((d) => ({ type: 'download', d })),
        this.page.waitForEvent('popup', { timeout: 10_000 }).then((p) => ({ type: 'popup', p })),
      ]),
      this.pdfButton(invoiceNumber).click(),
    ]);
    return outcome;
  }

  /** @param {string} invoiceNumber */
  async clickPay(invoiceNumber) {
    await this.payButton(invoiceNumber).click();
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  // ── Header actions ──────────────────────────────────────────────────────

  async refresh() {
    await this.refreshBtn.click();
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectVisible() {
    await expect(this.invoicesTable).toBeVisible();
  }

  /**
   * Recursively checks the given parsed JSON body for a "margin" key at any
   * depth — the confirmed real response shape nests it under
   * summary.invoices.margin (and identically in the invoices endpoint's own
   * summary block).
   * @param {unknown} value
   * @returns {boolean}
   */
  static containsMarginKey(value) {
    if (value === null || typeof value !== 'object') return false;
    if (Array.isArray(value)) return value.some((v) => BillingPage.containsMarginKey(v));
    for (const [key, val] of Object.entries(value)) {
      if (key === 'margin') return true;
      if (BillingPage.containsMarginKey(val)) return true;
    }
    return false;
  }
}

module.exports = { BillingPage };
