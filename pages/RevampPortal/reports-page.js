class ReportsPage {
  constructor(page) {
    this.page = page;

    this.pageTitle = page.getByRole('heading', { name: /reports/i });
    this.dataGrid = page.locator('.MuiDataGrid-root');
    this.createReportButton = page.getByRole('button', { name: /add|create/i }).first();
    this.filterButton = page.getByRole('button', { name: /filter/i });
    this.activeFiltersChip = page.locator('[data-testid="chip-filter"]');
    this.loadingSpinner = page.locator('.MuiCircularProgress-root');
    this.catalogLink = page.getByRole('link', { name: /catalog/i });
    this.accordionItem = page.locator('.MuiAccordion-root');

    this.detailModal = page.getByRole('dialog').filter({ hasText: /report detail/i });
    this.removeModal = page.getByRole('dialog').filter({ hasText: /remove|delete/i });
    this.previewModal = page.getByRole('dialog').filter({ hasText: /preview/i });
  }

  async goto() {
    await this.page.goto('/reports');
  }

  async gotoCatalog() {
    await this.page.goto('/reports/catalog');
  }

  async openCreateReport() {
    await this.createReportButton.click();
  }

  async openFilters() {
    await this.filterButton.click();
  }

  async clickRow(rowIndex = 0) {
    await this.page.locator('.MuiDataGrid-row').nth(rowIndex).click();
  }

  async downloadReport(rowIndex = 0) {
    const row = this.page.locator('.MuiDataGrid-row').nth(rowIndex);
    await row.getByRole('button', { name: /download/i }).click();
  }

  async removeReport(rowIndex = 0) {
    const row = this.page.locator('.MuiDataGrid-row').nth(rowIndex);
    await row.getByRole('button', { name: /remove|delete/i }).click();
  }

  async waitForTableToLoad() {
    await this.loadingSpinner.waitFor({ state: 'hidden' });
  }
}

module.exports = { ReportsPage };