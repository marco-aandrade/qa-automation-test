// @ts-check

/**
 * BasePage — shared utilities inherited by every New Portal Page Object Model.
 *
 * New Portal (TanStack Start + shadcn/ui + Radix, see ../../../new-portal) has
 * no `data-testid` hooks anywhere in the app (confirmed via a full source
 * grep) and the shadcn primitives here don't emit `data-slot` either — every
 * locator in this class and in the pages that extend it relies on visible
 * text, ARIA roles (Radix wires these up correctly), or the `id`/`placeholder`
 * attributes the app actually ships.
 */
export class BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
  }

  // ── Page-level waits ─────────────────────────────────────────────────────

  async waitForPageLoad() {
    await this.page.waitForLoadState('networkidle');
  }

  // ── Toasts (sonner) ──────────────────────────────────────────────────────

  get toast() {
    return this.page.locator('[data-sonner-toast]');
  }

  /** @param {string} [text] */
  async waitForToast(text) {
    const toast = text ? this.toast.filter({ hasText: text }) : this.toast;
    await toast.first().waitFor({ state: 'visible', timeout: 10_000 });
  }

  // ── Radix dialogs (shadcn Dialog) ────────────────────────────────────────

  get dialog() {
    return this.page.getByRole('dialog');
  }

  async waitForDialog() {
    await this.dialog.waitFor({ state: 'visible' });
  }

  async closeDialog() {
    await this.page.keyboard.press('Escape');
    await this.dialog.waitFor({ state: 'hidden' });
  }

  // ── Inline form errors ───────────────────────────────────────────────────
  // Most forms render `role="alert"`; a couple (login, reset-password) use a
  // plain `.text-destructive` div with no role — callers pick whichever
  // fits the page they're on.

  get inlineAlert() {
    return this.page.getByRole('alert');
  }

  get inlineError() {
    return this.page.locator('.text-destructive').first();
  }

  // ── Command palette (Ctrl+K, components/portal/command-palette.tsx) ─────

  async openCommandPalette() {
    await this.page.keyboard.press('Control+k');
    await this.dialog.waitFor({ state: 'visible' });
  }

  // ── Native confirm() dialogs (e.g. Team page "Remove from team") ────────

  /** @param {() => Promise<void>} action */
  async acceptNextConfirm(action) {
    this.page.once('dialog', (d) => d.accept());
    await action();
  }

  /** @param {() => Promise<void>} action */
  async dismissNextConfirm(action) {
    this.page.once('dialog', (d) => d.dismiss());
    await action();
  }
}
