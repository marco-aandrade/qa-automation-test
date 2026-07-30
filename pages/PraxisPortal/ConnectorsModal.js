// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the ConnectorModal component (create & edit modes).
 *
 * Create flow (cascade):
 *   1. selectType()        → loads subscribers scoped to that type
 *   2. selectSubscriber()  → loads credentials; SIEM auto-selected
 *   3. selectCredential()
 *   4. submit()            → "Create"
 *
 * Edit flow (credential swap only):
 *   1. selectCredential()
 *   2. submit()            → "Save"
 */
class ConnectorModal {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.modal     = page.locator('.ant-modal').filter({ hasText: /Connector/ });
    this.title     = this.modal.locator('.ant-modal-title');
    this.okBtn     = this.modal.locator('.ant-modal-footer .ant-btn-primary');
    this.cancelBtn = this.modal.locator('.ant-modal-footer .ant-btn:not(.ant-btn-primary)');

    // "Type" Form.Item has no name prop → locate by label text
    // "Subscriber", "Credential", "SIEM" have name props → use Ant Design IDs
    this.typeSelect = this.modal
      .locator('.ant-form-item')
      .filter({ has: page.locator('label', { hasText: /^Type$/ }) })
      .locator('.ant-select');

    this.subscriberSelect = this.modal.locator('#company_id');
    this.credentialSelect = this.modal.locator('#credential_id');
    this.siemSelect       = this.modal.locator('#siem_id');

    // Confirmed live (trace DOM dump): AntD renders the selected option's
    // label as <span class="ant-select-selection-item"> — a *sibling* of the
    // #siem_id <input> inside .ant-select-selector, not a descendant of it.
    // `siemSelect.locator('.ant-select-selection-item')` therefore never
    // matches regardless of timing. Scope to the SIEM field's own
    // .ant-form-item (same pattern as typeSelect above) to reach the actual
    // ant-select wrapper that contains both the input and the selection-item
    // span.
    this.siemFormItem = this.modal
      .locator('.ant-form-item')
      .filter({ has: page.locator('label', { hasText: /^SIEM$/ }) });

    // Edit mode — subscriber shown as read-only info Alert
    this.subscriberAlert = this.modal.locator('.ant-alert');
  }

  // ── Open / close ─────────────────────────────────────────────────────────

  /**
   * @param {'create'|'edit'} [mode]
   */
  async waitForOpen(mode = 'create') {
    await expect(this.modal).toBeVisible();
    await expect(this.title).toHaveText(
      mode === 'create' ? 'New Connector' : 'Edit Connector',
    );
  }

  async waitForClose() {
    await expect(this.modal).not.toBeVisible({ timeout: 10_000 });
  }

  // ── Create mode ───────────────────────────────────────────────────────────

  /**
   * Clicks a locator, falling back to a force click if Playwright's default
   * actionability retry loop never settles. Confirmed live: this app's
   * Select triggers/options occasionally sit in a transient
   * visible-but-"not stable" state (e.g. mid layout-shift from a
   * conditionally-rendered helper/warning text elsewhere in the form) long
   * enough to exceed the default retry window, even though the element is
   * genuinely present and clickable.
   * @param {import('@playwright/test').Locator} locator
   * @param {number} [firstAttemptTimeout]
   */
  async _clickRobust(locator, firstAttemptTimeout = 3_000) {
    try {
      await locator.click({ timeout: firstAttemptTimeout });
    } catch {
      await locator.click({ force: true });
    }
  }

  /** @param {string} typeName */
  async selectType(typeName) {
    await this.typeSelect.click();
    // Same long, virtualized options list as ConnectorsPage's Type filter
    // (see comment there) — an option further down the alphabet (e.g.
    // "office365") never mounts in the DOM until the search input narrows
    // the list. Click by position rather than by title text: the filter
    // matches against the option's raw value (e.g. "Office365"), not its
    // rendered label (e.g. "Office 365"), so the two don't always match.
    await this.typeSelect.locator('input').fill(typeName);
    const option = this.page
      .locator('.ant-select-dropdown:visible')
      .locator('.ant-select-item-option')
      .first();
    await option.waitFor({ state: 'visible', timeout: 5_000 }).catch(() => {});
    // The virtual list occasionally keeps recalculating this row's
    // position/visibility for a moment right after the filtered set
    // changes (confirmed live: Playwright's own stability check never
    // settles within its retry window even though the option is genuinely
    // there and clickable) — _clickRobust() falls back to a force click
    // rather than waiting on an animation that may not actually finish.
    await this._clickRobust(option);
    // Selecting closes this dropdown with a fade-out transition; wait for
    // it to actually finish before returning, so a subsequent select
    // interaction (e.g. Subscriber, right after Type) can't pick up this
    // dropdown's still-visible-but-closing node instead of its own
    // (confirmed live: caused selectFirstAvailableSubscriber() to silently
    // re-select "NetDocuments" from the Type list).
    await expect(this.page.locator('.ant-select-dropdown:visible')).toHaveCount(0, { timeout: 5_000 }).catch(() => {});
  }

  /**
   * True if the Type select's virtualized option list has at least one
   * match for the given search term — same rationale as
   * ConnectorsPage.hasTypeOption: skip vendors not offered in this
   * environment instead of failing on a `.first()` click against zero
   * options.
   * @param {string} searchTerm
   */
  async hasTypeOption(searchTerm) {
    await this.typeSelect.click();
    await this.typeSelect.locator('input').fill(searchTerm);
    const option = this.page
      .locator('.ant-select-dropdown:visible')
      .locator('.ant-select-item-option');
    // Same debounce race as ConnectorsPage.hasTypeOption: `.count()` doesn't
    // auto-wait for the virtualized list's re-filter, so it can read 0
    // before a real match has mounted. Wait for one to appear (bounded)
    // before counting.
    await option.first().waitFor({ state: 'visible', timeout: 3_000 }).catch(() => {});
    const count = await option.count();
    await this.typeSelect.locator('input').fill('');
    await this.page.keyboard.press('Escape');
    return count > 0;
  }

  /**
   * Waits for the subscriber field to become enabled before picking.
   * @param {string} subscriberName
   */
  async selectSubscriber(subscriberName) {
    await expect(this.subscriberSelect).not.toBeDisabled({ timeout: 10_000 });
    // Re-opening this trigger right after a previous selection (e.g. a
    // fixture-setup retry loop trying a different subscriber) can catch it
    // mid layout-shift from a conditionally-rendered warning elsewhere in
    // the form — same instability class as selectType(), same fix.
    await this._clickRobust(this.subscriberSelect);
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    await expect(dropdown.getByTitle(subscriberName)).toBeVisible({ timeout: 10_000 });
    await dropdown.getByTitle(subscriberName).click();
    // Same stale-dropdown-overlap guard as selectType(): wait for this
    // dropdown to actually finish closing before returning, so a caller
    // that immediately opens another select right after (e.g. re-picking a
    // different subscriber in a retry loop, or moving on to Credential)
    // can't have its query land on this one's still-fading node.
    await expect(this.page.locator('.ant-select-dropdown:visible')).toHaveCount(0, { timeout: 5_000 }).catch(() => {});
  }

  /**
   * Every subscriber currently offered by the (type-scoped) Subscriber
   * select, in dropdown order — used by fixture setup that needs to try
   * more than one candidate (see selectValidSubscriber()).
   * @returns {Promise<string[]>}
   */
  async listAvailableSubscribers() {
    await expect(this.subscriberSelect).not.toBeDisabled({ timeout: 10_000 });
    await this._clickRobust(this.subscriberSelect);
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    await expect(dropdown).toHaveCount(1, { timeout: 10_000 });
    const options = dropdown.locator('.ant-select-item-option');
    await options.first().waitFor({ state: 'visible', timeout: 10_000 }).catch(() => {});
    // The virtual list's own height/row measurement can still be settling
    // right after it mounts (confirmed live: a read taken immediately after
    // the first option becomes "visible" can still see zero rows, even
    // though the very same dropdown reads full content a moment later) —
    // poll briefly for a non-empty read instead of trusting the first one.
    let labels = [];
    for (let attempt = 0; attempt < 10; attempt++) {
      labels = (await options.allTextContents()).map((s) => s.trim());
      if (labels.length > 0) break;
      await this.page.waitForTimeout(200);
    }
    await this.page.keyboard.press('Escape');
    await expect(this.page.locator('.ant-select-dropdown:visible')).toHaveCount(0, { timeout: 5_000 }).catch(() => {});
    return labels;
  }

  /**
   * Selects the given subscriber and reports whether it was actually usable
   * — some subscribers with a compatible credential still can't be used to
   * create a connector because they have no SIEM configured (same
   * underlying issue as BUG-002). Confirmed live: right after picking such
   * a subscriber, the SIEM field renders "No SIEM configured for this
   * subscriber" and stays disabled — that's available immediately, unlike
   * the "This subscriber has no SIEM — a connector can't be created" form
   * error, which is a *post-submit* validation message and doesn't exist
   * yet at this point (confirmed live: checking for it here always reads
   * as "no error", even for a subscriber that later fails on submit).
   * @param {string} subscriberName
   * @returns {Promise<boolean>} true if this subscriber has a SIEM
   */
  async selectValidSubscriber(subscriberName) {
    await this.selectSubscriber(subscriberName);
    const noSiemText = this.modal.getByText(/No SIEM configured for this subscriber/i);
    const hasNoSiem = await noSiemText
      .waitFor({ state: 'visible', timeout: 5_000 })
      .then(() => true)
      .catch(() => false);
    return !hasNoSiem;
  }

  /**
   * Credential option label format: "{title} · {type_name} ({status})"
   * @param {string} credentialLabel
   */
  async selectCredential(credentialLabel) {
    await expect(this.credentialSelect).not.toBeDisabled({ timeout: 10_000 });
    await this.credentialSelect.click();
    await this.page
      .locator('.ant-select-dropdown:visible')
      .getByTitle(credentialLabel)
      .click();
  }

  /**
   * Picks whichever credential happens to be first in the (subscriber- and
   * type-scoped) dropdown, rather than a specific one by label. Used by
   * fixture setup that only needs *some* compatible credential to exist —
   * not a particular one.
   * @returns {Promise<string>} the exact label text that was picked
   */
  async selectFirstAvailableCredential() {
    await expect(this.credentialSelect).not.toBeDisabled({ timeout: 10_000 });
    await this.credentialSelect.click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    await expect(dropdown).toHaveCount(1, { timeout: 10_000 });
    const firstOption = dropdown.locator('.ant-select-item-option').first();
    await expect(firstOption).toBeVisible({ timeout: 10_000 });
    const label = ((await firstOption.textContent()) ?? '').trim();
    await firstOption.click();
    await expect(this.page.locator('.ant-select-dropdown:visible')).toHaveCount(0, { timeout: 5_000 }).catch(() => {});
    return label;
  }

  async getSiemValue() {
    return (
      (await this.siemFormItem
        .locator('.ant-select-selection-item')
        .textContent()) ?? ''
    );
  }

  // ── Edit mode ─────────────────────────────────────────────────────────────

  async getSubscriberAlertText() {
    return (await this.subscriberAlert.textContent()) ?? '';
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
    await expect(this.title).toHaveText('New Connector');
    await expect(this.okBtn).toHaveText('Create');
  }

  /** @param {string} [subscriberName] */
  async expectEditMode(subscriberName) {
    await expect(this.title).toHaveText('Edit Connector');
    await expect(this.okBtn).toHaveText('Save');
    if (subscriberName) {
      await expect(this.subscriberAlert).toContainText(subscriberName);
    }
  }

  async expectSiemAutoSelected() {
    await expect(
      this.siemFormItem.locator('.ant-select-selection-item'),
    ).not.toBeEmpty();
  }

  async expectSiemDisabled() {
    // siemSelect targets the underlying <input id="siem_id">, which carries
    // the `disabled` attribute directly rather than an ant-select-disabled
    // class (that class lives on the .ant-select wrapper, not this locator).
    await expect(this.siemSelect).toBeDisabled();
  }

  /** In edit mode, Subscriber is an Alert — no dropdown. */
  async expectSubscriberFieldHidden() {
    await expect(this.subscriberSelect).not.toBeVisible();
    await expect(this.subscriberAlert).toBeVisible();
  }

  async expectTypeFieldVisible() {
    await expect(this.typeSelect).toBeVisible();
  }

  async expectSubscriberFieldDisabled() {
    // subscriberSelect targets the underlying <input id="company_id">, which
    // carries the `disabled` attribute directly (the ant-select-disabled
    // class lives on the .ant-select wrapper, not this locator).
    await expect(this.subscriberSelect).toBeDisabled();
  }

  async expectFormValidationErrors() {
    await expect(
      this.modal.locator('.ant-form-item-explain-error').first(),
    ).toBeVisible();
  }
}

module.exports = { ConnectorModal };
