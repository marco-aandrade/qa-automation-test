// @ts-check
import { BasePage } from './BasePage.js';

/**
 * ThreatHuntingPage — /hunting
 *
 * Manual IOC/entity search + saved campaigns, an "Autonomous Hunts" tab, and
 * a "Scheduled" tab — all switched via a single AntD `Segmented` control
 * (frontend/app/hunting/page.tsx), NOT AntD Tabs and NOT a `role="tab"`
 * widget. There is no dedicated heading element (no `<h1>` anywhere on this
 * page) and the page's own "Threat Hunting" header text is a plain
 * `fontWeight:700` div — it is NOT unique on the page, because the sidebar
 * nav item is *also* literally "Threat Hunting" (see AppShellPage.navThreatHunting,
 * `role="menuitem"`). Using a text locator for "Threat Hunting" would hit
 * both and violate Playwright's strict mode, so page-load detection instead
 * keys off the unique subtitle text under the header.
 *
 * Also confirmed against the live component:
 *   - The manual search box is a plain AntD `<Input>` (not a textarea), no
 *     "hunt-workspace"/"hunt-query" classes anywhere.
 *   - The "Hunt" button is a native `<button>` with visible text "Hunt"
 *     (not "Run Hunt"/"Search"). Clicking it is a pure client-side filter
 *     over already-fetched incidents (no `/start` or `/hits` endpoint call
 *     anywhere in this file) — safe to actually click in tests.
 *   - "Starting" a saved campaign (POST .../hunting-campaigns/:id/start) and
 *     viewing recorded "hits" (GET .../hunting-campaigns/:id/hits) have NO
 *     UI trigger anywhere in this component — backend-only in this build.
 *   - The "Scheduled" tab has NO "New Schedule" button/modal — scheduling is
 *     an always-visible inline form (campaign Select + cron Select + a
 *     "Schedule" button that submits immediately, no confirmation step at
 *     all). Rows have no `.ant-table-row`/etc. — they're CSS-grid divs, each
 *     with a "Pause"/"Resume" button (immediate, no confirm) and a "Delete"
 *     button (immediate, no confirm).
 *   - MITRE technique list/results panels have no distinguishing classNames
 *     ("mitre-sidebar", "hunt-results", etc. don't exist) — kept as
 *     text-anchored locators instead.
 */
export class ThreatHuntingPage extends BasePage {
  static URL = '/hunting';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  // Unique page-load signal — see file header comment on why this isn't the
  // (ambiguous) "Threat Hunting" header text.
  get pageSubtitle()           { return this.page.getByText(/Proactive IOC search/i); }

  // Tabs — really a Segmented control; matched by option label text.
  get manualHuntsTab()         { return this.page.getByText('Manual Hunts', { exact: true }); }
  get autonomousHuntsTabControl() { return this.page.getByText('Autonomous Hunts', { exact: true }); }
  get scheduledHuntsTab()      { return this.page.getByText('Scheduled', { exact: true }); }

  // Manual hunts — search + save-as-campaign
  get huntQueryInput()         { return this.page.getByPlaceholder(/KQL:/i); }
  get runHuntButton()          { return this.page.getByRole('button', { name: 'Hunt', exact: true }); }
  get saveHuntButton()         { return this.page.getByRole('button', { name: /save/i }); }
  get huntResultsHeading()     { return this.page.getByText('Hunt Results', { exact: true }); }
  get noHuntResultsMessage()   { return this.page.getByText('No hunt results found'); }
  get savedCampaignsHeading()  { return this.page.getByText('Saved Hunt Campaigns', { exact: true }); }
  get mitrePanelHeading()      { return this.page.getByText('MITRE ATT&CK Techniques', { exact: true }); }

  // Autonomous hunts
  get triggerAutonomousHunt()  { return this.page.getByTestId('trigger-autonomous-hunt'); }
  get autonomousHuntsPanel()   { return this.page.getByTestId('autonomous-hunts-tab'); }
  get autonomousHuntCards()    { return this.page.getByTestId('autonomous-hunt-card'); }

  // Scheduled hunts — inline form, no modal (see file header comment)
  get scheduleCampaignSelect() { return this.page.locator('.ant-select').filter({ hasText: 'Pick a campaign' }); }
  get scheduleCronSelect()     { return this.page.locator('.ant-select').filter({ hasText: /Every 15 min|Every 30 min|Hourly|Daily/ }); }
  get scheduleSubmitButton()   { return this.page.getByRole('button', { name: 'Schedule', exact: true }); }
  get scheduleRunDueButton()   { return this.page.getByRole('button', { name: 'Run due now', exact: true }); }
  get scheduleNoRowsMessage()  { return this.page.getByText('No schedules yet.'); }
  // 1:1 with schedule rows — each row has exactly one capitalized "Delete"
  // button (the campaign-card delete icon has no accessible text, only a
  // lowercase icon aria-label, so exact:true keeps these from colliding).
  get scheduleDeleteButtons()  { return this.page.getByRole('button', { name: 'Delete', exact: true }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(ThreatHuntingPage.URL);
    await this.pageSubtitle.waitFor({ state: 'visible' });
  }

  async switchToManualTab() {
    await this.manualHuntsTab.click();
  }

  async switchToAutonomousTab() {
    await this.autonomousHuntsTabControl.click();
  }

  async switchToScheduledTab() {
    await this.scheduledHuntsTab.click();
  }

  async runHunt(query) {
    await this.huntQueryInput.fill(query);
    await this.runHuntButton.click();
  }

  /** Saves the current search-box contents as a named campaign (real, low-cost mutation — see file header). */
  async saveCurrentSearchAsCampaign() {
    await this.saveHuntButton.click();
  }

  /**
   * Deletes a saved (DB-backed) campaign card by its exact visible name.
   * No confirmation dialog exists (single click, immediate DELETE call) —
   * climbs to the nearest ancestor `<div>` that also contains the delete
   * icon button, since the name and the button are siblings-of-a-sibling,
   * not directly nested.
   */
  async deleteCampaignByName(name) {
    const label = this.page.getByText(name, { exact: true });
    const cardRow = label.locator('xpath=ancestor::div[.//button][1]');
    await cardRow.getByRole('button').click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectHuntingPageVisible() {
    await this.pageSubtitle.waitFor({ state: 'visible' });
  }
}
