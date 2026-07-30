// @ts-check
import { BasePage } from './BasePage.js';

/**
 * EvidencePage — /admin/evidence
 *
 * New page object, built from a full read of
 * frontend/app/admin/evidence/page.tsx (component `EvidenceManagementPage`,
 * backed by GET/POST /api/v1/evidence). Admin-facing evidence review
 * surface — chain-of-custody metadata for uploaded forensic artifacts
 * (pcap, memory dump, log file, screenshot, email, document), scoped by the
 * app's global tenant selector.
 *
 * Real DOM, following the exact style of BasePage.js / CompliancePage.js —
 * no invented classes or testids:
 *   - No <h1> — the header ("Evidence Management") is an antd
 *     Typography.Text rendered as a plain <span class="ant-typography">.
 *   - The table IS a genuine antd `<Table>` (dataSource/columns/rowKey),
 *     unlike several other "table" pages in this app that are actually
 *     hand-rolled CSS-grid divs — real `.ant-table-row` applies here.
 *   - Rows are expandable (antd Table `expandable`) to show a nested
 *     "chain of custody" sub-table, or a documented empty message ("No
 *     chain of custody entries recorded.") when a record has none.
 *   - The ONLY mutating control on this page is "Upload Evidence" — a
 *     Modal with a real create form (Filename, File Type, Description,
 *     Detection ID, Case ID, SHA-256 Hash) that POSTs a real evidence
 *     record. Per the "never perform a real mutation" rule, tests must
 *     open it, assert its fields, and cancel — never actually submit.
 *   - There is no per-row "approve"/"review" action anywhere in this
 *     component — "admin review" here means *viewing* the evidence list
 *     and its chain of custody, not an approval workflow. Analyst-side
 *     evidence actions (uploading evidence to a specific case, evidence
 *     linked to a case) belong to Case Cinema's Evidence tab
 *     (CaseDetailPage / cases.spec.js) and are intentionally not
 *     duplicated here.
 */
export class EvidencePage extends BasePage {
  static URL = '/admin/evidence';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()      { return this.page.locator('span.ant-typography', { hasText: 'Evidence Management' }); }
  get uploadEvidenceButton() { return this.page.getByRole('button', { name: 'Upload Evidence' }); }
  get searchInput()      { return this.page.getByPlaceholder('Search evidence...'); }

  get tableRows()        { return this.page.locator('.ant-table-tbody > tr.ant-table-row'); }
  get emptyTableMessage(){ return this.page.locator('.ant-empty'); }
  rowByFilename(filename) { return this.tableRows.filter({ hasText: filename }); }

  get expandRowButtons() { return this.page.locator('.ant-table-row-expand-icon'); }
  get chainOfCustodyEmptyMessage() { return this.page.getByText('No chain of custody entries recorded.'); }

  // Upload modal.
  get uploadModal()        { return this.page.locator('.ant-modal-content').filter({ hasText: 'Upload Evidence' }); }
  get filenameInput()      { return this.uploadModal.getByPlaceholder('malware_sample.pcap'); }
  get fileTypeSelect()     { return this.uploadModal.locator('.ant-select'); }
  get descriptionInput()   { return this.uploadModal.getByPlaceholder('Brief description of this evidence...'); }
  get detectionIdInput()   { return this.uploadModal.locator('input[type="number"]').first(); }
  get caseIdInput()        { return this.uploadModal.locator('input[type="number"]').nth(1); }
  get hashInput()          { return this.uploadModal.getByPlaceholder(/e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855/); }
  get uploadConfirmButton(){ return this.uploadModal.getByRole('button', { name: 'Upload' }); }
  get uploadCancelButton() { return this.uploadModal.getByRole('button', { name: 'Cancel' }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(EvidencePage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async search(term) {
    await this.searchInput.fill(term);
  }

  async clearSearch() {
    await this.searchInput.fill('');
  }

  async openUploadModal() {
    await this.uploadEvidenceButton.click();
    await this.uploadModal.waitFor({ state: 'visible' });
  }

  async cancelUpload() {
    await this.uploadCancelButton.click();
    await this.uploadModal.waitFor({ state: 'hidden' });
  }

  async expandRow(index = 0) {
    await this.expandRowButtons.nth(index).click();
  }

  async getRowCount() {
    return this.tableRows.count();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectEvidencePageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }
}
