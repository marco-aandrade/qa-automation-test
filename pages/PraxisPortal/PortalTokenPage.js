// @ts-check
import { BasePage } from './BasePage.js';

/**
 * PortalTokenPage — /portal/{token}
 *
 * Public, token-gated external escalation portal (app/portal/[token]/
 * page.tsx) — no Praxis login of any kind (confirmed in AuthGuard.tsx:
 * `/portal` is in PUBLIC_PREFIXES, so it's never redirected to /login).
 * Backed entirely by `GET/POST /api/v1/portal/{token}[/comment|/decide]`
 * with no Authorization header at all.
 *
 * IMPORTANT — this page is NOT the "detections and tickets" dashboard the
 * Gherkin doc (onboarding_and_portal.feature) describes, and it is NOT
 * strictly read-only either — both are real mismatches against the doc,
 * confirmed directly against the source rather than assumed:
 *   - The payload is a single Case Cinema summary (case_key/title/status/
 *     priority/ai_summary/tags) plus the viewer's own contact identity —
 *     there is no detections list, no tickets list, nothing tenant-wide.
 *   - A public "Post comment" control is always rendered and IS an
 *     intentional write path for any holder of a valid token (external
 *     contacts are meant to be able to add context) — POSTs
 *     `/portal/{token}/comment`. It is NOT a bug that this exists; the
 *     Gherkin's blanket "read-only for customers" framing doesn't hold for
 *     this specific control.
 *   - Approve/Reject buttons additionally render when `viewer.can_approve`
 *     is true — these fire immediately on click with NO confirmation step
 *     (a Popconfirm-less pair, same "fires immediately" shape as Cases'
 *     bulk Assign/Resolve buttons) and record a real approval decision.
 *   - What IS genuinely true and read-only: there is no control anywhere on
 *     this page to edit/delete the case itself (no edit icon on the title/
 *     status/priority tags, no delete button) — that part of "read-only for
 *     customers" holds.
 *   - The invalid/expired/revoked-token error state renders as an Alert
 *     titled "Link unavailable" with description "This portal link is
 *     invalid, expired or revoked." — NOT the Gherkin's literal "Session
 *     expired or invalid link" copy.
 */
export class PortalTokenPage extends BasePage {
  static URL = '/portal/{token}';

  constructor(page) {
    super(page);
  }

  // ── Case summary ─────────────────────────────────────────────────────────

  get brandLabel()      { return this.page.getByText('Praxis SOC · External case portal', { exact: true }); }
  get caseTags()         { return this.page.locator('.ant-tag'); }
  get noAiSummaryMessage() { return this.page.getByText('No AI summary available.', { exact: true }); }
  get viewerLine()       { return this.page.getByText(/^Viewing as/i); }

  // ── Comment (always available to any valid-token viewer) ─────────────────

  get commentTextarea()   { return this.page.getByPlaceholder('Add a note for the SOC team…'); }
  get postCommentButton() { return this.page.getByRole('button', { name: /^post comment$/i }); }

  // ── Approve / Reject (only rendered when viewer.can_approve) ─────────────

  get approveButton() { return this.page.getByRole('button', { name: /^approve$/i }); }
  get rejectButton()  { return this.page.getByRole('button', { name: /^reject$/i }); }

  // ── Error / loading states ────────────────────────────────────────────────

  get spinner()             { return this.page.locator('.ant-spin'); }
  get linkUnavailableAlert() { return this.page.locator('.ant-alert-error').filter({ hasText: 'Link unavailable' }); }
  get linkUnavailableDescription() { return this.page.getByText(/invalid, expired or revoked/i); }

  // ── Actions ──────────────────────────────────────────────────────────────

  /**
   * Navigates by absolute URL (`${BASE_URL}/portal/{token}`) rather than a
   * relative path — this page is reached via a plain, un-authenticated
   * `page` fixture with no `baseURL` context option set (playwright.config.js
   * sets no global `baseURL`; only createAuthedTest()'s context fixture
   * does), matching the convention already used for the other public,
   * unauthenticated page in this suite (/accept-invite in
   * admin-iam-and-tenant.spec.js).
   */
  async goto(token) {
    const base = process.env.PRAXIS_BASE_URL || '';
    await this.page.goto(`${base}${PortalTokenPage.URL.replace('{token}', token)}`);
  }

  async postComment(text) {
    await this.commentTextarea.fill(text);
    await this.postCommentButton.click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectCaseSummaryVisible() {
    await this.brandLabel.waitFor({ state: 'visible' });
    await this.viewerLine.waitFor({ state: 'visible' });
  }

  async expectLinkUnavailable() {
    await this.linkUnavailableAlert.waitFor({ state: 'visible' });
  }

  /** Confirms there is no control to edit/delete/create the case record itself. */
  async expectNoCaseEditingControls() {
    const editOrDeleteButtons = this.page.getByRole('button', { name: /^(edit|delete|remove)/i });
    return (await editOrDeleteButtons.count()) === 0;
  }
}
