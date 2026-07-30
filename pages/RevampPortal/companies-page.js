class CompaniesPage {
  constructor(page) {
    this.page = page;

    this.pageTitle = page.getByRole('heading', { name: /companies/i });
    this.dataGrid = page.locator('.MuiDataGrid-root');
    this.addCompanyButton = page.getByRole('button', { name: /add/i }).first();
    this.exportButton = page.getByRole('button', { name: /export/i }).first();
    this.exportCompanyDataButton = page.getByRole('button', { name: /export company data/i });
    this.filterButton = page.getByRole('button', { name: /filter/i });
    this.calculatorButton = page.getByRole('button', { name: /calculator/i });
    this.activeFiltersChip = page.locator('[data-testid="chip-filter"]');
    this.loadingSpinner = page.locator('.MuiCircularProgress-root');
    this.accordionItem = page.locator('.MuiAccordion-root');

    // Context Menu
    this.contextMenuUpgrade = page.getByRole('menuitem', { name: /upgrade/i });
    this.contextMenuBlock = page.getByRole('menuitem', { name: /block/i });
    this.contextMenuDisableSync = page.getByRole('menuitem', { name: /disable sync/i });
    this.contextMenuUpdateTerm = page.getByRole('menuitem', { name: /update term/i });
    this.contextMenuReactivate = page.getByRole('menuitem', { name: /reactivate/i });
    this.contextMenuExportData = page.getByRole('menuitem', { name: /export data/i });

    // Modals / Drawers
    this.companySummaryDrawer = page.getByRole('presentation').filter({ hasText: /company summary/i });
    this.renewModal = page.getByRole('dialog').filter({ hasText: /renew/i });
    this.cancellationModal = page.getByRole('dialog').filter({ hasText: /cancel/i });
    this.exportDataModal = page.getByRole('dialog').filter({ hasText: /export.*data/i });
    this.priceCalculatorModal = page.getByRole('dialog').filter({ hasText: /price calculator/i });
    this.onboardingModal = page.getByRole('dialog').filter({ hasText: /onboarding/i });
    this.communicationPlanDrawer = page.getByRole('presentation').filter({ hasText: /communication plan/i });
    this.updateTermModal = page.getByRole('dialog').filter({ hasText: /update term/i });
  }

  async goto() {
    await this.page.goto('/companies');
  }

  async openFilters() {
    await this.filterButton.click();
  }

  async openPriceCalculator() {
    await this.calculatorButton.click();
  }

  async clickRow(rowIndex = 0) {
    await this.page.locator('.MuiDataGrid-row').nth(rowIndex).click();
  }

  async openContextMenu(rowIndex = 0) {
    const row = this.page.locator('.MuiDataGrid-row').nth(rowIndex);
    await row.getByRole('button', { name: /actions|more/i }).click();
  }

  async exportCompanies() {
    await this.exportButton.click();
  }

  async waitForTableToLoad() {
    await this.loadingSpinner.waitFor({ state: 'hidden' });
  }
}

module.exports = { CompaniesPage };