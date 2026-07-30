// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Report Template create/edit form — a full page
 * (not a modal), at /reports/catalog/manager/new (create) and
 * /reports/catalog/manager/{id} (edit).
 *
 * Confirmed fields: Title, Raw title, Description, "LogScale APL query"
 * (monospace textarea), Output fields (Select mode="tags"), Visibility
 * scope (Select: all / partner_only / customer_only), Scope condition JSON
 * (textarea), Max window (minutes), Extended window (minutes), Retention
 * (days), and four Switches: Subscriber mandatory, Multiple subscribers,
 * Filter by partner, Enabled. Save button text is "Create" (new) or "Save"
 * (edit).
 */
class ReportTemplateFormPage {
  static NEW_URL = '/reports/catalog/manager/new';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    // `_field('Title')` would substring-match "Raw title (machine name)" too
    // (Playwright's hasText string matching is case-insensitive substring),
    // causing a strict-mode violation. Anchor to an exact match instead.
    this.titleInput       = this._field(/^Title$/).locator('input');
    this.rawTitleInput    = this._field('Raw title').locator('input');
    this.descriptionInput = this._field('Description').locator('textarea, input');
    this.aplQueryInput    = this._field('LogScale APL query').locator('textarea');
    this.outputFieldsSelect = this._field('Output fields').locator('.ant-select');
    this.visibilityScopeSelect = this._field('Visibility scope').locator('.ant-select');
    this.scopeConditionInput = this._field('Scope condition').locator('textarea');
    this.maxWindowInput   = this._field('Max window').locator('input');
    this.extendedWindowInput = this._field('Extended window').locator('input');
    this.retentionInput   = this._field('Retention').locator('input');

    this.subscriberMandatorySwitch = this._field('Subscriber mandatory').locator('.ant-switch');
    this.multipleSubscribersSwitch = this._field('Multiple subscribers').locator('.ant-switch');
    this.filterByPartnerSwitch     = this._field('Filter by partner').locator('.ant-switch');
    this.enabledSwitch             = this._field('Enabled').locator('.ant-switch');

    // Confirmed via live DOM: the AntD icon inside the button is a
    // `role="img" aria-label="save"` span that is NOT aria-hidden, so it
    // contributes to the accessible name (actual name is "save Create" /
    // "save Save", not just "Create"/"Save"). Anchor only at the end so
    // the icon-label prefix doesn't break the match.
    this.saveBtn = page.getByRole('button', { name: /(Create|Save)$/ });
  }

  /** @param {string} label */
  _field(label) {
    return this.page
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: label }) });
  }

  async goto() {
    await this.page.goto(ReportTemplateFormPage.NEW_URL);
    await this.waitForLoad();
  }

  /** @param {string | number} id */
  async gotoEdit(id) {
    await this.page.goto(`/reports/catalog/manager/${id}`);
    await this.waitForLoad();
  }

  async waitForLoad() {
    await expect(this.titleInput).toBeVisible();
  }

  /** @param {string} title */
  async fillTitle(title) {
    await this.titleInput.fill(title);
  }

  /** @param {string} label @param {string} optionTitle */
  async selectFieldOption(label, optionTitle) {
    const select = this._field(label).locator('.ant-select');
    await select.click();
    await this.page.locator('.ant-select-dropdown:visible').getByTitle(optionTitle).click();
  }

  async submit() {
    await this.saveBtn.click();
  }

  async expectFormValidationErrors() {
    await expect(
      this.page.locator('.ant-form-item-explain-error').first(),
    ).toBeVisible();
  }
}

module.exports = { ReportTemplateFormPage };
