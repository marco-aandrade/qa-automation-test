// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the Assets "Discover" modal
 * (components/assets/DiscoverAssetModal.tsx).
 *
 * Kept intentionally minimal — only the modal's open/close mechanics are
 * confirmed; its internal form fields (discovery scope, credentials, etc.)
 * were not inspected. Any deeper interaction (submitting a real discovery
 * run) is out of scope until those fields are confirmed against the live
 * app, since discovery is a real, potentially long-running backend action
 * (POST /api/v1/portal/assets/discover, per assets_and_devices.feature).
 */
class AssetDiscoverModal {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.modal = page.locator('.ant-modal-content');
    this.cancelBtn = this.modal.locator('.ant-modal-footer .ant-btn:not(.ant-btn-primary)');
  }

  async waitForOpen() {
    await expect(this.modal).toBeVisible();
  }

  async waitForClose() {
    await expect(this.modal).not.toBeVisible({ timeout: 10_000 });
  }

  async cancel() {
    await this.cancelBtn.click();
  }
}

module.exports = { AssetDiscoverModal };
