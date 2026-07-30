// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * SuppressionRulesPage — /admin/suppression
 *
 * Confirmed live against frontend/app/admin/suppression/page.tsx:
 * - Title is a real antd `Typography.Title level={3}` (an actual `<h3>`),
 *   unlike most other Praxis pages in this suite.
 * - The "New Suppression Rule" modal's real fields are Name / Source
 *   Pattern (regex) / Title Pattern (regex) / Severity filter (Select) /
 *   Action (Select: Auto-close, Suppress, Reduce severity) — there is NO
 *   entity type/value or expiry date picker despite the backend
 *   `SuppressionRule` model supporting `expires_at`; the create form simply
 *   doesn't expose it.
 * - The table has NO expiry/"expired" column or indicator at all in the UI
 *   — `expires_at` is stored but never rendered, so "expired rule" has no
 *   visual surface to assert against on this page.
 * - CAUTION, confirmed live: unlike every other destructive action in this
 *   suite, the per-row delete (trash icon) and the "Enabled" Switch call
 *   `apiDelete`/`apiPatch` directly on click/change — there is NO
 *   confirmation popover to cancel out of. Do not click `deleteButton` or
 *   `enabledSwitch` in any test; there is no safe "cancel-only" path for
 *   either.
 * - `GET /api/v1/suppression` itself is gated on the
 *   `page.admin.suppression` permission (backend/app/api/routes/
 *   suppression.py::_require_suppression_admin) for non-platform-admins.
 *   The frontend swallows that 403 silently (empty `catch`), so a
 *   non-privileged role sees a page that loads normally but with a
 *   permanently empty table — no error is shown.
 */
export class SuppressionRulesPage extends BasePage {
  static URL = '/admin/suppression';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()     { return this.page.getByRole('heading', { level: 3, name: 'Suppression Rules' }); }
  get suppressionRows() { return this.page.locator('.ant-table-row'); }
  get addRuleButton()   { return this.page.getByRole('button', { name: 'Add Rule' }); }
  get suggestionsPanel() { return this.page.getByText('Suggestions', { exact: true }); }

  // Do not click — see class-level caution comment.
  get deleteButton() { return this.page.getByRole('button').filter({ has: this.page.locator('.anticon-delete') }); }
  get enabledSwitch() { return this.page.locator('[role="switch"]'); }

  // Add-rule modal (.ant-modal, no wrapping .ant-form-item — plain Inputs/Selects)
  get modal()            { return this.page.locator('.ant-modal').filter({ hasText: 'New Suppression Rule' }); }
  get nameInput()        { return this.modal.getByPlaceholder('Rule name'); }
  get sourcePatternInput() { return this.modal.getByPlaceholder('Source pattern (regex)'); }
  get titlePatternInput()  { return this.modal.getByPlaceholder('Title pattern (regex)'); }
  get severityFilterSelect() { return this.modal.locator('.ant-select').nth(0); }
  get actionSelect()         { return this.modal.locator('.ant-select').nth(1); }
  get createButton()     { return this.modal.getByRole('button', { name: 'Create' }); }
  get cancelButton()     { return this.modal.getByRole('button', { name: 'Cancel' }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(SuppressionRulesPage.URL);
    await expect(this.pageHeading).toBeVisible();
  }

  async openAddRuleForm() {
    await this.addRuleButton.click();
    await expect(this.modal).toBeVisible();
  }

  async cancelAddRule() {
    await this.cancelButton.click();
    await expect(this.modal).not.toBeVisible();
  }

  async searchRule(term) {
    // No search input exists on this page — kept as a documented no-op so a
    // caller mistakenly assuming parity with other list pages fails loudly
    // rather than silently matching the wrong element.
    throw new Error('SuppressionRulesPage has no search input — not present in frontend/app/admin/suppression/page.tsx');
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectPageVisible() {
    await expect(this.pageHeading).toBeVisible();
    await expect(this.addRuleButton).toBeVisible();
  }

  async expectRulesLoaded() {
    await this.suppressionRows.first().waitFor({ state: 'visible', timeout: 10_000 });
  }

  async expectEmptyOrNoRows() {
    await expect(this.suppressionRows).toHaveCount(0);
  }
}
