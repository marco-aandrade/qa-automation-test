// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Assets "Bulk Action" modal
 * (components/assets/BulkActionModal.tsx).
 *
 * Radio.Group with two options: "Activate (set status = activated)" and
 * "Remove (soft delete, status = removed)". OK button reads "Apply" and is
 * styled danger when Remove is selected.
 */
class AssetBulkActionModal {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.modal = page.locator('.ant-modal').filter({ hasText: /Bulk action on/i });
    this.title = this.modal.locator('.ant-modal-title');
    this.okBtn = this.modal.locator('.ant-modal-footer .ant-btn-primary');
    this.cancelBtn = this.modal.locator('.ant-modal-footer .ant-btn:not(.ant-btn-primary)');

    this.activateOption = this.modal.locator('.ant-radio-wrapper').filter({ hasText: 'Activate' });
    this.removeOption    = this.modal.locator('.ant-radio-wrapper').filter({ hasText: 'Remove' });
  }

  /** @param {number} [count] */
  async waitForOpen(count) {
    await expect(this.modal).toBeVisible();
    if (count != null) {
      await expect(this.title).toContainText(`Bulk action on ${count} asset(s)`);
    }
  }

  async waitForClose() {
    await expect(this.modal).not.toBeVisible({ timeout: 10_000 });
  }

  async selectActivate() {
    await this.activateOption.click();
  }

  async selectRemove() {
    await this.removeOption.click();
  }

  async apply() {
    await this.okBtn.click();
  }

  async cancel() {
    await this.cancelBtn.click();
  }

  async expectApplyButtonDanger() {
    await expect(this.okBtn).toHaveClass(/ant-btn-dangerous/);
  }
}

module.exports = { AssetBulkActionModal };
