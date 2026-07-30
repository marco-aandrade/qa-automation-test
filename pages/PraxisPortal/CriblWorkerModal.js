// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the "Create Cribl Worker" modal
 * (components/cribl/CreateWorkerModal.tsx).
 *
 * Fields:
 *   - Workspace / Workgroup (required select)
 *   - Worker Name (optional — auto-generated if empty)
 *   - Collector ID (optional)
 */
class CriblWorkerModal {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.modal = page.locator('.ant-modal').filter({ hasText: 'Create Cribl Worker' });
    this.title = this.modal.locator('.ant-modal-title');
    this.okBtn = this.modal.locator('.ant-modal-footer .ant-btn-primary');
    this.cancelBtn = this.modal.locator('.ant-modal-footer .ant-btn:not(.ant-btn-primary)');

    // No `name` props confirmed on these fields — locate by label text,
    // same approach as ConnectorModal's Type select.
    this.workspaceSelect = this.modal
      .locator('.ant-form-item')
      .filter({ has: page.locator('label', { hasText: /Workspace \/ Workgroup/i }) })
      .locator('.ant-select');

    this.workerNameInput = this.modal
      .locator('.ant-form-item')
      .filter({ has: page.locator('label', { hasText: /Worker Name/i }) })
      .locator('input');

    this.collectorIdInput = this.modal
      .locator('.ant-form-item')
      .filter({ has: page.locator('label', { hasText: /Collector ID/i }) })
      .locator('input');
  }

  // ── Open / close ────────────────────────────────────────────────────────

  async waitForOpen() {
    await expect(this.modal).toBeVisible();
    await expect(this.title).toHaveText('Create Cribl Worker');
  }

  async waitForClose() {
    await expect(this.modal).not.toBeVisible({ timeout: 10_000 });
  }

  // ── Fill ────────────────────────────────────────────────────────────────

  /** @param {string} workspaceLabel */
  async selectWorkspace(workspaceLabel) {
    await this.workspaceSelect.click();
    const dropdown = this.page.locator('.ant-select-dropdown:visible');
    await dropdown.getByTitle(workspaceLabel).click();
  }

  /** @param {string} name */
  async fillWorkerName(name) {
    await this.workerNameInput.fill(name);
  }

  /** @param {string} id */
  async fillCollectorId(id) {
    await this.collectorIdInput.fill(id);
  }

  // ── Submit ──────────────────────────────────────────────────────────────

  async submit() {
    await this.okBtn.click();
  }

  async cancel() {
    await this.cancelBtn.click();
  }

  // ── Assertions ──────────────────────────────────────────────────────────

  async expectOpenForCreate() {
    await expect(this.title).toHaveText('Create Cribl Worker');
    await expect(this.okBtn).toHaveText('Create');
  }

  async expectWorkspaceFieldVisible() {
    await expect(this.workspaceSelect).toBeVisible();
  }

  async expectFormValidationErrors() {
    await expect(
      this.modal.locator('.ant-form-item-explain-error').first(),
    ).toBeVisible();
  }
}

module.exports = { CriblWorkerModal };
