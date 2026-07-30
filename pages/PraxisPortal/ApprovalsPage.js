// @ts-check
import { BasePage } from './BasePage.js';

/**
 * ApprovalsPage — /approvals
 * Approval center: list of pending approvals with approve / reject actions.
 * MSSP admins also see a per-tenant rollup panel.
 *
 * Selectors below are confirmed against frontend/app/approvals/page.tsx and
 * components/praxis/BlastRadiusCard.tsx. Notable differences from earlier
 * assumptions:
 *   - There is no "Approve All" bulk action, and no status/type filter
 *     Selects at all — the only toolbar control is a "Show all" / "Pending
 *     only" toggle button.
 *   - There's no separate "view details" button per row — a pending row is
 *     itself clickable and expands in place to reveal blast-radius detail.
 *   - The "N pending" count is plain page-header text, not a CSS class-based
 *     badge (the live badge is the nav item in AppShellPage.navApprovals).
 *   - Approve and Reject both open the same confirmation modal (with an
 *     always-optional note field) before actually deciding anything — a
 *     step the previous approveItem()/rejectItem() helpers skipped.
 */
export class ApprovalsPage extends BasePage {
  static URL = '/approvals';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()        { return this.page.getByText(/Approval Center/i); }
  get approvalRows()       { return this.page.locator('[data-testid^="approval-row-"]'); }
  get byTenantRollup()     { return this.page.getByTestId('approvals-by-tenant'); }
  get showAllToggleBtn()   { return this.page.getByRole('button', { name: /show all|pending only/i }); }
  // In-page counter, e.g. "3 pending · 5 total" — not a CSS "badge".
  get pendingCountText()   { return this.page.getByText(/\d+ pending · \d+ total/); }
  get emptyState()         { return this.page.getByText('No approval requests'); }

  // Blast-radius detail, rendered inline under a row once expanded.
  get blastRadiusCard()    { return this.page.getByTestId('blast-radius-card'); }
  get blastRadiusEmpty()   { return this.page.getByTestId('blast-radius-empty'); }

  // Decision modal — shared by both Approve and Reject, opens immediately on
  // clicking either row button. The note/reason field is always optional.
  get decisionModal()      { return this.page.locator('.ant-modal-content'); }
  get decisionNoteInput()  { return this.decisionModal.locator('textarea'); }
  get decisionConfirmBtn() { return this.decisionModal.getByRole('button', { name: /confirm/i }); }
  get decisionCancelBtn()  { return this.decisionModal.getByRole('button', { name: /cancel/i }); }

  // Per-row actions (pass the row locator returned by approvalRow(id))
  approvalRow(id)          { return this.page.getByTestId(`approval-row-${id}`); }
  approveBtn(row)          { return row.getByRole('button', { name: /approve/i }); }
  rejectBtn(row)           { return row.getByRole('button', { name: /reject/i }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(ApprovalsPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async toggleShowAll() {
    await this.showAllToggleBtn.click();
  }

  /** Expands a pending row in place to reveal its blast-radius detail. */
  async expandRow(row) {
    await row.click();
  }

  async cancelDecisionModal() {
    await this.decisionCancelBtn.click();
    await this.decisionModal.waitFor({ state: 'hidden' });
  }

  // NOTE: these two helpers actually submit a real decision against the
  // backend (approve/reject + execute or cancel the linked action) — never
  // call them from a test. Kept here, fixed for accuracy, for any future
  // controlled/synthetic-environment use.
  async approveItem(id, note = '') {
    const row = this.approvalRow(id);
    await this.approveBtn(row).click();
    await this.decisionModal.waitFor({ state: 'visible' });
    if (note) await this.decisionNoteInput.fill(note);
    await this.decisionConfirmBtn.click();
    await this.waitForSuccessToast();
  }

  async rejectItem(id, reason = '') {
    const row = this.approvalRow(id);
    await this.rejectBtn(row).click();
    await this.decisionModal.waitFor({ state: 'visible' });
    if (reason) await this.decisionNoteInput.fill(reason);
    await this.decisionConfirmBtn.click();
    await this.waitForSuccessToast();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectApprovalCenterVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectPendingApprovals() {
    await this.approvalRows.first().waitFor({ state: 'visible', timeout: 10_000 });
  }

  async expectTenantRollupVisible() {
    await this.byTenantRollup.waitFor({ state: 'visible' });
  }

  async expectTenantRollupContainsTotalPending() {
    await this.byTenantRollup.waitFor({ state: 'visible' });
    const text = await this.byTenantRollup.textContent();
    if (!text || !text.match(/total pending/i)) {
      throw new Error(`Expected "total pending" in tenant rollup but got: ${text}`);
    }
  }
}
