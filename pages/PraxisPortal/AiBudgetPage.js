// @ts-check
import { BasePage } from './BasePage.js';

/**
 * AiBudgetPage — /admin/ai-budget
 *
 * Cross-checked against frontend/app/admin/ai-budget/page.tsx — previous
 * assumptions here (Add Budget button, "hard limit" toggle, alert-threshold
 * input, tenant filter Select, CSS-class spend gauge) do not exist in the
 * real frontend. The actual page:
 *   - Titles via a plain styled <div> ("AI Budget"), not a heading element.
 *   - Has NO "add budget" control — the Table lists every tenant the
 *     account can see (`/api/v1/admin/ai-budget`); budgets are edited
 *     per-row, never created from scratch.
 *   - Per-row controls: a "Set cap" button (opens a Modal, proper
 *     Save/Cancel — okText="Save" is explicitly set) and a "Kill Switch"
 *     AntD <Switch> that fires immediately on toggle with NO confirmation
 *     step at all (`data-testid="kill-switch-{tenantId}"`).
 *   - The over-budget signal is the "Utilisation" column's Tag, colored red
 *     once utilization_pct >= 100 (amber at >= 80).
 *   - An optional "Live AI Spend (process controller)" Card renders above
 *     the table only once the global-status API resolves.
 *
 * The Kill Switch is instant-apply and platform-consequential (it can halt
 * all AI processing for a tenant) — per the same convention used for Cases'
 * non-confirmable bulk actions, it is only ever asserted visible, never
 * clicked. Only the "Set cap" modal (which has a real Cancel button) is
 * exercised for the "open the editor... cancel without saving" flow.
 */
export class AiBudgetPage extends BasePage {
  static URL = '/admin/ai-budget';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  // Plain `getByText('AI Budget', { exact: true })` is a strict-mode
  // violation — it also matches the sidebar nav link to this same page
  // ("AI Budget"). Scope to the `main` landmark to get just the in-page title.
  get pageTitle()         { return this.page.getByRole('main').getByText('AI Budget', { exact: true }); }
  get budgetRows()        { return this.page.locator('.ant-table-row'); }
  get emptyStateMessage() { return this.page.getByText('No tenants visible to your account'); }
  get liveSpendCard()     { return this.page.getByText('Live AI Spend (process controller)'); }

  rowForTenant(tenantName) {
    return this.page.locator('.ant-table-row').filter({ hasText: tenantName });
  }
  setCapButtonInRow(row)   { return row.getByRole('button', { name: 'Set cap' }); }
  killSwitchInRow(row)     { return row.locator('[data-testid^="kill-switch-"]'); }
  utilisationTagInRow(row) { return row.locator('.ant-tag'); }

  get modal()             { return this.page.locator('.ant-modal-content'); }
  get capInput()          { return this.page.getByTestId('cap-input'); }
  get modalSaveButton()   { return this.modal.getByRole('button', { name: 'Save' }); }
  get modalCancelButton() { return this.modal.getByRole('button', { name: 'Cancel' }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(AiBudgetPage.URL);
    await this.pageTitle.waitFor({ state: 'visible' });
  }

  async openSetCapForRow(row) {
    await this.setCapButtonInRow(row).click();
    await this.waitForModal();
  }

  async cancelSetCap() {
    await this.modalCancelButton.click();
    await this.modal.waitFor({ state: 'hidden' });
  }

  /**
   * The per-tenant table loads asynchronously after the (static) page
   * title renders, so counting `budgetRows` immediately after `goto()` is
   * racy — it reads 0 while the list API call is still in flight, which
   * looks like a genuinely-empty tenant list. Wait for network idle
   * (confirmed to resolve reliably on this page) before counting.
   */
  async waitForListSettled() {
    await this.page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectPageVisible() {
    await this.pageTitle.waitFor({ state: 'visible' });
  }
}
