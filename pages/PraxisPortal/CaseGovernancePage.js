// @ts-check
import { BasePage } from './BasePage.js';

/**
 * CaseGovernancePage — /admin/case-governance
 *
 * Cross-checked against frontend/app/admin/case-governance/page.tsx — this
 * page object was previously entirely speculative (state-transition table,
 * auto-close toggle, escalation rules) and none of that exists in the real
 * frontend. The actual page is:
 *   - Gated behind an in-page tenant <Select> — nothing loads until a
 *     tenant is chosen (shows "Pick a tenant to manage policies." until then).
 *   - Titled via a plain styled <div> ("Case Governance"), NOT a heading
 *     element at all.
 *   - Three Tabs: "Case SLA" (hand-rolled <table>, ack/triage/resolve
 *     minutes per severity — Save applies immediately, no confirm), "Routing
 *     rules" (AntD Table + New rule Modal, proper Cancel/Save buttons), and
 *     "Approval policies" (Cards with an instant-apply "autonomy_freeze"
 *     Switch plus a raw JSON rules textarea, and a New policy Modal).
 *
 * Only the "Routing rules" New/Edit modal offers an explicit Cancel
 * affordance without an immediate side effect — that's the one exercised
 * for the "open the editor, cancel without saving" convention. The
 * autonomy_freeze Switch and the Case SLA "Save" button apply instantly on
 * click with no confirmation step, so — same convention as Cases' bulk
 * Assign/Resolve buttons in cases.spec.js — they are only asserted visible,
 * never clicked.
 */
export class CaseGovernancePage extends BasePage {
  static URL = '/admin/case-governance';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageTitle()    { return this.page.getByText('Case Governance', { exact: true }); }
  get tenantSelect() { return this.page.locator('.ant-select').first(); }
  get pickTenantMessage() { return this.page.getByText('Pick a tenant to manage policies.'); }

  get tabs()         { return this.page.locator('.ant-tabs-tab'); }
  get slaTab()       { return this.tabs.filter({ hasText: 'Case SLA' }); }
  get rulesTab()     { return this.tabs.filter({ hasText: 'Routing rules' }); }
  get policiesTab()  { return this.tabs.filter({ hasText: 'Approval policies' }); }

  // Case SLA tab
  get slaTable()      { return this.page.locator('table').filter({ hasText: 'Stage' }); }
  get slaInputs()     { return this.slaTable.locator('input'); }
  get slaSaveButton() { return this.page.getByRole('button', { name: 'Save' }); }

  // Routing rules tab
  get newRuleButton() { return this.page.getByRole('button', { name: 'New rule' }); }
  get ruleRows()      { return this.page.locator('.ant-table-row'); }
  get ruleModal()     { return this.page.locator('.ant-modal-content'); }
  get ruleNameInput() { return this.ruleModal.locator('.ant-form-item').filter({ hasText: 'Rule name' }).locator('input'); }
  get ruleModalSaveButton()   { return this.ruleModal.getByRole('button', { name: 'Save' }); }
  get ruleModalCancelButton() { return this.ruleModal.getByRole('button', { name: 'Cancel' }); }

  // Approval policies tab
  get newPolicyButton()   { return this.page.getByRole('button', { name: 'New policy' }); }
  get noPoliciesMessage() { return this.page.getByText(/no policies\. create one/i); }
  get policyCards()       { return this.page.locator('div').filter({ hasText: /Autonomy (FROZEN|active)/ }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(CaseGovernancePage.URL);
    await this.pageTitle.waitFor({ state: 'visible' });
  }

  async selectTenant(tenantLabelSubstring) {
    await this.tenantSelect.click();
    await this.page.getByText(new RegExp(tenantLabelSubstring, 'i')).first().click();
  }

  async openNewRule() {
    await this.newRuleButton.click();
    await this.waitForModal();
  }

  async cancelNewRule() {
    await this.ruleModalCancelButton.click();
    await this.ruleModal.waitFor({ state: 'hidden' });
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectPageVisible() {
    await this.pageTitle.waitFor({ state: 'visible' });
  }
}
