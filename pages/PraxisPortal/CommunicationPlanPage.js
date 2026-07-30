// @ts-check
import { BasePage } from './BasePage.js';

/**
 * CommunicationPlanPage — /communication-plan
 *
 * Cross-checked against the live frontend (app/communication-plan/page.tsx).
 * IMPORTANT mismatch against the Gherkin doc (onboarding_and_portal.feature,
 * "Analyst views communication plan templates"): this is NOT a templates
 * library — there is no list of reusable templates anywhere. It is a
 * per-company escalation plan editor: pick one company from a
 * `SubscriberFilter` (an AntD `TreeSelect`, grouped by partner), and the
 * page loads (or offers to create) that ONE company's single communication
 * plan — first point of contact, notification list, emergency contacts, and
 * after-hours/weekend protocols. "Template #2" from the Gherkin does not
 * correspond to anything in this build.
 *
 * Page title ("Communication Plan") is a plain styled `<div>` rendered by
 * the shared `PageShell` component, not a heading element — same
 * hand-rolled-page pattern already flagged in Cases/Branding.
 *
 * Saving (`Create plan` / `Update plan`) is a real, consequential write to
 * a specific company's real escalation configuration — never clicked here;
 * every test that selects a company only asserts the loaded/blank form,
 * then navigates away instead of saving.
 */
export class CommunicationPlanPage extends BasePage {
  static URL = '/communication-plan';

  constructor(page) {
    super(page);
  }

  // ── Page chrome ──────────────────────────────────────────────────────────

  get pageTitle() { return this.page.getByText('Communication Plan', { exact: true }); }

  // ── Company picker ───────────────────────────────────────────────────────

  get companySelector() { return this.page.locator('.ant-select').filter({ hasText: 'Select a company' }); }
  get emptyStateMessage() { return this.page.getByText('Select a company to view or create its communication plan', { exact: true }); }
  get noPlanYetMessage() { return this.page.getByText('No plan yet — fill the form to create one', { exact: true }); }
  get editingPlanLabel() { return this.page.getByText(/^Editing existing plan #/i); }

  // ── Plan form (only rendered once a company is selected) ─────────────────

  formItem(labelText) { return this.page.locator('.ant-form-item').filter({ hasText: labelText }); }

  get firstPointOfContactSelect() { return this.formItem('First point of contact').locator('.ant-select'); }
  get notificationListSelect()    { return this.formItem('Notification list').locator('.ant-select'); }
  get addEmergencyContactButton() { return this.page.getByRole('button', { name: /add emergency contact/i }); }
  get afterHoursProtocolTextarea() { return this.formItem('After-hours protocol').locator('textarea'); }
  get weekendHolidaysProtocolTextarea() { return this.formItem('Weekend / holidays protocol').locator('textarea'); }
  get saveButton() { return this.page.getByRole('button', { name: /(create|update) plan/i }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(CommunicationPlanPage.URL);
    await this.pageTitle.waitFor({ state: 'visible' });
  }

  /**
   * Opens the company TreeSelect, types a search term and clicks the first
   * matching leaf option in the dropdown. Leaf options are grouped under a
   * non-selectable partner node, so a text search is far more reliable than
   * walking the tree structure.
   */
  async selectCompany(nameOrFragment) {
    await this.companySelector.click();
    const search = this.page.locator('.ant-select-dropdown:visible input, .ant-select-selector input').last();
    await search.fill(nameOrFragment);
    await this.page.locator('.ant-select-dropdown:visible .ant-select-tree-treenode').first().click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectPageVisible() {
    await this.pageTitle.waitFor({ state: 'visible' });
    await this.companySelector.waitFor({ state: 'visible' });
  }

  async expectEmptyState() {
    await this.emptyStateMessage.waitFor({ state: 'visible' });
  }
}
