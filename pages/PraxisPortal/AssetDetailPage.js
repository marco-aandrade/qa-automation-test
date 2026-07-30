// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Asset Detail page (/assets/{id}).
 *
 * Actions: Back, Check Events (disabled unless the asset's type is one of
 * "Server" | "Network Appliance" | "Security Appliance" — tooltip explains
 * eligibility), Edit (present but hardcoded `disabled` — a known,
 * non-functional placeholder, not a bug to work around), Remove (Popconfirm,
 * same pattern as the list row action), Refresh. Below the header: a
 * Descriptions card plus a Tabs with a single "History" tab (status-
 * transition history) — there is no inline Events tab; Events is its own
 * route (/assets/{id}/events, see AssetEventsPage.js).
 *
 * Load-error behavior (inaccessible/out-of-scope asset) is NOT confirmed
 * live for this specific page — expectLoadError() assumes the same
 * app-wide `.ant-message-error` toast convention already confirmed for
 * Tickets (TicketDetailPage.js), since there is no dedicated 404 view
 * anywhere else in this app. Re-verify once a live out-of-scope asset id is
 * available.
 */
class AssetDetailPage {
  static URL = '/assets';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.descriptions = page.locator('.ant-descriptions');
    this.errorToast    = page.locator('.ant-message-error');

    // Icon-only buttons expose an accessible name that concatenates the
    // icon's aria-label with the visible text (e.g. "arrow-left Back",
    // "edit Edit") — confirmed live via the accessibility tree. Anchored
    // regexes (/^Back$/i, /^Edit$/i) never match that combined name, so
    // these use the same unanchored substring-match style already used for
    // Check Events / Refresh below.
    this.backBtn        = page.getByRole('button', { name: /Back/i });
    this.checkEventsBtn = page.getByRole('button', { name: /Check Events/i });
    this.editBtn        = page.getByRole('button', { name: /Edit/i });
    this.refreshBtn      = page.getByRole('button', { name: /Refresh/i });
    this.removeBtn = page
      .locator('button')
      .filter({ has: page.locator('[aria-label="delete"]') });

    this.historyTab = page.getByRole('tab', { name: /History/i });
  }

  // ── Navigation ──────────────────────────────────────────────────────────

  /** @param {string | number} id */
  async goto(id) {
    await this.page.goto(`${AssetDetailPage.URL}/${id}`);
  }

  async waitForLoaded() {
    await expect(this.descriptions).toBeVisible({ timeout: 15_000 });
  }

  async back() {
    await this.backBtn.click();
  }

  async refresh() {
    await this.refreshBtn.click();
  }

  // ── Events ──────────────────────────────────────────────────────────────

  async clickCheckEvents() {
    await this.checkEventsBtn.click();
    await this.page.waitForURL(/\/events$/);
  }

  // ── Remove ──────────────────────────────────────────────────────────────

  async clickRemove() {
    await this.removeBtn.click();
  }

  get removePopconfirm() {
    return this.page.locator('.ant-popconfirm, .ant-popover').filter({ hasText: /Remove/i });
  }

  async confirmRemove() {
    await this.removePopconfirm.locator('.ant-btn-primary').click();
  }

  async cancelRemove() {
    await this.removePopconfirm.locator('.ant-btn:not(.ant-btn-primary)').click();
  }

  // ── History tab ─────────────────────────────────────────────────────────

  async openHistoryTab() {
    await this.historyTab.click();
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectVisible() {
    await expect(this.descriptions).toBeVisible();
  }

  async expectCheckEventsEnabled() {
    await expect(this.checkEventsBtn).toBeEnabled();
  }

  async expectCheckEventsDisabled() {
    await expect(this.checkEventsBtn).toBeDisabled();
  }

  /** Documents the known placeholder — Edit is always disabled in this app. */
  async expectEditDisabled() {
    await expect(this.editBtn).toBeDisabled();
  }

  /**
   * No dedicated 404 view exists anywhere in this app (confirmed for
   * Tickets) — an inaccessible asset is assumed to surface the same
   * `.ant-message-error` toast convention. Unconfirmed for this specific
   * page; a real failure here is a useful signal that the assumption needs
   * updating, not a false negative to suppress.
   * @param {RegExp} [text]
   */
  async expectLoadError(text = /failed to load asset/i) {
    await expect(this.errorToast).toBeVisible();
    await expect(this.errorToast).toContainText(text);
  }
}

module.exports = { AssetDetailPage };
