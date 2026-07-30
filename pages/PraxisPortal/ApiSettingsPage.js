// @ts-check
import { BasePage } from './BasePage.js';

/**
 * ApiSettingsPage — /api-settings
 *
 * Cross-checked against the live frontend (app/api-settings/page.tsx).
 * IMPORTANT mismatch against the task's assumption of "Vijilan-only" access:
 * this page is NOT gated to the Vijilan tier at all (confirmed: AuthGuard
 * only front-gates `/admin`, `/hunting`, `/agents` — `/api-settings` isn't
 * in that list, and the page component itself never redirects). Every
 * authenticated user can load it:
 *   - A Partner/Customer-tier user's own partner is resolved automatically
 *     server-side — no partner picker shown, settings load immediately.
 *   - A Vijilan-tier user instead sees an extra "Partner" `<Select>` (must
 *     choose a partner before any settings load) — this is the only
 *     tier-conditional UI difference (`classifyTier(...) === "vijilan"`).
 *
 * Page title ("API Settings") is a plain styled `<div>` (PageShell), not a
 * heading element.
 *
 * Both "Generate API token" (first-time, no existing key) and "Generate new
 * token" (regeneration) mutate a partner's real shared API key used for
 * every one of that partner's Portal-bridge integrations. Regeneration is
 * behind a Popconfirm ("Regenerate API token?") that this suite opens and
 * cancels; first-time generation has NO confirmation step at all (fires
 * immediately on click) and is therefore only ever asserted visible, never
 * clicked, matching the "fires immediately, assert-only" convention used
 * for Cases' bulk Assign/Resolve buttons elsewhere in this suite.
 */
export class ApiSettingsPage extends BasePage {
  static URL = '/api-settings';

  constructor(page) {
    super(page);
  }

  // ── Page chrome ──────────────────────────────────────────────────────────

  get pageTitle() { return this.page.getByText('API Settings', { exact: true }); }

  // ── Vijilan-only partner picker ───────────────────────────────────────────

  get partnerSelector() { return this.page.locator('.ant-select').filter({ hasText: 'Select a partner' }); }
  get selectPartnerPrompt() { return this.page.getByText('Select a partner to view its API key', { exact: true }); }

  // ── Settings card ─────────────────────────────────────────────────────────

  get sharedKeyCardTitle()   { return this.page.getByText(/^Shared Key —/); }
  get rotateWarningAlert()   { return this.page.getByText('Regenerating rotates the key', { exact: true }); }
  get sharedKeyTextarea()    { return this.page.locator('textarea[readonly]'); }
  get copyButton()           { return this.page.getByRole('button', { name: /^copy$/i }); }

  // Existing-key state.
  get generateNewTokenButton() { return this.page.getByRole('button', { name: /generate new token/i }); }
  get regeneratePopconfirm()   { return this.page.locator('.ant-popover, .ant-popconfirm').filter({ hasText: /regenerate api token/i }); }

  // No-key-yet state.
  get noKeyMessage()           { return this.page.getByText('No API key has been generated for this partner yet.', { exact: true }); }
  get generateApiTokenButton() { return this.page.getByRole('button', { name: /^generate api token$/i }); }

  get noSettingsMessage()      { return this.page.getByText('No API settings available', { exact: true }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(ApiSettingsPage.URL);
    await this.pageTitle.waitFor({ state: 'visible' });
  }

  async selectPartner(nameFragment) {
    await this.partnerSelector.click();
    await this.page.locator('.ant-select-dropdown:visible').getByText(new RegExp(nameFragment, 'i')).first().click();
  }

  /** Picks whichever partner the live dropdown lists first — no fixture data required. */
  async selectFirstPartner() {
    await this.partnerSelector.click();
    const firstOption = this.page.locator('.ant-select-dropdown:visible .ant-select-item-option').first();
    await firstOption.waitFor({ state: 'visible', timeout: 10_000 });
    await firstOption.click();
  }

  async getPartnerOptionCount() {
    await this.partnerSelector.click();
    const count = await this.page.locator('.ant-select-dropdown:visible .ant-select-item-option').count();
    await this.page.keyboard.press('Escape');
    return count;
  }

  /** Opens the regenerate Popconfirm — never confirms it. */
  async openRegenerateConfirm() {
    await this.generateNewTokenButton.click();
    await this.regeneratePopconfirm.waitFor({ state: 'visible' });
  }

  async cancelRegenerate() {
    await this.regeneratePopconfirm.getByRole('button', { name: /^cancel$/i }).click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectPageVisible() {
    await this.pageTitle.waitFor({ state: 'visible' });
  }
}
