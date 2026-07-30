class NavigationPage {
  constructor(page) {
    this.page = page;

    // Sidebar links
    this.dashboardLink = page.getByRole('link', { name: /dashboard/i });
    this.ticketsLink = page.getByRole('link', { name: /tickets|cases/i });
    this.assetsLink = page.getByRole('link', { name: /assets/i });
    this.credentialsLink = page.getByRole('link', { name: /credentials/i });
    this.exceptionsLink = page.getByRole('link', { name: /exceptions/i });
    this.companiesLink = page.getByRole('link', { name: /companies/i });
    this.reportsLink = page.getByRole('link', { name: /reports/i });
    this.policiesLink = page.getByRole('link', { name: /policies/i });
    this.threatSensorsLink = page.getByRole('link', { name: /threat sensors/i });
    this.userManagerLink = page.getByRole('link', { name: /user manager/i });
    this.libraryLink = page.getByRole('link', { name: /library/i });
    this.todoListLink = page.getByRole('link', { name: /todo/i });
    this.myProfileLink = page.getByRole('link', { name: /my profile/i });

    // User menu
    this.userAvatarButton = page.locator('[data-testid="user-avatar"], .MuiAvatar-root').first();
    this.logoutButton = page.getByRole('menuitem', { name: /logout|sign out/i });
  }

  async logout() {
    await this.userAvatarButton.click();
    await this.logoutButton.click();
  }
}

module.exports = { NavigationPage };