// @ts-check
import { BasePage } from './BasePage.js';

/**
 * InternalNotesPage — /admin/internal-notes ("SOC Guidance Notes")
 *
 * New page object, built from a full read of
 * frontend/app/admin/internal-notes/page.tsx (component
 * `SocGuidanceNotesPage`, backed by GET/POST/PATCH/DELETE
 * /api/v1/cases/admin/soc-guidance-notes). Pre-written guidance shown in
 * the right panel of every case, SOC-internal only.
 *
 * Real DOM, following the exact style of BasePage.js / CompliancePage.js —
 * no invented classes or testids:
 *   - Unlike most other Insights/Admin pages checked in this batch, this
 *     ONE genuinely has a real `<h1>SOC Guidance Notes</h1>` — confirmed
 *     directly in the JSX, so getByRole('heading', { level: 1 }) is
 *     correct here (don't copy this assumption to sibling pages).
 *   - "New Note" / per-note Edit / Delete / pin-toggle controls are only
 *     rendered when `canEdit` is true — gated client-side on
 *     `currentUser.node_scope === "platform" || "organization"` from
 *     GET /api/v1/auth/me. This is a real role-based control, distinct
 *     from Vijilan/Partner alone — assert its presence/absence rather than
 *     assuming a fixed mapping to either PRAXIS_ROLES entry.
 *   - Creating/editing a note (Modal, POST/PATCH) and deleting one
 *     (Popconfirm, DELETE) are all real, consequential mutations of a
 *     shared cross-tenant document — every test here opens, asserts, and
 *     cancels, never actually saves/deletes/toggles a pin on a real note.
 *   - Search input placeholder uses a real ellipsis character "…", not
 *     three literal dots — copied verbatim from the JSX.
 */
export class InternalNotesPage extends BasePage {
  static URL = '/admin/internal-notes';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()    { return this.page.getByRole('heading', { level: 1, name: 'SOC Guidance Notes' }); }
  get subtitleText()   { return this.page.getByText('Pre-written guidance visible in the right panel of every case — SOC only'); }
  get adminHubLink()   { return this.page.getByRole('link', { name: /Admin Hub/i }); }

  get searchInput()    { return this.page.getByPlaceholder('Search notes…'); }
  get refreshButton()  { return this.page.getByRole('button', { name: 'Refresh' }); }
  get newNoteButton()  { return this.page.getByRole('button', { name: 'New Note' }); }

  get emptyStateMessage() { return this.page.getByText(/No guidance notes yet\.|No notes match your search\./); }
  get noteCards()      { return this.page.locator('div').filter({ has: this.page.locator('p') }).filter({ hasText: /./ }); }
  noteByTitle(title)   { return this.page.locator('span', { hasText: title }).first(); }
  get pinnedTags()     { return this.page.locator('.ant-tag', { hasText: 'Pinned' }); }

  editButtonForNote(title) {
    return this.page.locator('div', { has: this.page.locator('span', { hasText: title }) })
      .first()
      .getByRole('button')
      .filter({ has: this.page.locator('.anticon-edit') });
  }

  deleteButtonForNote(title) {
    return this.page.locator('div', { has: this.page.locator('span', { hasText: title }) })
      .first()
      .getByRole('button')
      .filter({ has: this.page.locator('.anticon-delete') });
  }

  get deleteNotePopconfirm() {
    return this.page.locator('.ant-popconfirm, .ant-popover').filter({ hasText: 'Delete this guidance note?' });
  }

  // Create/Edit modal.
  get noteModal()          { return this.page.locator('.ant-modal-content'); }
  get noteTitleInput()     { return this.noteModal.getByPlaceholder('e.g. Check for lateral movement indicators'); }
  get noteContentInput()   { return this.noteModal.getByPlaceholder('Write guidance for SOC analysts…'); }
  get pinToTopSwitch()     { return this.noteModal.locator('.ant-switch'); }
  get noteModalSaveButton()   { return this.noteModal.getByRole('button', { name: /Create note|Save changes/ }); }
  get noteModalCancelButton() { return this.noteModal.getByRole('button', { name: 'Cancel' }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(InternalNotesPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async search(term) {
    await this.searchInput.fill(term);
  }

  async clearSearch() {
    await this.searchInput.fill('');
  }

  async openNewNoteModal() {
    await this.newNoteButton.click();
    await this.noteModal.waitFor({ state: 'visible' });
  }

  async cancelNoteModal() {
    await this.noteModalCancelButton.click();
    await this.noteModal.waitFor({ state: 'hidden' });
  }

  async openDeleteConfirm(title) {
    await this.deleteButtonForNote(title).click();
    await this.deleteNotePopconfirm.waitFor({ state: 'visible' });
  }

  async cancelDelete() {
    await this.deleteNotePopconfirm.locator('.ant-btn:not(.ant-btn-primary):not(.ant-btn-dangerous)').click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectInternalNotesPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }
}
