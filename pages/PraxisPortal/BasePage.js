// @ts-check

/**
 * BasePage — shared utilities inherited by all Page Object Models.
 * Every POM extends this class to get common navigation, search,
 * and waiting helpers without repeating them.
 */
export class BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
  }

  // ── Global search ────────────────────────────────────────────────────────

  get searchModal() {
    return this.page.locator('.ant-modal').filter({ hasText: 'Search detections' });
  }

  get searchInput() {
    return this.page.getByPlaceholder('Search detections, cases, workflows, agents...');
  }

  async openSearch() {
    await this.page.keyboard.press('Control+k');
    await this.searchModal.waitFor({ state: 'visible' });
  }

  async searchFor(term) {
    await this.openSearch();
    await this.searchInput.fill(term);
  }

  async closeSearch() {
    await this.page.keyboard.press('Escape');
  }

  // ── Tenant switcher ──────────────────────────────────────────────────────

  get tenantSelector() {
    return this.page.locator('[data-testid="tenant-selector"]');
  }

  async switchTenant(tenantName) {
    await this.tenantSelector.click();
    await this.page.getByText(tenantName).click();
  }

  // ── Theme ────────────────────────────────────────────────────────────────

  get themeMenuButton() {
    return this.page.locator('[data-testid="theme-menu"]');
  }

  async setTheme(theme) {
    await this.themeMenuButton.click();
    await this.page.getByText(theme, { exact: true }).click();
  }

  // ── Notifications / approval badge ──────────────────────────────────────

  get approvalBadge() {
    return this.page.locator('.pulse-red, .pulse-green').first();
  }

  // ── Page-level waits ────────────────────────────────────────────────────

  async waitForPageLoad() {
    await this.page.waitForLoadState('networkidle');
  }

  async waitForTableRows() {
    await this.page.locator('.ant-table-row').first().waitFor({ state: 'visible', timeout: 15_000 });
  }

  async waitForDrawer() {
    await this.page.locator('.ant-drawer-content').waitFor({ state: 'visible' });
  }

  async waitForModal() {
    await this.page.locator('.ant-modal-content').waitFor({ state: 'visible' });
  }

  async closeModal() {
    await this.page.locator('.ant-modal-close').click();
    await this.page.locator('.ant-modal-content').waitFor({ state: 'hidden' });
  }

  async closeDrawer() {
    await this.page.locator('.ant-drawer-close').click();
    await this.page.locator('.ant-drawer-content').waitFor({ state: 'hidden' });
  }

  // ── Toast / notifications ────────────────────────────────────────────────

  get successToast() {
    return this.page.locator('.ant-message-success');
  }

  get errorToast() {
    return this.page.locator('.ant-message-error');
  }

  get warningToast() {
    return this.page.locator('.ant-message-warning');
  }

  async waitForSuccessToast() {
    await this.successToast.waitFor({ state: 'visible', timeout: 10_000 });
  }

  // ── Keyboard navigation ──────────────────────────────────────────────────

  async goToViaKeyboard(key) {
    await this.page.keyboard.press('g');
    await this.page.keyboard.press(key);
  }
}
