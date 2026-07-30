class AssetsPage {
  constructor(page) {
    this.page = page;

    this.pageTitle = page.getByRole('heading', { name: /assets/i });
    this.dataGrid = page.locator('.MuiDataGrid-root');
    this.addAssetButton = page.getByRole('button', { name: /add/i }).first();
    this.discoverButton = page.getByRole('button', { name: /discover/i });
    this.uploadButton = page.getByRole('button', { name: /upload/i });
    this.exportButton = page.getByRole('button', { name: /export/i });
    this.filterButton = page.getByRole('button', { name: /filter/i });
    this.activeFiltersChip = page.locator('[data-testid="chip-filter"]');
    this.loadingSpinner = page.locator('.MuiCircularProgress-root');
    this.bulkActionButton = page.getByRole('button', { name: /bulk/i });
    this.checkEventsButton = page.getByRole('button', { name: /check events/i });
    this.accordionItem = page.locator('.MuiAccordion-root');

    this.createModal = page.getByRole('dialog').filter({ hasText: /create asset/i });
    this.discoverModal = page.getByRole('dialog').filter({ hasText: /discover/i });
    this.detailModal = page.getByRole('dialog').filter({ hasText: /asset detail/i });
    this.editModal = page.getByRole('dialog').filter({ hasText: /edit asset/i });
    this.uploadModal = page.getByRole('dialog').filter({ hasText: /upload/i });
    this.removeModal = page.getByRole('dialog').filter({ hasText: /remove|delete/i });
  }

  async goto() {
    await this.page.goto('/assets');
  }

  async openCreateModal() {
    await this.addAssetButton.click();
  }

  async openDiscoverModal() {
    await this.discoverButton.click();
  }

  async openUploadModal() {
    await this.uploadButton.click();
  }

  async exportAssets() {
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

module.exports = { AssetsPage };