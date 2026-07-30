
const env = require('dotenv').config({path: '.env'});

class TicketsPage {
  constructor(page) {
    this.page = page;
    this.portalUrl = process.env.REVAMP_BASE_URL

    this.pageTitle = page.getByRole('heading', { name: /tickets|cases/i });
    this.dataGrid = page.locator('.MuiDataGrid-root');
    this.addCaseButton = page.getByRole('button', { name: /add/i }).filter({ hasText: /add/i });
    this.exportButton = page.getByRole('button', { name: /export/i });
    this.filterButton = page.getByRole('button', { name: /filters/i });
    this.closeFilterButton = page.getByRole('button', { name: 'Close Filters' });
    this.activeFiltersChip = page.locator('[data-testid="chip-filter"]');
    this.loadingSpinner = page.locator('.MuiCircularProgress-root').first();
    this.bulkActionButton = page.getByRole('button', { name: /bulk/i });
    this.communicationPlanButton = page.getByRole('button', { name: /communication plan/i });
    this.paginationNextButton = page.getByRole('button', { name: /next page/i });
    this.paginationPrevButton = page.getByRole('button', { name: /previous page/i });

    this.addCaseDrawer = page.getByRole('presentation').filter({ hasText: /add case/i });
    this.caseDetailsDrawer = page.getByRole('presentation').filter({ hasText: /case detail/i });
    this.bulkActionDrawer = page.getByRole('presentation').filter({ hasText: /bulk/i });
    this.communicationPlanDrawer = page.getByRole('presentation').filter({ hasText: /communication plan/i });
  }

  async navigate() {
    await this.page.goto(`${this.portalUrl}/tickets`);
    await this.page.waitForLoadState('load');
  }

  async clickRow(ticketId) {
    await this.page
      .locator('.MuiDataGrid-row')
      .filter({ hasText: String(ticketId) })
      .click();
  }

  async openAddCaseDrawer() {
    await this.addCaseButton.click();
  }

  async exportTickets() {
    await this.exportButton.click();
  }

  async openFilters() {
    await this.filterButton.click();
  }

  async waitForTableToLoad() {
    await this.loadingSpinner.waitFor({ state: 'hidden' }).catch(() => {});
    await this.page.locator('.MuiDataGrid-row').first().waitFor({ state: 'visible', timeout: 15_000 });
  }

  async navigateToTicketDetail(ticketId) {
    await this.page.goto(`/tickets/${ticketId}`);
  }
}

module.exports = { TicketsPage };

/* Revamp Menu Locators
  await page.getByRole('link', { name: 'no image Tickets' }).click();
  await page.getByRole('link', { name: 'no image Dashboard' }).click();
  await page.getByRole('link', { name: 'no image Exceptions' }).click();
  await page.getByRole('link', { name: 'no image Assets' }).click();
  await page.locator('a').filter({ hasText: 'Operations' }).click();
  await page.locator('a').filter({ hasText: 'Credentials' }).first().click();
  await page.locator('a').filter({ hasText: 'Threat Sensor' }).first().click();
  await page.locator('a').filter({ hasText: 'Integrators' }).click();
  await page.locator('a').filter({ hasText: 'Integrators' }).click();
  await page.getByRole('link', { name: 'Zendesk' }).click();
  await page.locator('a').filter({ hasText: 'Integrators' }).click();
  await page.locator('a').filter({ hasText: 'Fresh Service' }).first().click();
  await page.locator('a').filter({ hasText: 'Integrators' }).click();
  await page.getByRole('link', { name: 'Autotask' }).click();
  await page.locator('a').filter({ hasText: 'Integrators' }).click();
  await page.locator('a').filter({ hasText: 'ConnectWise' }).first().click();
  await page.getByRole('link', { name: 'no image Reports' }).click();
  await page.getByRole('link', { name: 'Policies' }).click();
  await page.getByRole('link', { name: 'Library' }).click();
  await page.getByRole('link', { name: 'User Manager' }).click();




*/