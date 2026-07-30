// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the To-Do item Notes drawer (right-side Ant
 * `Drawer`), opened via the "Notes" / "Notes (N)" button on an item row.
 * Confirmed fields: a note list, an `Input.TextArea` placeholder "Add a
 * note…", and an "Add note" submit button.
 *
 * Adding a note is NOT reversible (no delete-note action exists) — tests
 * should only verify the drawer opens and its controls are present, not
 * actually submit a real note, matching the cancel-only convention used
 * for every other non-reversible mutation in this suite.
 */
class TodoNotesDrawer {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.drawer = page.locator('.ant-drawer-content');
    this.noteList = this.drawer.locator('.ant-list');
    this.noteInput = this.drawer.getByPlaceholder('Add a note…');
    this.addNoteBtn = this.drawer.getByRole('button', { name: 'Add note' });
    this.closeBtn = this.drawer.locator('.ant-drawer-close');
  }

  async waitForOpen() {
    await expect(this.drawer).toBeVisible();
  }

  async waitForClose() {
    await expect(this.drawer).not.toBeVisible({ timeout: 10_000 });
  }

  async close() {
    await this.closeBtn.click();
  }
}

module.exports = { TodoNotesDrawer };
