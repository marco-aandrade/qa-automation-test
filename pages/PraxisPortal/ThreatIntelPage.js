// @ts-check
import { BasePage } from './BasePage.js';

/**
 * ThreatIntelPage — /threat-intel ("Threat Intelligence")
 *
 * Confirmed live against frontend/app/threat-intel/page.tsx:
 *   - Rendered via the shared `<PageShell>` — no `<h1>`, title is a plain
 *     div ("Threat Intelligence"; distinct from the sidebar nav item
 *     "Threat Intel", so safe as a unique locator unlike Threat Hunting's).
 *   - The list is a hand-rolled CSS-grid of divs (`display:grid`,
 *     `gridTemplateColumns`), NOT an AntD `<Table>` — `.ant-table-row`
 *     matches nothing here. Rows have no distinguishing class/testid at
 *     all and no click handler (this list is entirely read-only, no
 *     per-item detail/enrichment view opens from here).
 *   - There is no "feed" concept in the UI (no `.feed-card`, no per-source
 *     VirusTotal/AbuseIPDB/Shodan/MISP list) — every row is one IOC record
 *     (type/value/verdict/confidence/MITRE/first+last seen), auto-extracted
 *     from detections. The Gherkin's "ThreatIntelFeed" (name/feed_type/
 *     ioc_count) has no UI equivalent; this IOC list is the closest
 *     UI-observable analog.
 *   - No confidence filter exists. The one real filter is a `type` Select
 *     (All types / IP Address / Domain / URL / SHA256 Hash / MD5 Hash /
 *     Email).
 *   - "Refresh" is a plain `<div onClick>` wrapping a `ReloadOutlined` icon
 *     — not a `<button>`, and has no explicit accessible name of its own;
 *     matched here via the icon's default AntD-injected `aria-label`.
 *   - No enrichment ("Enrich" action), no watchlist ("Add to watchlist"),
 *     and no fleet-wide view are reachable from this page at all — those
 *     all live in components/investigation/EntityDetailPanel.tsx, which is
 *     only opened from the EntityGraph inside Case Cinema's Graph tab (a
 *     different, out-of-scope page), and in the Dashboard's
 *     TenantPulseZone "fleet-intel" badge, respectively. See
 *     hunting-and-threat-intel.spec.js for the corresponding documented
 *     `test.skip()`s.
 */
export class ThreatIntelPage extends BasePage {
  static URL = '/threat-intel';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()     { return this.page.getByText('Threat Intelligence', { exact: true }); }
  get searchInput()     { return this.page.getByPlaceholder('Search IOCs...'); }
  get typeFilter()      { return this.page.locator('.ant-select').first(); }
  get refreshButton()   { return this.page.locator('[aria-label="reload"]'); }
  get noResultsMessage(){ return this.page.getByText('No threat intelligence data yet'); }
  // One verdict badge per row — the most reliable proxy for row count given
  // the list has no row-level class/testid (see file header comment).
  get verdictBadges()   { return this.page.locator('span').filter({ hasText: /^(malicious|suspicious|benign|unknown)$/i }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(ThreatIntelPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async search(query) {
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(400);
  }

  async clearSearch() {
    await this.searchInput.fill('');
    await this.page.waitForTimeout(400);
  }

  async filterByType(label) {
    await this.typeFilter.click();
    await this.page.getByText(label, { exact: true }).click();
  }

  async refresh() {
    await this.refreshButton.click();
  }

  async getRowCount() {
    return this.verdictBadges.count();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectThreatIntelPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectNoResults() {
    await this.noResultsMessage.waitFor({ state: 'visible' });
  }
}
