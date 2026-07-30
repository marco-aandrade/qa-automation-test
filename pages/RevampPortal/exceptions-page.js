class ExceptionsPage {
  constructor(page) {
    this.page = page;

    this.pageTitle = page.getByRole('heading', { name: /exceptions/i });
    this.dataGrid = page.locator('.MuiDataGrid-root');
    this.addExceptionButton = page.getByRole('button', { name: /add/i }).first();
    this.exportButton = page.getByRole('button', { name: /export/i });
    this.filterButton = page.getByRole('button', { name: /filter/i });
    this.activeFiltersChip = page.locator('[data-testid="chip-filter"]');
    this.loadingSpinner = page.locator('.MuiCircularProgress-root');
    this.accordionItem = page.locator('.MuiAccordion-root');

    this.createModal = page.getByRole('dialog').filter({ hasText: /create exception/i });
    this.editModal = page.getByRole('dialog').filter({ hasText: /edit exception/i });
    this.detailModal = page.getByRole('dialog').filter({ hasText: /exception detail/i });
    this.deleteModal = page.getByRole('dialog').filter({ hasText: /delete|remove/i });
  }

  async goto() {
    await this.page.goto('/exceptions');
  }

  async openCreateModal() {
    await this.addExceptionButton.click();
  }

  async exportExceptions() {
    await this.exportButton.click();
  }

  async openFilters() {
    await this.filterButton.click();
  }

  async clickRow(rowIndex = 0) {
    await this.page.locator('.MuiDataGrid-row').nth(rowIndex).click();
  }

  async waitForTableToLoad() {
    await this.loadingSpinner.waitFor({ state: 'hidden' });
  }
}

module.exports = { ExceptionsPage };