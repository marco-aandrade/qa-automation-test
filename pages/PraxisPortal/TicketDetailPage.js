// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Ticket Detail page (/tickets/{id}).
 *
 * Mirrors docs/features/ui/Praxis/tickets.feature:
 *   - header actions: bookmark, start-investigation, convert-to-incident,
 *     escalate, set-resolution — all confirmed button labels. Convert to
 *     Incident/Escalate render disabled for the whole lifecycle of an
 *     "Incident"-type ticket (confirmed live across Closed/Open/In Progress
 *     on ticket #1103021) — they appear to be Alert-type-only actions, not
 *     status-gated the way Start Investigation/Reopen are.
 *   - tabs: Notes, Detections, Attachments (Ant Tabs — only the active
 *     tabpanel is rendered with role="tabpanel" at a time)
 *   - access errors: the app has no dedicated 404/not-found view for an
 *     inaccessible ticket, AND (confirmed live, see 03-bug-reports.md) it
 *     never surfaces the .ant-message-error toast either — the
 *     GET /api/v1/portal/tickets?id=... lookup returns HTTP 200 with an
 *     empty result set for both a nonexistent id and an out-of-tenant id, so
 *     the frontend has no error signal at all and just renders the page
 *     shell with placeholder values ("—", "Unknown", "#undefined").
 *     expectLoadError() documents the intended behavior per the Gherkin;
 *     it currently never passes against the live app — that's the bug, not
 *     the assertion.
 *
 * Note: there is no "Assign" action in this UI (confirmed absent from the
 * rendered page) even though the Gherkin documents an assign API endpoint —
 * that endpoint isn't exposed on this screen, so no assignTo() is provided.
 *
 * IMPORTANT (confirmed live, see 03-bug-reports.md): "Set Resolution" is a
 * classification dropdown (Malicious/Benign/False Positive/Not
 * Applicable/Unknown) — not a free-text "resolution note", and submitting
 * it does NOT transition ticket status to "Resolved". There is also no
 * discoverable way back to "Open" from "In Progress" (Reopen only renders
 * for "Closed" tickets) — once a ticket starts investigation it can get
 * stuck. Keep this in mind before reusing a shared fixture ticket across
 * runs.
 */
class TicketDetailPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    // The title ("Ticket #123") is a styled <div>, not a semantic heading.
    this.heading        = page.getByText(/^Ticket #/).first();
    // The ticket's info card is the `.ant-card-body` that also contains the
    // Partner/Company/Team `.ant-descriptions` table — this scoping is
    // required because a bare `.ant-tag` locator (confirmed live) matches the
    // tenant-selector badge in the *page header* first (e.g. "AcmeCorp -
    // Production", rendered before `<main>` in DOM order), not the ticket's
    // own Severity/Status/Type/Scope/Resolution tag row. Within that scoped
    // row the tags are always Severity(0), Status(1), Type(2), Scope(3),
    // Resolution(4) (confirmed live).
    this.ticketInfoCard = page.locator('.ant-card-body').filter({ has: page.locator('.ant-descriptions') });
    this.statusTag       = this.ticketInfoCard.locator('.ant-tag').nth(1);
    this.errorToast      = page.locator('.ant-message-error');

    // Header actions (confirmed button labels)
    this.bookmarkBtn            = page.getByRole('button', { name: 'Bookmark' });
    this.refreshBtn             = page.getByRole('button', { name: 'Refresh' });
    this.backBtn                = page.getByRole('button', { name: 'Back' });
    this.startInvestigationBtn  = page.getByRole('button', { name: 'Start Investigation' });
    this.convertToIncidentBtn   = page.getByRole('button', { name: 'Convert to Incident' });
    this.escalateBtn            = page.getByRole('button', { name: 'Escalate' });
    this.setResolutionBtn       = page.getByRole('button', { name: 'Set Resolution' });
    // Not confirmed live (only ever seen on a non-Resolved/undefined-status ticket) — best effort.
    this.reopenBtn              = page.getByRole('button', { name: /reopen/i });

    // Generic action modal (escalate / set-resolution) — best effort, unverified live.
    this.modal           = page.locator('.ant-modal');
    this.modalOkBtn       = this.modal.locator('.ant-modal-footer .ant-btn-primary');
    this.modalCancelBtn  = this.modal.locator('.ant-modal-footer .ant-btn:not(.ant-btn-primary)');

    // Tabs (confirmed: role="tab" / role="tabpanel", ids rc-tabs-0-tab-*)
    this.tabNotes       = page.getByRole('tab', { name: 'Notes' });
    this.tabDetections  = page.getByRole('tab', { name: 'Detections' });
    this.tabAttachments = page.getByRole('tab', { name: 'Attachments' });
    // Only the active tab's panel is exposed with role="tabpanel" at a time.
    this.activeTabPanel = page.getByRole('tabpanel');

    // Notes (re-confirmed live via DOM dump — the placeholder text had
    // drifted from what's actually rendered, which was causing addNote()'s
    // .fill() to time out looking for a placeholder that no longer exists)
    this.noteInput   = page.getByPlaceholder('Add an internal note (scope follows the selected team)');
    this.addNoteBtn  = page.getByRole('button', { name: 'Add note' });
    // Confirmed live: each note renders as its own `.ant-card.ant-card-small`
    // (not an Ant List item, and no class containing "note-item" — the
    // previous locator never matched anything real).
    this.noteItems   = this.activeTabPanel.locator('.ant-card-small');

    // Detections tab — not confirmed live. Best effort.
    this.detectionRows = this.activeTabPanel.locator('.ant-table-row, [class*="detection-item" i]');

    // Attachments — confirmed live: each uploaded file renders as a link with
    // a paper-clip icon (e.g. "Attachment #231") inside a plain
    // `.ant-space-item`, not an Ant List item / "attachment-item"-classed
    // element — the previous locator never matched anything real. Note the
    // rendered label is a generated "Attachment #<id>", not the original
    // filename (see 03-bug-reports.md).
    // The Notes tab also renders its own hidden `input[type="file"]` (for
    // note attachments) that stays mounted even while the Attachments tab is
    // active (confirmed live: Ant Tabs keeps inactive panes in the DOM here
    // rather than unmounting them) — a page-global `input[type="file"]`
    // locator matches both and throws a strict-mode violation. Scope to the
    // active tabpanel so only the Attachments tab's own input matches.
    this.attachmentUploadInput = this.activeTabPanel.locator('input[type="file"]');
    this.attachmentItems        = this.activeTabPanel.locator('.ant-space-item:has(.anticon-paper-clip)');
  }

  // ── Navigation ──────────────────────────────────────────────────────────

  /** @param {string|number} id */
  async goto(id) {
    await this.page.goto(`/tickets/${id}`);
  }

  async waitForLoaded() {
    await expect(this.heading).toBeVisible();
  }

  // ── Tabs ────────────────────────────────────────────────────────────────

  async openNotesTab() {
    await this.tabNotes.click();
    await expect(this.activeTabPanel).toHaveAttribute('id', /panel-notes/);
  }

  async openDetectionsTab() {
    await this.tabDetections.click();
    await expect(this.activeTabPanel).toHaveAttribute('id', /panel-detections/);
  }

  async openAttachmentsTab() {
    await this.tabAttachments.click();
    await expect(this.activeTabPanel).toHaveAttribute('id', /panel-attachments/);
  }

  // ── Header actions ──────────────────────────────────────────────────────

  async toggleBookmark() {
    await this.bookmarkBtn.click();
  }

  async convertToIncident() {
    await this.convertToIncidentBtn.click();
    await expect(this.modal).toBeVisible();
    await this.modalOkBtn.click();
    await expect(this.modal).not.toBeVisible();
  }

  async startInvestigation() {
    await this.startInvestigationBtn.click();
  }

  async reopen() {
    // Confirmed live: unlike Convert to Incident/Escalate/Set Resolution
    // (which open an .ant-modal), Reopen opens an Ant "Popconfirm"
    // (.ant-popover, "Reopen ticket?") that must be explicitly confirmed —
    // clicking the button alone (the previous implementation) never sends
    // the PATCH .../reopen request, so the ticket silently stays in its
    // prior status.
    await this.reopenBtn.click();
    const popover = this.page.locator('.ant-popover');
    await expect(popover).toBeVisible();
    await popover.getByRole('button', { name: 'OK' }).click();
    await expect(popover).not.toBeVisible();
  }

  /** @param {string} [reason] */
  async escalate(reason = '') {
    await this.escalateBtn.click();
    await expect(this.modal).toBeVisible();
    if (reason) {
      await this.modal.getByLabel(/reason|justification/i).fill(reason);
    }
    await this.modalOkBtn.click();
    await expect(this.modal).not.toBeVisible();
  }

  /**
   * Confirmed live: "Set Resolution" is NOT a free-text note field — it's an
   * Ant Select classification dropdown (options: Malicious, Benign, False
   * Positive, Not Applicable, Unknown) that always has a value pre-selected,
   * defaulting to whichever classification was last set. There is no
   * fillable "resolution note" field for this modal to `.fill()` (the
   * previous implementation timed out trying to `.fill()` a combobox).
   * IMPORTANT (see 03-bug-reports.md): confirmed live that submitting this
   * modal does NOT transition the ticket's status to "Resolved" — it only
   * tags the classification. `expectStatus('Resolved')` after this call
   * will fail against the current app; that is a real app-behavior gap,
   * not a selector problem.
   * @param {'Malicious'|'Benign'|'False Positive'|'Not Applicable'|'Unknown'} classification
   */
  async closeWithResolution(classification) {
    await this.setResolutionBtn.click();
    await expect(this.modal).toBeVisible();
    await this.modal.locator('.ant-select').click();
    await this.page.locator('.ant-select-dropdown:visible .ant-select-item-option', { hasText: classification }).click();
    await this.modalOkBtn.click();
    await expect(this.modal).not.toBeVisible();
  }

  /**
   * Opens the Set Resolution modal and submits without changing the
   * classification dropdown. Confirmed live: the dropdown always has a
   * value pre-selected (never empty), so this reaches the same end state as
   * `closeWithResolution()` with whatever classification was already set —
   * see 03-bug-reports.md, there is no reachable "blank resolution" state
   * to validate against.
   */
  async submitCloseWithoutResolution() {
    await this.setResolutionBtn.click();
    await expect(this.modal).toBeVisible();
    await this.modalOkBtn.click();
  }

  async cancelModal() {
    await this.modalCancelBtn.click();
    await expect(this.modal).not.toBeVisible();
  }

  // ── Notes ───────────────────────────────────────────────────────────────

  /** @param {string} content */
  async addNote(content) {
    await this.noteInput.fill(content);
    await this.addNoteBtn.click();
  }

  /** Clicks Add Note without filling the textbox first. */
  async submitEmptyNote() {
    await this.addNoteBtn.click();
  }

  async getNoteCount() {
    return this.noteItems.count();
  }

  // ── Attachments ─────────────────────────────────────────────────────────

  /** @param {string} filePath */
  async uploadAttachment(filePath) {
    await this.attachmentUploadInput.setInputFiles(filePath);
  }

  async getAttachmentCount() {
    return this.attachmentItems.count();
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectVisible() {
    await expect(this.heading).toBeVisible();
  }

  /**
   * There is no dedicated 404/not-found view in this app — an inaccessible
   * ticket surfaces as an error toast over the (placeholder-filled) page shell.
   * @param {string|RegExp} text
   */
  async expectLoadError(text = /failed to load ticket/i) {
    await expect(this.errorToast).toBeVisible();
    await expect(this.errorToast).toContainText(text);
  }

  /** @param {string} status */
  async expectStatus(status) {
    await expect(this.statusTag).toContainText(status);
  }

  /** @param {string|RegExp} text */
  async expectValidationError(text = /required|cannot be empty/i) {
    await expect(this.page.getByText(text).first()).toBeVisible();
  }
}

module.exports = { TicketDetailPage };
