// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the DUC Templates create/edit/view modal
 * (components/duc-templates/SocTemplateModal.tsx) — a single component
 * controlled by a `view` boolean prop, not three separate modals.
 *
 * Fields (create mode only): "Detection Use Case" Select (showSearch,
 * placeholder "Choose a DUC", required — "Pick a DUC"), "Detection" Select
 * (showSearch, placeholder "Choose a detection", required — "Pick a
 * detection", pulled from the same flat filters payload — NOT cascaded/
 * filtered by the chosen DUC). In edit/view mode these two selects are not
 * rendered at all — replaced by a read-only info Alert showing
 * "{duc_name} · {detection_name}". "Template body" (Input.TextArea rows=12,
 * placeholder "SOC analyst template text…", required except when viewing —
 * "Enter the template") is always rendered. No name/subject/channel/
 * language fields, no rich-text editor, no {variable} placeholder hints in
 * the UI (despite the Praxis Gherkin doc's example body "Dear
 * {customer}...").
 *
 * Titles: "New Template" (create) / "Edit Template" (edit) / "Template"
 * (view). Submit button text: "Create" / "Save" / "Close" — in view mode,
 * clicking it just closes the modal (no API call), and Cancel is hidden.
 */
class SocTemplateModal {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.modal = page.locator('.ant-modal').filter({ hasText: /Template/i });
    this.title = this.modal.locator('.ant-modal-title');
    this.okBtn = this.modal.locator('.ant-modal-footer .ant-btn-primary');
    this.cancelBtn = this.modal.locator('.ant-modal-footer .ant-btn:not(.ant-btn-primary)');

    this.ducSelect = this._field('Detection Use Case').locator('.ant-select');
    this.detectionSelect = this._field('Detection').locator('.ant-select');
    this.templateBodyInput = this._field('Template body').locator('textarea');

    /** Edit/view-mode read-only summary — "{duc_name} · {detection_name}". */
    this.infoAlert = this.modal.locator('.ant-alert-info');
  }

  /**
   * Scopes to the form-item whose label text is *exactly* `label`, not
   * merely containing it. Using plain-string `hasText` here is a substring
   * match, so `_field('Detection')` would also match the "Detection Use
   * Case" form-item (strict-mode violation — see T-006). Anchoring the
   * regex forces an exact match against the label's full (whitespace-
   * normalized) text instead.
   * @param {string} label
   */
  _field(label) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return this.modal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: new RegExp(`^${escaped}$`) }) });
  }

  /** @param {'create'|'edit'|'view'} [mode] */
  async waitForOpen(mode = 'create') {
    await expect(this.modal).toBeVisible();
    // View-mode title is "Template details", not "Template" (confirmed live
    // via T-010 — the app renders `<div class="ant-modal-title">Template
    // details</div>` consistently across 24+ polls, a clean copy change,
    // not a flaky/missing element).
    const expectedTitle = { create: 'New Template', edit: 'Edit Template', view: 'Template details' }[mode];
    await expect(this.title).toHaveText(expectedTitle);
  }

  async waitForClose() {
    await expect(this.modal).not.toBeVisible({ timeout: 10_000 });
  }

  /** @param {string} ducName */
  async selectDuc(ducName) {
    await this.ducSelect.click();
    await this.ducSelect.locator('input').fill(ducName);
    await this.page.locator('.ant-select-dropdown:visible').getByTitle(ducName).click();
  }

  /** @param {string} detectionName */
  async selectDetection(detectionName) {
    await this.detectionSelect.click();
    await this.detectionSelect.locator('input').fill(detectionName);
    await this.page.locator('.ant-select-dropdown:visible').getByTitle(detectionName).click();
  }

  /** @param {string} body */
  async fillTemplateBody(body) {
    await this.templateBodyInput.fill(body);
  }

  async submit() {
    await this.okBtn.click();
  }

  async cancel() {
    await this.cancelBtn.click();
  }

  async expectFormValidationErrors() {
    await expect(
      this.modal.locator('.ant-form-item-explain-error').first(),
    ).toBeVisible();
  }

  async expectDucFieldMissingError() {
    await expect(this.modal.getByText('Pick a DUC')).toBeVisible();
  }

  async expectDetectionFieldMissingError() {
    await expect(this.modal.getByText('Pick a detection')).toBeVisible();
  }

  async expectTemplateBodyMissingError() {
    await expect(this.modal.getByText('Enter the template')).toBeVisible();
  }

  /** Edit mode only — DUC/Detection selects aren't rendered at all, replaced by a read-only info Alert. */
  async expectDucSelectHidden() {
    await expect(this.ducSelect).not.toBeVisible();
    await expect(this.detectionSelect).not.toBeVisible();
    await expect(this.infoAlert).toBeVisible();
  }

  /**
   * View mode only — confirmed live (T-010 investigation) that the view
   * modal is not a disabled form with an info Alert like edit mode; it's a
   * distinct read-only summary panel (no `.ant-form`, no `.ant-select`, no
   * `.ant-alert-info` at all) rendering a labeled grid: "Detection use
   * case:", "Detection:", "Template Body:", "Created at:", "Updated at:".
   */
  async expectViewSummaryVisible() {
    await expect(this.ducSelect).not.toBeVisible();
    await expect(this.detectionSelect).not.toBeVisible();
    await expect(this.modal.getByText('Detection use case:')).toBeVisible();
    await expect(this.modal.getByText('Template Body:')).toBeVisible();
  }

  async expectCancelHidden() {
    await expect(this.cancelBtn).not.toBeVisible();
  }
}

module.exports = { SocTemplateModal };
