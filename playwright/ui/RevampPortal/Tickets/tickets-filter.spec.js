const { test, expect, page } = require('../../../../fixtures/revamp-fixtures');
const { TicketFilterDrawer } = require('../../../../pages/RevampPortal/tickets-filter-drawer');
const { TicketsPage } = require('../../../../pages/RevampPortal/tickets-page');
const { LoginRevampPage } = require('../../../../pages/RevampPortal/login-revamp-page');

const env = require('dotenv').config({path: '.env'});

const DEFAULT_STATUSES   = ['New', 'Open'];
const DEFAULT_SEVERITIES = ['Low', 'Medium', 'High'];
const DEFAULT_TYPES      = ['Alert', 'Incident', 'Request'];

// Helpers para asserção dos valores padrão na grid
/**
 * Verifica se cada linha visível contém ao menos um dos valores esperados
 * na coluna indicada (texto da célula deve corresponder).
 *
 * Na prática, pode ser mais eficiente verificar por chip ativo ou via API.
 * Adapte esta função conforme a estratégia de validação do seu projeto.
 */
async function assertColumnContainsOnly(page, columnField, allowedValues) {
  const cells = page.locator(`.MuiDataGrid-cell[data-field="${columnField}"]`);
  const count  = await cells.count();
  for (let i = 0; i < count; i++) {
    const cellText = await cells.nth(i).innerText();
    const matchesAny = allowedValues.some(v => cellText.toLowerCase().includes(v.toLowerCase()));
    expect(matchesAny, `"${cellText}" it is not between allowed values: ${allowedValues}`).toBe(true);
  }
}

// ── Suite principal ───────────────────────────────────────────────────────────

test.describe('Filter the Ticket listing', () => {
    let loginRevamp;
    let ticketsPage;
    let filterDrawer;


  test.beforeEach(async ({page}) => {
    ticketsPage = new TicketsPage(page);
    loginRevamp = new LoginRevampPage(page);

    await loginRevamp.login(
      process.env.VIJILAN_PARTNER,
      process.env.VIJILAN_PARTNER_PASSWORD);
    
    await loginRevamp.completeTfa(
      process.env.VIJILAN_PARTNER,
      process.env.VIJILAN_PARTNER_PASSWORD);
  });
  
  test.describe('Default filter behavior', () => {

    test('Opening the Tickets page for the first time', async ({ page }) => {
      filterDrawer = new TicketFilterDrawer(page);
      
      await ticketsPage.navigate();
      await ticketsPage.waitForTableToLoad();

      await expect(page.locator('.MuiDataGrid-row').first()).toBeVisible();

      await assertColumnContainsOnly(page, 'status',   DEFAULT_STATUSES);
      await assertColumnContainsOnly(page, 'severity', DEFAULT_SEVERITIES);
      //await assertColumnContainsOnly(page, 'type',     DEFAULT_TYPES);
    });

    test('Applying filters without values', async ({ page }) => {
      filterDrawer = new TicketFilterDrawer(page);

      await ticketsPage.navigate();
      await ticketsPage.openFilters();

      await filterDrawer.apply();
      await ticketsPage.waitForTableToLoad();

      // Validate if there the default values are into the filtered fields
      await assertColumnContainsOnly(page, 'Status',   DEFAULT_STATUSES);
      await assertColumnContainsOnly(page, 'Severity', DEFAULT_SEVERITIES);
      // await assertColumnContainsOnly(page, 'Type',     DEFAULT_TYPES);
    });

    test('Reset Filters', async ({ page }) => {
      filterDrawer = new TicketFilterDrawer(page);

      await ticketsPage.navigate();
      await ticketsPage.openFilters();

      await filterDrawer.selectCompany('Vijilan-Dev');
      await filterDrawer.selectStatus('Closed');
      await filterDrawer.apply();

      await filterDrawer.reset();
      await ticketsPage.waitForTableToLoad();

      // TODO: ajuste o seletor conforme o comportamento real (valor vazio ou placeholder)
      await expect(filterDrawer.companyDropdown).toHaveText(/(all|select|)/i);
      await expect(filterDrawer.statusDropdown).toHaveText(/new|open/i);
     
      await assertColumnContainsOnly(page, 'status',   DEFAULT_STATUSES);
      await assertColumnContainsOnly(page, 'severity', DEFAULT_SEVERITIES);
      // await assertColumnContainsOnly(page, 'type',     DEFAULT_TYPES);
    });

  });

  // ============================================================
  // Filter by Searchbox
  // ============================================================

  test.describe('Filtro por Search', () => {

    /**
     * Scenario: Filtering Tickets by Search input
     */
    test('Filtrar por texto no campo Search', async ({ page }) => {
      const filterDrawer = new TicketFilterDrawer(page);
      const searchTerm = 'AUTO'; // adapte para um valor presente no ambiente de teste

      await filterDrawer.typeSearch(searchTerm);
      await filterDrawer.apply();
      await ticketsPage.waitForTableToLoad();

      // Todas as linhas visíveis devem conter o termo buscado em alguma coluna
      const rows = page.locator('.MuiDataGrid-row');
      const rowCount = await rows.count();
      expect(rowCount).toBeGreaterThan(0);

      for (let i = 0; i < rowCount; i++) {
        const rowText = await rows.nth(i).innerText();
        expect(rowText.toLowerCase()).toContain(searchTerm.toLowerCase());
      }
    });

    /**
     * Scenario: Filtering Tickets by Multiple Fields with Search input
     * Combina o Search com cada filtro de dropdown.
     */
    const searchCombinations = ['Type', 'Status', 'Severity', 'Open Date', 'Company'];

    for (const filter of searchCombinations) {
      test(`Filtrar por Search + ${filter}`, async ({ page }) => {
        const filterDrawer = new TicketFilterDrawer(page);
        const searchTerm = 'AUTO';

        await ticketsPage.openFilters();
        await filterDrawer.typeSearch(searchTerm);

        // Select an specific value for each filter
        const filterValueMap = {
          'Type':      ['Alert'],
          'Status':    ['Open'],
          'Severity':  ['High'],
          'Open Date': ['last 7 days'],
          'Company':   ['Vijilan-Dev'],
        };
        const [value] = filterValueMap[filter];

        switch (filter) {
          case 'Type':      await filterDrawer.selectType(value);      break;
          case 'Status':    await filterDrawer.selectStatus(value);    break;
          case 'Severity':  await filterDrawer.selectSeverity(value);  break;
          case 'Open Date': await filterDrawer.selectOpenDate(value);  break;
          case 'Company':   await filterDrawer.selectCompany(value);   break;
        }

        await filterDrawer.apply();
        await ticketsPage.waitForTableToLoad();

        // Listing result must contain the search term
        const rows = page.locator('.MuiDataGrid-row');
        await expect(rows.first()).toBeVisible();
        const rowText = await rows.first().innerText();
        expect(rowText.toLowerCase()).toContain(searchTerm.toLowerCase());
      });
    }

  }); 

  // ============================================================
  // Filter by Company
  // ============================================================

  test.describe('Filtering Tickets by Company', () => {

    const companies = ['ACME Shield'];

    for (const company of companies) {
      test(`Filter tickets by Company: "${company}"`, async ({ page }) => {
        const filterDrawer = new TicketFilterDrawer(page);

        await ticketsPage.openFilters();
        await filterDrawer.selectCompany(company);
        await filterDrawer.apply();
        await ticketsPage.waitForTableToLoad();

        // Then Selected "<company>" must persist on input field
        await assertColumnContainsOnly(page, 'company', [company]);
      });
    }

    test('Filtering Tickets by more than 1 Company', async ({ page }) => {
      const filterDrawer = new TicketFilterDrawer(page);

      await ticketsPage.openFilters();
      await filterDrawer.selectMultipleCompanies(companies);
      await filterDrawer.apply();
      await ticketsPage.waitForTableToLoad();

      await assertColumnContainsOnly(page, 'company', companies);

      // Then Selected "<company>" must persist on input field
      await ticketsPage.openFilters();
      for (const company of companies) {
        const isChecked = await filterDrawer.isOptionChecked(filterDrawer.companyDropdown, company);
        expect(isChecked, `"${company}" deveria estar marcado no dropdown`).toBe(true);
      }
    });

    const companySecondaryFilters = ['Type', 'Status', 'Severity', 'Open Date'];

    for (const secondFilter of companySecondaryFilters) {
      test(`Multiple filters  with Company + ${secondFilter}`, async ({ page }) => {
        const filterDrawer = new TicketFilterDrawer(page);

        await ticketsPage.openFilters();
        await filterDrawer.selectCompany('Vijilan-Dev');

        switch (secondFilter) {
          case 'Type':      await filterDrawer.selectType('Alert');          break;
          case 'Status':    await filterDrawer.selectStatus('Open');         break;
          case 'Severity':  await filterDrawer.selectSeverity('High');       break;
          case 'Open Date': await filterDrawer.selectOpenDate('last 7 days'); break;
        }

        await filterDrawer.apply();
        await ticketsPage.waitForTableToLoad();

        await assertColumnContainsOnly(page, 'company', ['Vijilan-Dev']);
      });
    }

  });

  // ============================================================
  // Filter by Status
  // ============================================================

  test.describe('Filter by Status', () => {

    const statuses = ['New', 'Open', 'Closed'];

    // Scenario: Filtering Tickets by Status
    for (const status of statuses) {
      test(`Filtering Tickets by Status: "${status}"`, async ({ page }) => {
        const filterDrawer = new TicketFilterDrawer(page);

        await ticketsPage.openFilters();
        await filterDrawer.selectStatus(status);
        await filterDrawer.apply();
        await ticketsPage.waitForTableToLoad();

        await assertColumnContainsOnly(page, 'status', [status]);
      });
    }

    // Scenario: Filtering Tickets by more than 1 Status
    test('Filtering Tickets by more than 1 Status', async ({ page }) => {
      const filterDrawer = new TicketFilterDrawer(page);

      await ticketsPage.openFilters();
      await filterDrawer.selectMultipleStatuses(['New', 'Open']);
      await filterDrawer.apply();
      await ticketsPage.waitForTableToLoad();

      await assertColumnContainsOnly(page, 'status', ['New', 'Open']);

      // Then Selected "<status>" must persist on input field
      await ticketsPage.openFilters();
      for (const status of ['New', 'Open']) {
        const isChecked = await filterDrawer.isOptionChecked(filterDrawer.statusDropdown, status);
        expect(isChecked, `"${status}" should be marked within dropdownlist`).toBe(true);
      }
    });

    // Scenario: Multiple filters with Status
    const statusSecondaryFilters = ['Type', 'Company', 'Severity', 'Open Date'];

    for (const secondFilter of statusSecondaryFilters) {
      test(`Multiple filters: Status + ${secondFilter}`, async ({ page }) => {
        const filterDrawer = new TicketFilterDrawer(page);

        await ticketsPage.openFilters();
        await filterDrawer.selectStatus('Open');

        switch (secondFilter) {
          case 'Type':      await filterDrawer.selectType('Alert');           break;
          case 'Company':   await filterDrawer.selectCompany('Vijilan-Dev');  break;
          case 'Severity':  await filterDrawer.selectSeverity('High');        break;
          case 'Open Date': await filterDrawer.selectOpenDate('last 7 days'); break;
        }

        await filterDrawer.apply();
        await ticketsPage.waitForTableToLoad();

        await assertColumnContainsOnly(page, 'status', ['Open']);
      });
    }

  });

  // ============================================================
  // Filter by Severity
  // ============================================================
  test.describe('Filter by Severity', () => {

    const severities = ['Low', 'Medium', 'High'];

    // Scenario: Filtering Tickets by Severity (cada severidade individualmente)
    for (const severity of severities) {
      test(`Filter by Severity: "${severity}"`, async ({ page }) => {
        const filterDrawer = new TicketFilterDrawer(page);

        await ticketsPage.openFilters();
        await filterDrawer.selectSeverity(severity);
        await filterDrawer.apply();
        await ticketsPage.waitForTableToLoad();

        await assertColumnContainsOnly(page, 'severity', [severity]);
      });
    }

    // Scenario: Filtering Tickets by more than 1 Severity
    test('Filtering Tickets by more than 1 Severity', async ({ page }) => {
      const filterDrawer = new TicketFilterDrawer(page);

      await ticketsPage.openFilters();
      await filterDrawer.selectMultipleSeverities(['Low', 'High']);
      await filterDrawer.apply();
      await ticketsPage.waitForTableToLoad();

      await assertColumnContainsOnly(page, 'severity', ['Low', 'High']);

      await ticketsPage.openFilters();
      for (const severity of ['Low', 'High']) {
        const isChecked = await filterDrawer.isOptionChecked(filterDrawer.severityDropdown, severity);
        expect(isChecked, `"${severity}" must be marked within severity dropdownlist`).toBe(true);
      }
    });

    // Scenario: Multiple filters with Severity
    const severitySecondaryFilters = ['Type', 'Company', 'Status', 'Open Date'];

    for (const secondFilter of severitySecondaryFilters) {
      test(`Multiple filters with Severity + ${secondFilter}`, async ({ page }) => {
        const filterDrawer = new TicketFilterDrawer(page);

        await ticketsPage.openFilters();
        await filterDrawer.selectSeverity('High');

        switch (secondFilter) {
          case 'Type':      await filterDrawer.selectType('Alert');           break;
          case 'Company':   await filterDrawer.selectCompany('Vijilan-Dev');  break;
          case 'Status':    await filterDrawer.selectStatus('Open');          break;
          case 'Open Date': await filterDrawer.selectOpenDate('last 7 days'); break;
        }

        await filterDrawer.apply();
        await ticketsPage.waitForTableToLoad();

        await assertColumnContainsOnly(page, 'severity', ['High']);
      });
    }
  });

  // ============================================================
  // Filter by Type
  // ============================================================
  test.describe('Filter by Type', () => {

    const types = ['Alert', 'Incident', 'Request'];

    // Scenario: Filtering Tickets by Type (cada tipo individualmente)
    for (const type of types) {
      test(`Filtering Tickets by Type: "${type}"`, async ({ page }) => {
        const filterDrawer = new TicketFilterDrawer(page);

        await ticketsPage.openFilters();
        await filterDrawer.selectType(type);
        await filterDrawer.apply();
        await ticketsPage.waitForTableToLoad();

        await assertColumnContainsOnly(page, 'type', [type]);
      });
    }

    // Scenario: Filtering Tickets by more than 1 Type
    test('Filtering Tickets by more than 1 Type', async ({ page }) => {
      const filterDrawer = new TicketFilterDrawer(page);

      await ticketsPage.openFilters();
      await filterDrawer.selectMultipleTypes(['Alert', 'Incident']);
      await filterDrawer.apply();
      await ticketsPage.waitForTableToLoad();

      await assertColumnContainsOnly(page, 'type', ['Alert', 'Incident']);

      await ticketsPage.openFilters();
      for (const type of ['Alert', 'Incident']) {
        const isChecked = await filterDrawer.isOptionChecked(filterDrawer.typeDropdown, type);
        expect(isChecked, `"${type}" must be selected within Type dropdown`).toBe(true);
      }
    });

    // Scenario: Multiple filters with Type
    const typeSecondaryFilters = ['Severity', 'Company', 'Status', 'Open Date'];

    for (const secondFilter of typeSecondaryFilters) {
      test(`Multiple filters with Type + ${secondFilter}`, async ({ page }) => {
        const filterDrawer = new TicketFilterDrawer(page);

        await ticketsPage.openFilters();
        await filterDrawer.selectType('Alert');

        switch (secondFilter) {
          case 'Severity':  await filterDrawer.selectSeverity('High');        break;
          case 'Company':   await filterDrawer.selectCompany('Vijilan-Dev');  break;
          case 'Status':    await filterDrawer.selectStatus('Open');          break;
          case 'Open Date': await filterDrawer.selectOpenDate('last 7 days'); break;
        }

        await filterDrawer.apply();
        await ticketsPage.waitForTableToLoad();

        await assertColumnContainsOnly(page, 'type', ['Alert']);
      });
    }
  });

  // ============================================================
  // Filter by OpenDate
  // ============================================================
  test.describe('Filter by Open Date', () => {

    const dateRanges = ['last 24 hours', 'last 7 days', 'last 15 days', 'last 30 days'];

    // Scenario: Filtering Tickets by Opening Date
    for (const dateRange of dateRanges) {
      test(`FFiltering Tickets by Opening Date: "${dateRange}"`, async ({ page }) => {
        const filterDrawer = new TicketFilterDrawer(page);

        await ticketsPage.openFilters();
        await filterDrawer.selectOpenDate(dateRange);
        await filterDrawer.apply();
        await ticketsPage.waitForTableToLoad();

        // Verifica que a grid exibiu resultados (validação de datas exige parse do DOM)
        // TODO: implement colunm validation for "openDate" as per format in UI
        const rows = page.locator('.MuiDataGrid-row');
        await expect(rows.first()).toBeVisible({ timeout: 10_000 });
      });
    }

    // Scenario: Multiple filters with Open Date
    const dateSecondaryFilters = ['Severity', 'Company', 'Status', 'Type'];

    for (const secondFilter of dateSecondaryFilters) {
      test(`Filtrar por Open Date + ${secondFilter}`, async ({ page }) => {
        const filterDrawer = new TicketFilterDrawer(page);

        await ticketsPage.openFilters();
        await filterDrawer.selectOpenDate('last 7 days');

        switch (secondFilter) {
          case 'Severity': await filterDrawer.selectSeverity('High');       break;
          case 'Company':  await filterDrawer.selectCompany('Vijilan-Dev'); break;
          case 'Status':   await filterDrawer.selectStatus('Open');         break;
          case 'Type':     await filterDrawer.selectType('Alert');          break;
        }

        await filterDrawer.apply();
        await ticketsPage.waitForTableToLoad();

        const rows = page.locator('.MuiDataGrid-row');
        await expect(rows.first()).toBeVisible({ timeout: 10_000 });
      });
    }

  });

});