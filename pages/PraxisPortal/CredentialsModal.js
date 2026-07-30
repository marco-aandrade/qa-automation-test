// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the CredentialModal component (create & edit modes).
 *
 * Create flow:
 *   1. selectSubscriber()
 *   2. selectType()        → triggers schema-driven field render
 *   3. fillField() / fillPasswordField() / selectFieldOption() / setRadioValue()
 *      per the type schema from GET /api/v1/portal/credentials/fields
 *   4. submit()            → "Create & Validate"
 *
 * Edit flow (title / expiration / note — secrets are never re-shown):
 *   1. setTitle() / setExpirationDate() / fillNote()
 *      + selectApplicationScope() for office365 type
 *   2. submit()            → "Save"
 */
class CredentialModal {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.modal     = page.locator('.ant-modal').filter({ hasText: /Credential/ });
    this.title     = this.modal.locator('.ant-modal-title');
    this.okBtn     = this.modal.locator('.ant-modal-footer .ant-btn-primary');
    this.cancelBtn = this.modal.locator('.ant-modal-footer .ant-btn:not(.ant-btn-primary)');

    // Create mode
    this.subscriberSelect = this.modal.locator('#company_id');
    // "Type" has no Form.Item name → locate via label text
    this.typeSelect = this.modal
      .locator('.ant-form-item')
      .filter({ has: page.locator('label', { hasText: /^Type$/ }) })
      .locator('.ant-select');
    this.oauthWarning = this.modal.locator('.ant-alert-warning');

    // Edit mode
    this.typeAlert        = this.modal.locator('.ant-alert-info');
    this.titleInput       = this.modal.locator('#credential_title');
    this.expirationPicker = this.modal.locator('.ant-picker');
    this.unknownCheckbox  = this.modal.locator('#unknown');
    this.noteTextarea     = this.modal.locator('#note');
  }

  // ── Open / close ─────────────────────────────────────────────────────────

  /** @param {'create'|'edit'} [mode] */
  async waitForOpen(mode = 'create') {
    await expect(this.modal).toBeVisible();
    await expect(this.title).toHaveText(
      mode === 'create' ? 'New Credential' : 'Edit Credential',
    );
  }

  async waitForClose() {
    await expect(this.modal).not.toBeVisible({ timeout: 10_000 });
  }

  // ── Create mode ───────────────────────────────────────────────────────────

  /**
   * The Subscriber select's option list is long and rendered with Ant
   * Design's virtual list, which only mounts options inside the current
   * viewport (confirmed live: the initial unfiltered list starts with
   * numeric-prefixed subscribers, e.g. "1 - Monthly", "1 - TI" — a
   * subscriber further down the alphabet, e.g. "A1 Facilities Management",
   * never mounts, so a plain `getByTitle(...).click()` times out). Typing
   * into the select's own search input (the `#company_id` node *is* the
   * search input here) narrows the option list via its built-in filtering,
   * which forces the match to mount, the same fix already applied to
   * ConnectorModal.selectSubscriber() / ConnectorsPage.filterByType() for
   * the identical virtualization pattern.
   * @param {string} subscriberName
   */
  async selectSubscriber(subscriberName) {
    await this.subscriberSelect.click();
    await this.subscriberSelect.fill(subscriberName);
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    await expect(dropdown.getByTitle(subscriberName)).toBeVisible({ timeout: 10_000 });
    await dropdown.getByTitle(subscriberName).click();
    // Wait for this dropdown to actually finish closing before returning, so
    // an immediately-following select interaction (e.g. selectType() right
    // after) can't land on this one's still-fading node — same guard as
    // ConnectorModal's selects.
    await expect(this.page.locator('.ant-select-dropdown:visible')).toHaveCount(0, { timeout: 5_000 }).catch(() => {});
  }

  /**
   * Same virtualized-list pattern as selectSubscriber() above — confirmed
   * live: the Type select's initial unfiltered window only covers the first
   * ~10 alphabetical options (Akamai .. Generic), so a type further down the
   * list (e.g. "NetDocuments") never mounts without typing into the
   * select's search input first.
   * @param {string} typeName
   */
  async selectType(typeName) {
    await this.typeSelect.click();
    await this.typeSelect.locator('input').fill(typeName);
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    await expect(dropdown.getByTitle(typeName)).toBeVisible({ timeout: 10_000 });
    await dropdown.getByTitle(typeName).click();
    await expect(this.page.locator('.ant-select-dropdown:visible')).toHaveCount(0, { timeout: 5_000 }).catch(() => {});
  }

  /**
   * True if the Type select's virtualized option list has at least one
   * match for the given search term — used by fixture setup to skip
   * cleanly for a role/environment where a given credential type isn't
   * registered, instead of failing on a click against zero options. Same
   * rationale as ConnectorModal.hasTypeOption() / ConnectorsPage.hasTypeOption().
   * @param {string} searchTerm
   */
  async hasTypeOption(searchTerm) {
    await this.typeSelect.click();
    await this.typeSelect.locator('input').fill(searchTerm);
    const option = this.page
      .locator('.ant-select-dropdown:visible')
      .locator('.ant-select-item-option');
    await option.first().waitFor({ state: 'visible', timeout: 3_000 }).catch(() => {});
    const count = await option.count();
    await this.typeSelect.locator('input').fill('');
    await this.page.keyboard.press('Escape');
    return count > 0;
  }

  /**
   * Fills a schema-driven text or textarea field by its visible label.
   * @param {string} label
   * @param {string} value
   */
  async fillField(label, value) {
    const item = this.modal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: label }) });
    await item.locator('input:not([type="hidden"]), textarea').first().fill(value);
  }

  /**
   * @param {string} label
   * @param {string} value
   */
  async fillPasswordField(label, value) {
    const item = this.modal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: label }) });
    await item.locator('input[type="password"]').fill(value);
  }

  /**
   * Selects an option from a schema-driven single/multi Select field.
   * @param {string} label
   * @param {string} optionTitle
   */
  async selectFieldOption(label, optionTitle) {
    const item = this.modal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: label }) });
    await item.locator('.ant-select-selector').click();
    await this.page
      .locator('.ant-select-dropdown:visible')
      .getByTitle(optionTitle)
      .click();
  }

  /**
   * Checks a radio option in a schema-driven Radio.Group field.
   * @param {string} label
   * @param {string} value
   */
  async setRadioValue(label, value) {
    const item = this.modal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: label }) });
    await item.locator(`.ant-radio-input[value="${value}"]`).check();
  }

  // ── Edit mode ─────────────────────────────────────────────────────────────

  /** @param {string} newTitle */
  async setTitle(newTitle) {
    await this.titleInput.clear();
    await this.titleInput.fill(newTitle);
  }

  /**
   * Sets the expiration date. Pass dateStr in locale display format
   * (e.g. "12/31/2026"). The picker must not be disabled — uncheck
   * unknownCheckbox first if needed.
   * @param {string} dateStr
   */
  async setExpirationDate(dateStr) {
    await this.expirationPicker.click();
    await this.expirationPicker.locator('input').fill(dateStr);
    await this.page.keyboard.press('Enter');
  }

  async checkUnknownExpiration() {
    await this.unknownCheckbox.check();
  }

  async uncheckUnknownExpiration() {
    await this.unknownCheckbox.uncheck();
  }

  /** @param {string} note */
  async fillNote(note) {
    await this.noteTextarea.clear();
    await this.noteTextarea.fill(note);
  }

  /**
   * Office 365 only — sets Application Scope multi-select values.
   * @param {...string} scopes
   */
  async selectApplicationScope(...scopes) {
    const item = this.modal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: /Application Scope/i }) });
    await item.locator('.ant-select-selector').click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    for (const scope of scopes) {
      await dropdown.getByTitle(scope).click();
    }
    await this.page.keyboard.press('Escape');
  }

  // ── Submit ────────────────────────────────────────────────────────────────

  async submit() {
    await this.okBtn.click();
  }

  async cancel() {
    await this.cancelBtn.click();
  }

  // ── Assertions ────────────────────────────────────────────────────────────

  async expectCreateMode() {
    await expect(this.title).toHaveText('New Credential');
    await expect(this.okBtn).toHaveText('Create & Validate');
  }

  async expectEditMode() {
    await expect(this.title).toHaveText('Edit Credential');
    await expect(this.okBtn).toHaveText('Save');
  }

  /**
   * @param {string} credentialType
   * @param {string} companyName
   */
  async expectTypeAlert(credentialType, companyName) {
    await expect(this.typeAlert).toContainText(credentialType);
    await expect(this.typeAlert).toContainText(companyName);
  }

  async expectOAuthWarning() {
    await expect(this.oauthWarning).toContainText('OAuth credential');
  }

  async expectExpirationPickerDisabled() {
    await expect(this.expirationPicker).toHaveClass(/ant-picker-disabled/);
  }

  /** @param {string} label */
  async expectSchemaFieldVisible(label) {
    const item = this.modal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: label }) });
    await expect(item).toBeVisible();
  }

  /** @param {string} label */
  async expectFieldValidationError(label) {
    const item = this.modal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: label }) });
    await expect(item.locator('.ant-form-item-explain-error')).toBeVisible();
  }
}

module.exports = { CredentialModal };
