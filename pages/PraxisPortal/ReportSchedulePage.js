// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the "Schedules" page (/reports/catalog/schedule).
 *
 * Despite its nav label and the Gherkin doc describing a cron+recipients
 * scheduler with enable/disable, this is actually a RUN-QUEUE VIEWER — it
 * lists already-queued/running report jobs (stage, next window,
 * subscriber) from GET /api/v1/portal/reports/schedules. There is NO cron
 * picker, NO recipients input, and NO enable/disable toggle anywhere on
 * this page. New runs are queued from the Report Catalog page's "Run Now"
 * action (see RunNowModal.js), not from here — the only action available
 * on this page itself is Cancel.
 *
 * The backend does have a real cron-based ReportSchedule model
 * (cron_expression + recipients + is_active), but no frontend page calls
 * its endpoints at all — that scheduler is backend-only/dead UI.
 */
class ReportSchedulePage {
  static URL = '/reports/catalog/schedule';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    // NOTE: confirmed via a live DOM crawl that this page has NO Stage/
    // Status filter control (unlike ReportResultsPage) — do not add one
    // back here without re-confirming against the real UI.
    this.table   = page.locator('.ant-table-wrapper');
    this.spinner = page.locator('.ant-spin-spinning');
  }

  async goto() {
    await this.page.goto(ReportSchedulePage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  async getRowCount() {
    return this.page.locator('.ant-table-tbody .ant-table-row').count();
  }

  /**
   * Returns the row whose text contains rowText (e.g. subscriber name).
   * @param {string} rowText
   * @returns {import('@playwright/test').Locator}
   */
  row(rowText) {
    return this.page
      .locator('.ant-table-tbody .ant-table-row')
      .filter({ hasText: rowText });
  }

  /** @param {string} rowText */
  cancelButton(rowText) {
    return this.row(rowText).getByRole('button', { name: /Cancel/i });
  }

  /** @param {string} rowText */
  async clickCancel(rowText) {
    await this.cancelButton(rowText).click();
  }

  /** Confirmed exact JSX: <Popconfirm title={`Cancel schedule #${id}?`} description="Only NEW / PENDING runs will be cancelled. Running rows finish naturally.">. */
  get cancelPopconfirm() {
    return this.page.locator('.ant-popconfirm, .ant-popover').filter({ hasText: /Cancel schedule #\d+\?/ });
  }

  async confirmCancel() {
    await this.cancelPopconfirm.locator('.ant-btn-primary').click();
    await this.waitForLoad();
  }

  async dismissCancel() {
    await this.cancelPopconfirm.locator('.ant-btn:not(.ant-btn-primary)').click();
  }

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }
}

module.exports = { ReportSchedulePage };
