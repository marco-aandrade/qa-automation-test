class UserManagerPage {
  constructor(page) {
    this.page = page;

    this.pageTitle = page.getByRole('heading', { name: /user manager/i });
    this.myOrganizationTab = page.getByRole('tab', { name: /my organization/i });
    this.myCompaniesTab = page.getByRole('tab', { name: /my companies/i });
    this.activeTab = page.locator('.MuiTab-root.Mui-selected');

    // Organization Tab
    this.organizationDataGrid = page.locator('.MuiDataGrid-root').first();
    this.inviteOrganizationUserButton = page.getByRole('button', { name: /invite|add user/i }).first();
    this.organizationFilterButton = page.getByRole('button', { name: /filter/i }).first();

    // Companies Tab
    this.companiesDataGrid = page.locator('.MuiDataGrid-root').nth(1);
    this.inviteCompanyUserButton = page.getByRole('button', { name: /invite|add user/i }).nth(1);
    this.companiesFilterButton = page.getByRole('button', { name: /filter/i }).nth(1);

    // Modals / Drawers
    this.userSummaryDrawer = page.getByRole('presentation').filter({ hasText: /user summary/i });
    this.resetModal = page.getByRole('dialog').filter({ hasText: /reset/i });
    this.disableModal = page.getByRole('dialog').filter({ hasText: /disable/i });
  }

  async goto() {
    await this.page.goto('/user-manager');
  }

  async switchToOrganizationTab() {
    await this.myOrganizationTab.click();
  }

  async switchToCompaniesTab() {
    await this.myCompaniesTab.click();
  }

  async inviteUser() {
    await this.inviteOrganizationUserButton.click();
  }

  async clickUserRow(rowIndex = 0) {
    await this.page.locator('.MuiDataGrid-row').nth(rowIndex).click();
  }

  async resetUser(rowIndex = 0) {
    const row = this.page.locator('.MuiDataGrid-row').nth(rowIndex);
    await row.getByRole('button', { name: /reset/i }).click();
  }

  async disableUser(rowIndex = 0) {
    const row = this.page.locator('.MuiDataGrid-row').nth(rowIndex);
    await row.getByRole('button', { name: /disable/i }).click();
  }
}

module.exports = { UserManagerPage };