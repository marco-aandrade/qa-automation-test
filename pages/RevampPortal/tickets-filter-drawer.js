class TicketFilterDrawer {
  constructor(page) {
    this.page = page;

    this.panel = page.locator('[data-testid="filter-panel"]').or(
      page.locator('.MuiDrawer-paper')); // used only as fallback to guarantee that panel is loaded

    this.searchInput      = page.getByRole('searchbox').or(page.getByPlaceholder(/search/i));
    this.companyDropdown  = page.getByLabel(/company/i);
    this.statusDropdown   = page.getByLabel(/status/i);
    this.severityDropdown = page.getByLabel(/severity/i);
    this.typeDropdown     = page.getByLabel(/type/i);
    this.openDateDropdown = page.getByLabel(/open date|date/i);

    this.applyButton = page.getByRole('button', { name: /^apply$/i });
    this.resetButton = page.getByRole('button', { name: /^reset$/i });
  }

  /**
   * Selects ONE option in dropdown MUI (single-select).
   * @param {import('@playwright/test').Locator} dropdownLocator
   * @param {string} optionText
   */
  async _selectOne(dropdownLocator, optionText) {
    await dropdownLocator.click();
    await this.page.getByRole('option', { name: new RegExp(optionText, 'i') }).click();
    await this.page.keyboard.press('Escape');
  }

  /**
   * Selects MULTIPLE options in dropdown MUI (multi-select / checkbox list).
   * @param {import('@playwright/test').Locator} dropdownLocator
   * @param {string[]} optionTexts
   */
  async _selectMultiple(dropdownLocator, optionTexts) {
    await dropdownLocator.click();
    for (const text of optionTexts) {
      await this.page.getByRole('option', { name: new RegExp(text, 'i') }).click();
    }
    await this.page.keyboard.press('Escape');
  }

  // Public methods for value selection
  async selectCompany(company)        { await this._selectOne(this.companyDropdown,  company); }
  async selectStatus(status)          { await this._selectOne(this.statusDropdown,   status); }
  async selectSeverity(severity)      { await this._selectOne(this.severityDropdown, severity); }
  async selectType(type)              { await this._selectOne(this.typeDropdown,     type); }
  async selectOpenDate(dateRange)     { await this._selectOne(this.openDateDropdown, dateRange); }

  async selectMultipleCompanies(companies)   { await this._selectMultiple(this.companyDropdown,  companies); }
  async selectMultipleStatuses(statuses)     { await this._selectMultiple(this.statusDropdown,   statuses); }
  async selectMultipleSeverities(severities) { await this._selectMultiple(this.severityDropdown, severities); }
  async selectMultipleTypes(types)           { await this._selectMultiple(this.typeDropdown,     types); }


  // Action Methods
  async typeSearch(text) {
    await this.panel.waitFor({ state: 'visible' });
    await this.searchInput.fill(text);
  }

  async apply() {
    await this.panel.waitFor({ state: 'visible' });
    await this.applyButton.click();
  }

  async reset() {
    await this.panel.waitFor({ state: 'visible' });
    await this.resetButton.click();
  }

  /**
   * Returns the dropdown locator from a filter through a generic name.
   * Useful for clear and checkbox tests.
   * @param {'Company'|'Status'|'Severity'|'Type'|'Open Date'} filterName
   */
  dropdownFor(filterName) {
    const map = {
      'Company':   this.companyDropdown,
      'Status':    this.statusDropdown,
      'Severity':  this.severityDropdown,
      'Type':      this.typeDropdown,
      'Open Date': this.openDateDropdown,
    };
    return map[filterName];
  }

  /**
   * Verifies if an option appears selected (checkbox) insite a dropdownlist
   * In Tickets filters, we have Status, Type, Severity and Company with checkboxes
   *
   * @param {import('@playwright/test').Locator} dropdownLocator
   * @param {string} optionText
   * @returns {Promise<boolean>}
   */
  async isOptionChecked(dropdownLocator, optionText) {
    await dropdownLocator.click();
    const option = this.page.getByRole('option', { name: new RegExp(optionText, 'i') });
    // Checkbox dentro da opção MUI
    const checkbox = option.locator('[aria-selected="true"], input[type="checkbox"]:checked');
    const checked = await checkbox.isVisible();
    await this.page.keyboard.press('Escape');
    return checked;
  }

  /**
   * Clicks on a "X" (clear) of an specific filter field
   * @param {'Company'|'Status'|'Severity'|'Type'|'Open Date'} filterName
   */
  async clearField(filterName) {
    const dropdown = this.dropdownFor(filterName);
    // MUI Autocomplete clear icon
    const clearBtn = dropdown.locator('[aria-label*="clear"], [data-testid="CloseIcon"]').or(
                      dropdown.locator('.MuiAutocomplete-clearIndicator'));
    await clearBtn.click();
  }
}

module.exports = { TicketFilterDrawer };