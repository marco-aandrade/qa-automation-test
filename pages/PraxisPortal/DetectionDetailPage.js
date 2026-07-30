// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * DetectionDetailPage — /detections/[id]
 *
 * Confirmed live against frontend/app/detections/[id]/page.tsx — this page
 * has NO semantic heading element anywhere (title/severity/status are plain
 * styled `<span>`/`<div>`s), so `getByRole('heading')` never matches here.
 *
 * There is also no Assign / Escalate / Suppress / Close action on this page
 * at all — those are Gherkin/API-level concepts (docs/features/ui/Praxis/
 * detections.feature) that do not have 1:1 UI buttons. The one real
 * "escalate"-equivalent action is "Create case" (F-M1): a strip with a
 * "Create case" button (data-testid="create-case-from-detection") that
 * opens a modal (Title/Priority/Description + "Create & open"/Cancel), only
 * shown when the detection has no linked case yet. Once linked, the strip
 * is replaced by an "Open case for AI analysis & escalation" button that
 * just navigates to /cases/:id (no mutation).
 *
 * Confirmed live: requesting a detection outside the caller's tenant scope
 * (backend/app/api/routes/incidents.py get_detection — 403 Forbidden) is
 * swallowed by the page's catch handler, leaving `incident` null, which
 * renders "Detection not found." with a "Back to detections" button. The
 * same fallback also covers a genuinely missing id (404).
 */
export class DetectionDetailPage extends BasePage {
  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get notFoundText()     { return this.page.getByText('Detection not found.'); }
  get backToDetectionsButton() { return this.page.getByRole('button', { name: 'Back to detections' }); }

  // "Details" side panel — the most reliable field anchors on this page,
  // since every other value is an unlabelled styled span.
  get detailsLabel()  { return this.page.getByText('Details', { exact: true }); }
  get createdLabel()  { return this.page.getByText('Created', { exact: true }); }
  get sourceLabel()    { return this.page.getByText('Source', { exact: true }); }
  get severityLabel()  { return this.page.getByText('Severity', { exact: true }); }
  get statusLabel()    { return this.page.getByText('Status', { exact: true }); }
  get tenantLabel()    { return this.page.getByText('Tenant', { exact: true }); }

  get createCaseButton() { return this.page.getByTestId('create-case-from-detection'); }
  get createCaseModal()  { return this.page.locator('.ant-modal').filter({ hasText: 'Create a case for this detection' }); }
  get createCaseModalCancelBtn() { return this.createCaseModal.locator('.ant-modal-footer button', { hasText: 'Cancel' }); }

  get openCaseButton() { return this.page.getByRole('button', { name: /Open case for AI analysis/i }); }

  get commentsLabel()  { return this.page.getByText('Comments', { exact: true }); }
  get commentInput()   { return this.page.getByPlaceholder('Add investigation note or comment...'); }
  get postCommentButton() { return this.page.getByRole('button', { name: 'Post' }); }

  get backLink() { return this.page.getByText('Detections', { exact: true }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto(id) {
    await this.page.goto(`/detections/${id}`);
    await this.waitForLoaded();
  }

  /** Resolves once either the detail content or the not-found fallback has rendered. */
  async waitForLoaded() {
    await expect(this.detailsLabel.or(this.notFoundText)).toBeVisible({ timeout: 15_000 });
  }

  async openCreateCaseModal() {
    await this.createCaseButton.click();
    await expect(this.createCaseModal).toBeVisible();
  }

  async cancelCreateCase() {
    await this.createCaseModal.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(this.createCaseModal).not.toBeVisible();
  }

  async openLinkedCase() {
    await this.openCaseButton.click();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectDetailPageVisible() {
    await expect(this.detailsLabel).toBeVisible();
  }

  /** Confirms the Details panel's fixed field set is present. */
  async expectKeyFieldsVisible() {
    await expect(this.createdLabel).toBeVisible();
    await expect(this.sourceLabel).toBeVisible();
    await expect(this.severityLabel).toBeVisible();
    await expect(this.statusLabel).toBeVisible();
    await expect(this.tenantLabel).toBeVisible();
  }

  async expectLoadError() {
    await expect(this.notFoundText).toBeVisible({ timeout: 15_000 });
  }
}
