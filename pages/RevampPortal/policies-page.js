class PoliciesPage {
  constructor(page) {
    this.page = page;

    this.pageTitle = page.getByRole('heading', { name: /policies/i });
    this.filterButton = page.getByRole('button', { name: /filter/i });
    this.activeFiltersChip = page.locator('[data-testid="chip-filter"]');
    this.loadingSpinner = page.locator('.MuiCircularProgress-root');
    this.policyCards = page.locator('.MuiCard-root');
    this.paginationComponent = page.locator('.MuiPagination-root');
    this.companyAutocomplete = page.getByRole('combobox', { name: /company/i });
    this.searchInput = page.getByRole('textbox', { name: /search/i });

    this.detailModal = page.getByRole('dialog').filter({ hasText: /policy detail/i });
    this.historyModal = page.getByRole('dialog').filter({ hasText: /policy history/i });
  }

  async goto() {
    await this.page.goto('/policies');
  }

  async openFilters() {
    await this.filterButton.click();
  }

  async clickPolicyCard(index = 0) {
    await this.policyCards.nth(index).click();
  }

  async openPolicyDetail(index = 0) {
    await this.policyCards.nth(index).getByRole('button', { name: /details|read more/i }).click();
  }

  async openPolicyHistory(index = 0) {
    await this.policyCards.nth(index).getByRole('button', { name: /history/i }).click();
  }

  async searchPolicies(query) {
    await this.searchInput.fill(query);
  }

  async filterByCompany(companyName) {
    await this.companyAutocomplete.fill(companyName);
    await this.page.getByRole('option', { name: companyName }).click();
  }

  async goToNextPage() {
    await this.paginationComponent.getByRole('button', { name: /next/i }).click();
  }

  async waitForCardsToLoad() {
    await this.loadingSpinner.waitFor({ state: 'hidden' });
  }
}

module.exports = { PoliciesPage };