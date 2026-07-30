// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * DetectionRulesPage — /admin/detections (list), /admin/detections/[id] and
 * /admin/detections/new (editor).
 *
 * Confirmed live against frontend/app/admin/detections/page.tsx and
 * .../[id]/page.tsx:
 * - The LIST page has no Severity/Status filter at all (search-by-name
 *   only) and its title ("Detections") is a plain antd `Typography.Text`,
 *   not a heading — `severityFilter`/`statusFilter`/a heading-role
 *   pageHeading all previously assumed here do not exist.
 * - The list IS a real antd `<Table>`, so `.ant-table-row` / the Enabled
 *   column's `role="switch"` are accurate.
 * - The EDITOR page (detail or "new") has a real heading: antd
 *   `Typography.Title level={4}`. Fields are plain `<div><Text/><Input/>
 *   </div>` pairs (no `.ant-form-item` wrapping, unlike DetectionModal.js's
 *   DUC-library form) — located here by the nearest ancestor div carrying
 *   that field's label text.
 * - There is no "Delete rule" action anywhere in this UI (list or editor) —
 *   the previous `deleteButton`/`deleteRule()` had no real counterpart and
 *   have been dropped.
 * - The editor's "Test" action is actually labelled "Validate" (not "Test").
 * - The back button on the editor is an icon-only `ArrowLeftOutlined`
 *   button with no accessible name — located by its icon class instead of
 *   role+name.
 * - Four tabs on the editor's right column: MITRE, Severity Matrix,
 *   Suppression, Tuning (only the last two use `SuppressionPanel`/
 *   `TuningHistory`, neither of which exposes a stable class/testid, so
 *   this POM only asserts the tabs are reachable, not their internals).
 */
export class DetectionRulesPage extends BasePage {
  static URL = '/admin/detections';

  constructor(page) {
    super(page);
  }

  // ── List page selectors ──────────────────────────────────────────────────

  get listTitle()        { return this.page.getByText('Detections', { exact: true }).first(); }
  get ruleRows()          { return this.page.locator('.ant-table-row'); }
  get createRuleButton()  { return this.page.getByRole('button', { name: 'New Rule' }); }
  get searchInput()       { return this.page.getByPlaceholder('Search rules…'); }
  get enabledToggle()     { return this.page.locator('[role="switch"]').first(); }

  // ── Editor page (detail / new) selectors ─────────────────────────────────

  get editorHeading()  { return this.page.getByRole('heading', { level: 4 }); }
  get backButton()      { return this.page.locator('button').filter({ has: this.page.locator('.anticon-arrow-left') }); }
  get enabledSwitch()   { return this.page.locator('[role="switch"]').first(); }
  get validateButton()  { return this.page.getByRole('button', { name: 'Validate' }); }
  get saveButton()      { return this.page.getByRole('button', { name: 'Save' }); }
  get severitySlider()  { return this.page.getByTestId('severity-slider'); }
  get ruleContentEditor() { return this.page.getByTestId('detection-monaco'); }
  get reportFpButton()  { return this.page.getByRole('button', { name: 'Report False Positive' }); }

  _field(label) {
    return this.page.locator('div').filter({ hasText: label }).last();
  }

  get nameInput()        { return this._field('Name').locator('input'); }
  get descriptionInput() { return this._field('Description').locator('textarea'); }
  get typeSelect()       { return this._field('Type').locator('.ant-select'); }

  get mitreTab()        { return this.page.getByRole('tab', { name: 'MITRE' }); }
  get severityMatrixTab() { return this.page.getByRole('tab', { name: 'Severity Matrix' }); }
  get suppressionTab()   { return this.page.getByRole('tab', { name: 'Suppression' }); }
  get tuningTab()        { return this.page.getByRole('tab', { name: 'Tuning' }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(DetectionRulesPage.URL);
    await expect(this.listTitle).toBeVisible();
  }

  async gotoRuleDetail(id) {
    await this.page.goto(`/admin/detections/${id}`);
    await expect(this.editorHeading).toBeVisible();
  }

  async searchRule(term) {
    await this.searchInput.fill(term);
    await this.page.waitForTimeout(300);
  }

  async openRule(index = 0) {
    await this.ruleRows.nth(index).locator('a').click();
    await expect(this.editorHeading).toBeVisible();
  }

  async createNewRule() {
    await this.createRuleButton.click();
    await expect(this.editorHeading).toBeVisible();
  }

  /** Navigates back to the list via the icon-only back button, without saving. */
  async goBackWithoutSaving() {
    await this.backButton.click();
    await this.page.waitForURL((url) => url.pathname === '/admin/detections');
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectRulesPageVisible() {
    await expect(this.listTitle).toBeVisible();
    await expect(this.createRuleButton).toBeVisible();
  }

  async expectRulesLoaded() {
    await this.ruleRows.first().waitFor({ state: 'visible', timeout: 10_000 });
  }

  async expectEditorFieldsVisible() {
    await expect(this.nameInput).toBeVisible();
    await expect(this.ruleContentEditor).toBeVisible();
    await expect(this.enabledSwitch).toBeVisible();
    await expect(this.validateButton).toBeVisible();
    await expect(this.saveButton).toBeVisible();
  }
}
