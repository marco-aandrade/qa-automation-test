// @ts-check
import { BasePage } from './BasePage.js';

/**
 * SlaPage — /admin/sla
 *
 * Detection-level SLA policy configuration (acknowledge/contain/resolve
 * minutes per severity, one policy per severity per tenant), scoped by the
 * app's global tenant context (useTenantContext), NOT an in-page selector.
 *
 * Cross-checked against frontend/app/admin/sla/page.tsx — several
 * differences from what was speculatively assumed here previously:
 *   - The page heading is an AntD <Typography.Title level={3}>, not an <h1>.
 *   - There are no per-severity-tier fields (no "critical response input"
 *     etc.) — the Create Policy modal is a SINGLE-severity form: a Severity
 *     select plus Acknowledge/Contain/Resolve minute inputs. One policy row
 *     is created per severity, not a single multi-tier policy.
 *   - There is no escalation toggle and no notification Select anywhere on
 *     this page.
 *   - The Modal has no explicit okText/cancelText — AntD defaults to
 *     "OK" / "Cancel".
 *   - A row of compliance stat cards (Compliance %, Breached, At Risk, On
 *     Track) renders above the table once /api/v1/sla/compliance resolves.
 */
export class SlaPage extends BasePage {
  static URL = '/admin/sla';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()        { return this.page.getByRole('heading', { level: 3, name: 'SLA Management' }); }
  get createPolicyButton() { return this.page.getByRole('button', { name: 'Create Policy' }); }
  get policyRows()         { return this.page.locator('.ant-table-row'); }
  get emptyTablePlaceholder() { return this.page.locator('.ant-empty'); }

  // Compliance summary cards — only rendered once the compliance API call resolves.
  get complianceLabel() { return this.page.getByText('Compliance', { exact: true }); }
  get breachedLabel()   { return this.page.getByText('Breached', { exact: true }); }
  get atRiskLabel()     { return this.page.getByText('At Risk', { exact: true }); }
  get onTrackLabel()    { return this.page.getByText('On Track', { exact: true }); }
  // The stat number is a sibling <div> right after the label <Text>, inside the same Card.
  get breachedValue()   { return this.breachedLabel.locator('xpath=parent::div/div[2]'); }

  // Create Policy modal (AntD default button labels — no okText/cancelText set).
  get modal()             { return this.page.locator('.ant-modal-content'); }
  get severityFormItem()  { return this.modal.locator('.ant-form-item').filter({ hasText: 'Severity' }); }
  get severitySelect()    { return this.severityFormItem.locator('.ant-select'); }
  get acknowledgeInput()  { return this.modal.locator('.ant-form-item').filter({ hasText: 'Acknowledge (minutes)' }).locator('input'); }
  get containInput()      { return this.modal.locator('.ant-form-item').filter({ hasText: 'Contain (minutes)' }).locator('input'); }
  get resolveInput()      { return this.modal.locator('.ant-form-item').filter({ hasText: 'Resolve (minutes)' }).locator('input'); }
  get modalOkButton()     { return this.modal.getByRole('button', { name: 'OK' }); }
  get modalCancelButton() { return this.modal.getByRole('button', { name: 'Cancel' }); }
  get modalFieldErrors()  { return this.modal.locator('.ant-form-item-has-error'); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(SlaPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async getRowCount() {
    return this.policyRows.count();
  }

  /**
   * The policy table loads asynchronously after the (static) page heading
   * renders, so counting `policyRows` immediately after `goto()` is racy —
   * it can read 0 while the list API call is still in flight, which then
   * looks like a mutation happened once a later read (after several more
   * seconds of test actions) finds the real, settled count. Racing "row
   * visible" vs. "empty state visible" isn't reliable here either: AntD's
   * `<Table>` renders its own empty state while `loading`/before the first
   * fetch resolves, so that race can settle on a transient empty state
   * moments before the real row(s) arrive. Waiting for the network to go
   * idle (confirmed to actually resolve on this page, unlike the
   * continuously-polling dashboard) is the reliable signal instead.
   */
  async waitForListSettled() {
    await this.page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});
  }

  async openCreatePolicy() {
    await this.createPolicyButton.click();
    await this.waitForModal();
  }

  /**
   * Picks a severity from the open dropdown. Plain `getByText(severity)` is
   * a strict-mode violation — AntD's virtualized Select renders the label
   * twice while open: a visually-hidden `role="option"` node used only for
   * ARIA (`width:0;height:0;overflow:hidden`), plus the real, visible
   * `.ant-select-item-option` the user actually clicks. `getByRole('option')`
   * resolves to the hidden ARIA node and never becomes actionable, so this
   * targets the visible item directly instead.
   */
  async selectSeverity(severity) {
    await this.severitySelect.click();
    await this.page.locator('.ant-select-item-option').filter({ hasText: severity }).click();
  }

  /** Clicks the modal's OK button with whatever is currently filled — used both for the empty-submit validation check and (never) for a real create. */
  async submitCreatePolicy() {
    await this.modalOkButton.click();
  }

  async cancelCreatePolicy() {
    await this.modalCancelButton.click();
    await this.modal.waitFor({ state: 'hidden' });
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectSlaPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
    await this.createPolicyButton.waitFor({ state: 'visible' });
  }
}
