// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Results page (/reports/catalog/result).
 *
 * The Gherkin doc describes a single-report rendered-HTML view at
 * "/reports/catalog/result?report_id=15" — that doesn't exist. This is a
 * LIST of generated report outputs (table: Report, Stage via StatusChip,
 * Subscriber, Window, Generated), filterable by a multi-select Stage
 * filter, with a per-row ZIP download button when `has_file` is true (or a
 * "Failed" tooltip when the run errored). There is no `?report_id=` query
 * param support and no rendered-HTML/iframe preview of tile output
 * anywhere on this page.
 */
class ReportResultsPage {
  static URL = '/reports/catalog/result';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    // NOTE: the real placeholder text is "Filter by stage" (lowercase "s")
    // — confirmed via a live DOM crawl. The previous case-sensitive /Stage/
    // regex could never match it.
    this.stageFilter = page.locator('.ant-select').filter({
      has: page.locator('.ant-select-selection-placeholder', { hasText: /stage/i }),
    });

    this.table   = page.locator('.ant-table-wrapper');
    this.spinner = page.locator('.ant-spin-spinning');
  }

  async goto() {
    await this.page.goto(ReportResultsPage.URL);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.spinner).not.toBeVisible({ timeout: 15_000 });
  }

  async getRowCount() {
    return this.page.locator('.ant-table-tbody .ant-table-row').count();
  }

  /**
   * Returns the row whose text contains rowText (e.g. report/subscriber name).
   * @param {string} rowText
   * @returns {import('@playwright/test').Locator}
   */
  row(rowText) {
    return this.page
      .locator('.ant-table-tbody .ant-table-row')
      .filter({ hasText: rowText });
  }

  /** @param {string} rowText */
  async getStage(rowText) {
    return (await this.row(rowText).locator('.ant-tag, [class*="StatusChip"]').first().textContent()) ?? '';
  }

  /** @param {string} rowText */
  downloadZipButton(rowText) {
    return this.row(rowText).getByRole('button', { name: /download|zip/i });
  }

  /** @param {string} rowText */
  async clickDownloadZip(rowText) {
    await this.downloadZipButton(rowText).click();
  }

  /** @param {import('@playwright/test').Locator} filter @param {...string} labels */
  async filterByStage(...labels) {
    await this.stageFilter.click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    for (const label of labels) {
      await dropdown.getByTitle(label).click();
    }
    await this.page.keyboard.press('Escape');
    await this.waitForLoad();
  }

  async clearStageFilter() {
    const tagRemove = this.stageFilter.locator('.ant-select-selection-item-remove');
    let count = await tagRemove.count();
    if (count > 0) {
      while (count > 0) {
        await tagRemove.first().click();
        count = await tagRemove.count();
      }
    } else {
      await this.stageFilter.hover();
      await this.stageFilter.locator('.ant-select-clear').click();
    }
    await this.waitForLoad();
  }

  async expectVisible() {
    await expect(this.table).toBeVisible();
  }
}

module.exports = { ReportResultsPage };
