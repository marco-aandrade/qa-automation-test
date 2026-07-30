// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object for the Exception create/edit screens (/exceptions/new and
 * /exceptions/:id/edit).
 *
 * Confirmed live: clicking "New Exception" (toolbar) or the row-level Edit
 * (pencil) action on Exceptions no longer opens an in-place modal (which is
 * what ExceptionModal.js was originally written against) -- both navigate to
 * one of these two dedicated routed pages instead. Same redesign pattern
 * already confirmed and handled for DUC Library (see DucEditPage.js /
 * DetectionEditPage.js).
 *
 * Both routes render (almost) the same layout: a top bar ("Back to
 * Exceptions", page heading "New Exception" or "Edit Exception #<id>"), an
 * "Exception Condition" card (AND/OR builder: "condition"/"parenthesis ( )"
 * add buttons, per-row attribute/operator/value + delete, "Preview (SQL
 * format)"/"Validate" buttons -- only rendered once a Detection is chosen),
 * a "Time interval" card (date RangePicker), a "Note" card (textarea,
 * placeholder "Why this exception exists"), and Save/Cancel buttons at the
 * bottom. Save always reads "Save" in both create and edit mode (there is no
 * "Create" vs. "Save" distinction like the old modal had).
 *
 * The one meaningful difference between the two routes: /exceptions/new has
 * a "Scope" card with editable Detection (plain Select) and Subscriber
 * (TreeSelect rendered as a single-value picker) fields; /exceptions/:id/edit
 * has no Scope card and no editable Detection/Subscriber fields at all --
 * they're rendered read-only inside an info `.ant-alert` banner instead
 * (e.g. "Office365: Login from outside UK · VSL-awsviji (org-1) DO NOT
 * CANCEL"), which is the routed-page equivalent of the old modal's
 * "Detection/Subscriber disabled in edit mode" behavior.
 *
 * Submitting with no condition attribute selected shows a `.ant-message-error`
 * toast ("Every condition needs an attribute") rather than the old modal's
 * inline `.ant-form-item-explain-error` (this page isn't built on an AntD
 * Form at all -- it's plain ant-card sections). Cancel navigates back to
 * /exceptions without persisting any changes.
 */
class ExceptionEditPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.container = page.locator('main');

    // Scope (create-only). Detection is a plain single Select; Subscriber is
    // an AntD TreeSelect rendered single-value -- `:not(.ant-tree-select)`
    // keeps Detection unique even after a Detection is chosen and the
    // Exception Condition builder's own (also `.ant-select-single`)
    // attribute/operator selects appear later in the DOM. `.first()` is
    // belt-and-braces for the same reason.
    this.detectionSelect = this.container.locator('.ant-select-single:not(.ant-tree-select)').first();
    this.subscriberSelect = this.container.locator('.ant-select.ant-tree-select');

    // Edit-only: read-only "<Detection> · <Subscriber> (...)" banner in
    // place of the Scope card.
    this.infoAlert = this.container.locator('.ant-alert');

    this.noteTextarea = this.container.locator('textarea[placeholder="Why this exception exists"]');
    this.timeIntervalPicker = this.container.locator('.ant-picker-range');

    // Both buttons' accessible names are prefixed by their icon's aria-label
    // ("plus condition" / "plus parenthesis ( )"), so exact match never
    // hits -- confirmed live via role-name count (0 exact, 1 non-exact).
    this.addConditionBtn = this.container.getByRole('button', { name: 'condition' });
    this.addGroupBtn = this.container.getByRole('button', { name: 'parenthesis' });
    this.conditionValueInputs = this.container.locator('input[placeholder="Value"]');

    // Same accessible-name-includes-icon-label quirk as Save elsewhere in
    // this codebase (see DetectionEditPage.js) -- "Save" only matches
    // non-exact (icon aria-label "save" is prepended). Cancel has no icon,
    // so exact match works there.
    this.saveBtn = this.container.getByRole('button', { name: 'Save' });
    this.cancelBtn = this.container.getByRole('button', { name: 'Cancel', exact: true });
    this.backBtn = this.container.getByRole('button', { name: /Back/i });

    this.errorToast = page.locator('.ant-message-error');
  }

  /** @param {'create'|'edit'} [mode] */
  async waitForOpen(mode = 'create') {
    if (mode === 'create') {
      await this.page.waitForURL(/\/exceptions\/new/, { timeout: 10_000 });
      await expect(this.container.getByText('New Exception', { exact: true })).toBeVisible();
      await expect(this.detectionSelect).toBeVisible();
    } else {
      await this.page.waitForURL(/\/exceptions\/\d+\/edit/, { timeout: 10_000 });
      await expect(this.container.getByText(/^Edit Exception/)).toBeVisible();
      await expect(this.infoAlert).toBeVisible();
    }
  }

  async cancel() {
    await this.cancelBtn.click();
  }

  async waitForClose() {
    await this.page.waitForURL((url) => url.pathname === '/exceptions', { timeout: 10_000 });
  }

  async submit() {
    await this.saveBtn.click();
  }

  /** Selects whichever Detection option is listed first (create-mode only). */
  async selectFirstDetection() {
    await this.detectionSelect.click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    await dropdown.locator('.ant-select-item-option').first().click();
  }

  /** Adds a new condition row via the dashed "condition" button. */
  async addCondition() {
    await this.addConditionBtn.click();
  }

  async expectFormValidationErrors() {
    await expect(this.errorToast).toBeVisible();
  }
}

module.exports = { ExceptionEditPage };
