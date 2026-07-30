// @ts-check
import { BasePage } from './BasePage.js';

/**
 * NewCasePage — /cases/new
 * Form to create a new investigation case.
 *
 * Cross-checked against frontend/app/cases/new/page.tsx — the real form is
 * much smaller than first modeled: Title, Description, and Priority only.
 * There is no Severity, Assignee, Tenant, or Tags field on this page at all
 * (those getters have been removed). The Title/Description inputs are also
 * plain <label> + <Input> pairs with no htmlFor/id/aria-labelledby linking
 * them — getByLabel() never matches; they're addressed by placeholder text
 * instead. There is no "Cancel" button either — the equivalent affordance is
 * "Back to Cases" (a plain nav Button, not part of a form-reset flow).
 */
export class NewCasePage extends BasePage {
  static URL = '/cases/new';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  // AntD Typography.Title level={3} — this one IS a real heading (h3).
  get pageHeading()      { return this.page.getByRole('heading', { name: /new case|create case/i }); }
  get titleInput()       { return this.page.getByPlaceholder('Case title'); }
  get descriptionInput() { return this.page.getByPlaceholder(/describe the investigation/i); }
  // The only <Select> on this page — safe to address directly.
  get prioritySelect()   { return this.page.locator('.ant-select'); }
  get submitButton()     { return this.page.getByRole('button', { name: /create case/i }); }
  get backToCasesButton(){ return this.page.getByRole('button', { name: /back to cases/i }); }
  // Kept as an alias so cases.spec.js can follow the same
  // fill-then-"cancel" convention used by every other spec in this suite.
  get cancelButton()     { return this.backToCasesButton; }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(NewCasePage.URL);
    await this.waitForPageLoad();
  }

  async fillTitle(title) {
    await this.titleInput.fill(title);
  }

  async fillDescription(description) {
    await this.descriptionInput.fill(description);
  }

  async selectPriority(priority) {
    await this.prioritySelect.click();
    await this.page.locator('.ant-select-dropdown:visible').getByText(priority, { exact: true }).click();
  }

  /**
   * Fill and submit the entire form. There is no client-side field
   * validation UI — submitting without a title shows an
   * `message.warning("Title is required")` toast and never navigates away.
   */
  async createCase({ title, description = '', priority = 'Medium' } = {}) {
    if (title) await this.fillTitle(title);
    if (description) await this.fillDescription(description);
    if (priority) await this.selectPriority(priority);
    await this.submitButton.click();
  }

  async submitEmpty() {
    await this.submitButton.click();
  }

  async goBackToCases() {
    await this.backToCasesButton.click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectFormVisible() {
    await this.titleInput.waitFor({ state: 'visible' });
  }
}
