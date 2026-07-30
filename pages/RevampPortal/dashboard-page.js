class DashboardPage {
  constructor(page) {
    this.page = page;

    this.pageTitle = page.getByRole('heading', { name: /dashboard/i });
    this.filterButton = page.getByRole('button', { name: /filter/i });
    this.activeFiltersChip = page.locator('[data-testid="chip-filter"]');
    this.investigationsOverTimeWidget = page.getByText(/investigations over time/i);
    this.incidentFunnelWidget = page.getByText(/incident funnel/i);
    this.ongoingInvestigationsWidget = page.getByText(/ongoing investigations/i);
    this.closedInvestigationsWidget = page.getByText(/closed investigations/i);
    this.investigationsBySeverityWidget = page.getByText(/investigations by severity/i);
    this.detectionsOverTimeWidget = page.getByText(/detections over time/i);
    this.top5InvestigationsWidget = page.getByText(/top 5 investigations/i);
    this.companiesFilterAutocomplete = page.getByRole('combobox', { name: /companies/i });
    this.applyFiltersButton = page.getByRole('button', { name: /apply/i });
    this.clearFiltersButton = page.getByRole('button', { name: /clear/i });
    this.datePickerInput = page.locator('input[type="text"]').filter({ hasText: /date|period/i });
  }

  async goto() {
    await this.page.goto('/dashboard');
  }

  async openFilters() {
    await this.filterButton.click();
  }

  async filterByCompany(companyName) {
    await this.openFilters();
    await this.companiesFilterAutocomplete.fill(companyName);
    await this.page.getByRole('option', { name: companyName }).click();
    await this.applyFiltersButton.click();
  }

  async clearAllFilters() {
    await this.clearFiltersButton.click();
  }

  async waitForWidgetsToLoad() {
    await this.page.waitForLoadState('networkidle');
  }
}

module.exports = { DashboardPage };