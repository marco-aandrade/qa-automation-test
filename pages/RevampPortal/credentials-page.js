class CredentialsPage {
  constructor(page) {
    this.page = page;

    this.pageTitle = page.getByRole('heading', { name: /credentials/i });
    this.dataGrid = page.locator('.MuiDataGrid-root');
    this.addCredentialButton = page.getByRole('button', { name: /add/i }).first();
    this.exportButton = page.getByRole('button', { name: /export/i });
    this.filterButton = page.getByRole('button', { name: /filter/i });
    this.activeFiltersChip = page.locator('[data-testid="chip-filter"]');
    this.loadingSpinner = page.locator('.MuiCircularProgress-root');
    this.accordionItem = page.locator('.MuiAccordion-root');

    this.createModal = page.getByRole('dialog').filter({ hasText: /create credential/i });
    this.editModal = page.getByRole('dialog').filter({ hasText: /edit credential/i });
    this.detailModal = page.getByRole('dialog').filter({ hasText: /credential detail/i });
    this.deleteModal = page.getByRole('dialog').filter({ hasText: /delete|remove/i });
  }

  async goto() {
    await this.page.goto('/credentials');
  }

  async openCreateModal() {
    await this.addCredentialButton.click();
  }

  async exportCredentials() {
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

  async deleteCredential(rowIndex = 0) {
    const row = this.page.locator('.MuiDataGrid-row').nth(rowIndex);
    await row.getByRole('button', { name: /delete/i }).click();
  }
}

module.exports = { CredentialsPage };