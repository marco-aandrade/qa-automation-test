// @ts-check
import { BasePage } from './BasePage.js';

/**
 * EntitiesPage — /entities ("Entity Registry")
 *
 * Confirmed live against frontend/app/entities/page.tsx:
 *   - No `<h1>` anywhere — header is a plain div, text "Entity Registry"
 *     (distinct from the sidebar nav item "Entities", so this text IS safe
 *     to use as a unique page-load signal, unlike Threat Hunting's).
 *   - The type filter is an AntD `Tabs` strip (`role="tab"` per option,
 *     labelled "All (n)" / "IP Addresses (n)" / etc. with live counts) —
 *     NOT an `.ant-select`.
 *   - The table IS a real AntD `<Table>` (`.ant-table-row` is correct here).
 *   - There is no graph view, no "EntityDetailPanel"/"RiskRing"/"EntityPill"
 *     anywhere on this page at all — those all belong to a *different*
 *     component (components/investigation/EntityDetailPanel.tsx, opened
 *     from the EntityGraph inside Case Cinema's Graph tab), not this page.
 *     Removed rather than left as invented dead selectors.
 *   - Each row's "Detail" button (not a row click — rows have no onClick)
 *     opens a plain AntD `<Modal>` with stats + a "Related Detections"
 *     list. No threat-intel/watchlist/correlation data anywhere in it.
 */
export class EntitiesPage extends BasePage {
  static URL = '/entities';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()    { return this.page.getByText('Entity Registry', { exact: true }); }
  get searchInput()    { return this.page.getByPlaceholder('Search entity value...'); }
  get typeTabs()       { return this.page.locator('.ant-tabs-tab'); }
  get entityRows()     { return this.page.locator('.ant-table-tbody .ant-table-row'); }
  get noResultsMessage() { return this.page.getByText('No entities found'); }
  get detailModal()    { return this.page.locator('.ant-modal-content'); }
  get relatedDetectionsHeading() { return this.page.getByText('Related Detections', { exact: true }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(EntitiesPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async search(term) {
    await this.searchInput.fill(term);
    await this.page.waitForTimeout(300);
  }

  async clearSearch() {
    await this.searchInput.fill('');
    await this.page.waitForTimeout(300);
  }

  /** `label` is the tab's visible prefix, e.g. "IP Addresses" — the live count suffix ("(12)") is matched loosely. */
  async filterByType(label) {
    await this.page.getByRole('tab', { name: new RegExp(`^${label}\\b`, 'i') }).click();
  }

  async getRowCount() {
    return this.entityRows.count();
  }

  /** Opens the entity detail modal via the row's "Detail" action button (not a row click — rows have no click handler). */
  async openEntityDetail(value) {
    const row = this.page.locator('.ant-table-row').filter({ hasText: value });
    await row.getByRole('button', { name: /detail/i }).click();
    await this.detailModal.waitFor({ state: 'visible' });
  }

  async closeDetailModal() {
    await this.page.locator('.ant-modal-close').click();
    await this.detailModal.waitFor({ state: 'hidden' });
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectEntitiesPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectNoResults() {
    await this.noResultsMessage.waitFor({ state: 'visible' });
  }

  async expectRowVisible(value) {
    await this.page.locator('.ant-table-row').filter({ hasText: value }).first().waitFor({ state: 'visible' });
  }
}
