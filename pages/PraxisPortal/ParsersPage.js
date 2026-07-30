// @ts-check
import { BasePage } from './BasePage.js';

/**
 * ParsersPage — /admin/parsers ("Parser Catalog" review queue)
 * ParserEditorPage — /admin/parsers/new(/edit), /admin/parsers/[id]/edit
 *
 * Cross-checked against frontend/app/admin/parsers/page.tsx and
 * frontend/app/admin/parsers/[id]/edit/page.tsx — the originally-authored
 * POM assumed a Monaco-editor-based parser source editor. That does not
 * exist: parsers are built via a multi-section structured form (fingerprint
 * matchers, OCSF target, field mappings, observables, metadata, defaults),
 * and "source" here means the compiled parser body shown read-only in a
 * collapsible `<details>` panel on the View drawer, not an editable code
 * editor. Corrections:
 *   - Heading is `<Typography.Title level={3}>` (h3) "Parser Catalog", not h1.
 *   - "New Parser" navigates to /admin/parsers/new/edit (redirected through
 *     /admin/parsers/new) which renders the SAME structured-form component
 *     used for editing, with a "Create Draft"/"Cancel" footer.
 *   - There is NO delete/DELETE-endpoint control anywhere in this UI. The
 *     closest analog to "delete an unused parser" is "Reject" (marks the
 *     parser deprecated) — offered only for draft/shadow/canary parsers,
 *     via a Modal with a reason textarea and Cancel/OK.
 *   - "Preview against sample input" is confirmed dry-run in the source
 *     comment ("Pure dry-run — never persists.") — both the View drawer's
 *     preview and the editor's "Run Preview" call the same
 *     `/api/v1/parsers/{id}/preview` endpoint.
 */
export class ParsersPage extends BasePage {
  static URL = '/admin/parsers';

  constructor(page) {
    super(page);
  }

  // ── Selectors — list page ────────────────────────────────────────────────

  get pageHeading()        { return this.page.getByRole('heading', { level: 3, name: 'Parser Catalog' }); }
  get parserRows()         { return this.page.locator('.ant-table-tbody .ant-table-row'); }
  get newParserButton()    { return this.page.getByRole('button', { name: 'New Parser' }); }
  get refreshButton()      { return this.page.locator('button').filter({ has: this.page.locator('.anticon-reload') }); }
  get statusFilterSelect() { return this.page.locator('.ant-select').first(); }
  get statTotal()  { return this.page.locator('.ant-statistic').filter({ hasText: 'Total' }); }
  get statActive() { return this.page.locator('.ant-statistic').filter({ hasText: 'Active' }); }
  get emptyState() { return this.page.locator('.ant-empty'); }

  /** @param {string} vendorOrProduct */
  row(vendorOrProduct) {
    return this.parserRows.filter({ hasText: vendorOrProduct });
  }

  // View drawer
  get viewDrawer()          { return this.page.locator('.ant-drawer-content'); }
  get viewSourceToggle()    { return this.viewDrawer.locator('[data-testid="parser-source-panel"] summary'); }
  get previewSampleInput()  { return this.viewDrawer.getByTestId('parser-preview-sample'); }
  get runPreviewButton()    { return this.viewDrawer.getByTestId('parser-preview-run'); }
  get previewResultPanel()  { return this.viewDrawer.getByTestId('parser-preview-result'); }
  get approveAndDeployButton() { return this.viewDrawer.getByRole('button', { name: /approve & deploy/i }); }
  get rejectButton()        { return this.viewDrawer.getByRole('button', { name: 'Reject' }); }

  // Reject modal
  get rejectModal()   { return this.page.locator('.ant-modal-content').filter({ hasText: 'Reject parser' }); }
  get rejectReasonInput() { return this.rejectModal.locator('textarea'); }
  get rejectCancelButton() { return this.rejectModal.getByRole('button', { name: 'Cancel' }); }
  get rejectOkButton()     { return this.rejectModal.getByRole('button', { name: 'OK' }); }

  // Per-row action buttons
  viewButton(row)    { return row.getByRole('button', { name: 'View' }); }
  editButton(row)    { return row.getByRole('button', { name: 'Edit' }); }
  forkButton(row)    { return row.getByRole('button', { name: 'Fork' }); }
  approveButton(row) { return row.getByRole('button', { name: 'Approve' }); }
  rejectRowButton(row) { return row.getByRole('button', { name: 'Reject' }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(ParsersPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async openNewParser() {
    await this.newParserButton.click();
    await this.page.waitForURL(/\/admin\/parsers\/new\/edit$/);
  }

  async openView(vendorOrProduct) {
    await this.viewButton(this.row(vendorOrProduct)).click();
    await this.waitForDrawer();
  }

  async closeViewDrawer() {
    await this.closeDrawer();
  }

  async getRowCount() {
    return this.parserRows.count();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectParsersPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectParsersLoaded() {
    await this.parserRows.first().waitFor({ state: 'visible', timeout: 10_000 });
  }

  /** Waits for the table to settle on either at least one row or the `.ant-empty` state. */
  async waitForListSettled() {
    await Promise.race([
      this.parserRows.first().waitFor({ state: 'visible', timeout: 10_000 }).catch(() => {}),
      this.emptyState.waitFor({ state: 'visible', timeout: 10_000 }).catch(() => {}),
    ]);
  }
}

/**
 * ParserEditorPage — the structured multi-section form shared by
 * /admin/parsers/new/edit (create) and /admin/parsers/[id]/edit (edit an
 * existing draft), per frontend/app/admin/parsers/[id]/edit/page.tsx.
 */
export class ParserEditorPage extends BasePage {
  constructor(page) {
    super(page);
  }

  static newUrl() { return '/admin/parsers/new/edit'; }
  static editUrl(id) { return `/admin/parsers/${id}/edit`; }

  get metadataCard()  { return this.page.locator('.ant-card').filter({ hasText: '1. Metadata' }); }
  get vendorInput()   { return this.metadataCard.getByPlaceholder('crowdstrike'); }
  get productInput()  { return this.metadataCard.getByPlaceholder('falcon'); }
  get sampleEventCard() { return this.page.locator('.ant-card').filter({ hasText: '8. Sample Event' }); }
  get sampleEventTextarea() { return this.sampleEventCard.locator('textarea'); }
  get runPreviewButton()    { return this.sampleEventCard.getByRole('button', { name: /run preview/i }); }
  get previewAlert()        { return this.sampleEventCard.locator('.ant-alert'); }
  get createOrSaveButton()  { return this.page.getByRole('button', { name: /^(Create Draft|Save Draft)$/ }); }
  get cancelButton()        { return this.page.getByRole('button', { name: 'Cancel' }); }
  get title()               { return this.page.getByText(/^(New Parser|Edit Parser)/); }

  async gotoNew() {
    await this.page.goto(ParserEditorPage.newUrl());
    await this.metadataCard.waitFor({ state: 'visible' });
  }

  async gotoEdit(id) {
    await this.page.goto(ParserEditorPage.editUrl(id));
    await this.metadataCard.waitFor({ state: 'visible', timeout: 10_000 });
  }

  async cancel() {
    await this.cancelButton.click();
    await this.page.waitForURL(/\/admin\/parsers$/);
  }

  async expectEditorLoaded() {
    await this.metadataCard.waitFor({ state: 'visible' });
    await this.vendorInput.waitFor({ state: 'visible' });
  }
}
