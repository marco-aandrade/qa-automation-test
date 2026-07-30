// @ts-check
import { test as base, expect } from '@playwright/test';
import { TodoListPage } from '../../../../pages/PraxisPortal/TodoListPage.js';
import { TodoNotesDrawer } from '../../../../pages/PraxisPortal/TodoNotesDrawer.js';
import { PRAXIS_ROLES, createAuthedTest, getRoleStorageState, BASE_URL } from '../../../../fixtures/praxis-fixtures.js';

const TEST_PARTNER_COMPANY = process.env.PRAXIS_TEST_PARTNER_COMPANY;
const TEST_TODO_LIST_TITLE = process.env.PRAXIS_TEST_TODO_LIST_TITLE;
const TEST_TODO_ITEM_TITLE = process.env.PRAXIS_TEST_TODO_ITEM_TITLE;

// Every suite below runs once per Praxis user role (Vijilan admin, Partner)
// — see fixtures/praxis-fixtures.js for the session-caching rationale.
// /todo-list has no backend tier gating (confirmed) — any authenticated
// tier can view/act on it, same no-gating pattern as Cribl/PSA/Assets/DUC
// Library/Exceptions.
for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Page Load ────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] To-Do List — Page Load`, () => {

    test('table, search, and refresh are visible', async ({ page }) => {
      const todoPage = new TodoListPage(page);
      await todoPage.goto();
      await todoPage.expectVisible();
      await expect(todoPage.searchInput).toBeVisible();
      await expect(todoPage.refreshBtn).toBeVisible();
    });

    test('no Add/New/Create list button exists', async ({ page }) => {
      // Confirmed live: the frontend never wires up POST /todolists — there
      // is no create UI on this page at all, unlike every other Praxis list
      // screen. Documenting the absence rather than assuming it exists.
      const todoPage = new TodoListPage(page);
      await todoPage.goto();
      await expect(page.getByRole('button', { name: /^(New|Add|Create)/i })).toHaveCount(0);
    });
  });

  // ── Search ─────────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] To-Do List — Search`, () => {

    test('search with no match shows empty state', async ({ page }) => {
      const todoPage = new TodoListPage(page);
      await todoPage.goto();
      await todoPage.search('__NO_MATCH_XYZ_99999__');
      await todoPage.expectNoResults();
    });

    test('search by known list narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_TODO_LIST_TITLE, 'Set PRAXIS_TEST_TODO_LIST_TITLE to run this test');
      const todoPage = new TodoListPage(page);
      await todoPage.goto();
      const totalBefore = await todoPage.getRowCount();
      await todoPage.search(TEST_TODO_LIST_TITLE);
      await todoPage.expectRowVisible(TEST_TODO_LIST_TITLE);
      await todoPage.clearSearch();
      expect(await todoPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── Row actions ──────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] To-Do List — Row actions`, () => {

    test('expanding a list reveals its items', async ({ page }) => {
      test.skip(!TEST_TODO_LIST_TITLE || !TEST_TODO_ITEM_TITLE, 'Set PRAXIS_TEST_TODO_LIST_TITLE and PRAXIS_TEST_TODO_ITEM_TITLE to run this test');
      const todoPage = new TodoListPage(page);
      await todoPage.goto();
      await todoPage.expandList(TEST_TODO_LIST_TITLE);
      await expect(todoPage.itemRow(TEST_TODO_ITEM_TITLE)).toBeVisible();
    });

    test('completing then reopening an item round-trips its status', async ({ page }) => {
      test.skip(!TEST_TODO_LIST_TITLE || !TEST_TODO_ITEM_TITLE, 'Set PRAXIS_TEST_TODO_LIST_TITLE and PRAXIS_TEST_TODO_ITEM_TITLE to run this test');
      const todoPage = new TodoListPage(page);
      await todoPage.goto();
      await todoPage.expandList(TEST_TODO_LIST_TITLE);
      const statusBefore = await todoPage.getItemStatus(TEST_TODO_ITEM_TITLE);
      test.skip(statusBefore.trim() !== 'Open', `Item is not in "Open" status in this environment (found "${statusBefore.trim()}")`);
      await todoPage.clickComplete(TEST_TODO_ITEM_TITLE);
      await expect(todoPage.itemRow(TEST_TODO_ITEM_TITLE).locator('.ant-tag')).toHaveText('Done');
      // Toggle back to leave fixture data unchanged for subsequent runs —
      // same convention as TicketDetailPage's bookmark toggle test.
      await todoPage.clickReopen(TEST_TODO_ITEM_TITLE);
      await expect(todoPage.itemRow(TEST_TODO_ITEM_TITLE).locator('.ant-tag')).toHaveText('Open');
    });

    test('Notes opens a drawer without submitting a real note', async ({ page }) => {
      test.skip(!TEST_TODO_LIST_TITLE || !TEST_TODO_ITEM_TITLE, 'Set PRAXIS_TEST_TODO_LIST_TITLE and PRAXIS_TEST_TODO_ITEM_TITLE to run this test');
      const todoPage = new TodoListPage(page);
      const notesDrawer = new TodoNotesDrawer(page);
      await todoPage.goto();
      await todoPage.expandList(TEST_TODO_LIST_TITLE);
      await todoPage.clickNotes(TEST_TODO_ITEM_TITLE);
      await notesDrawer.waitForOpen();
      await expect(notesDrawer.noteInput).toBeVisible();
      await expect(notesDrawer.addNoteBtn).toBeVisible();
      await notesDrawer.close();
      await notesDrawer.waitForClose();
    });

    test('cancel on the Remove confirmation keeps the list intact', async ({ page }) => {
      test.skip(!TEST_TODO_LIST_TITLE, 'Set PRAXIS_TEST_TODO_LIST_TITLE to run this test');
      const todoPage = new TodoListPage(page);
      await todoPage.goto();
      await todoPage.clickRemove(TEST_TODO_LIST_TITLE);
      await expect(todoPage.removePopconfirm).toContainText('Remove this to-do list?');
      await todoPage.cancelRemove();
      await todoPage.expectRowVisible(TEST_TODO_LIST_TITLE);
    });
  });

  // ── Refresh ────────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] To-Do List — Refresh`, () => {

    test('refresh button reloads the table', async ({ page }) => {
      const todoPage = new TodoListPage(page);
      await todoPage.goto();
      await todoPage.refresh();
      await todoPage.expectVisible();
    });
  });

  if (role.name === 'Partner') {
    test.describe(`[${role.name}] To-Do List — Tenant Scope`, () => {
      test('every list visible belongs to the partner\'s own company', async ({ page }) => {
        test.skip(!TEST_PARTNER_COMPANY, 'Set PRAXIS_TEST_PARTNER_COMPANY to run this test');
        const todoPage = new TodoListPage(page);
        await todoPage.goto();
        const rows = page.locator('.ant-table-tbody > tr.ant-table-row');
        const count = await rows.count();
        test.skip(count === 0, 'No to-do lists visible to this partner in the environment');
        for (let i = 0; i < count; i++) {
          await expect(rows.nth(i)).toContainText(TEST_PARTNER_COMPANY);
        }
      });
    });
  }
}

// ── Cross-role comparison (Vijilan vs. Partner) ─────────────────────────────────
//
// Same rationale as the equivalent Tickets/Assets/Exceptions suites: runs
// both roles' sessions side by side in one test — Vijilan's global view can
// never be smaller than a Partner's tenant-scoped subset of it.

base.describe('To-Do List — Vijilan vs Partner Tenant Scope', () => {

  base('Vijilan sees at least as many to-do lists as Partner', async ({ browser }) => {
    const vijilanRole = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
    const partnerRole = PRAXIS_ROLES.find((r) => r.name === 'Partner');
    base.skip(
      !vijilanRole?.email || !vijilanRole?.password || !partnerRole?.email || !partnerRole?.password,
      'Both PRAXIS_VIJILAN_USER* and PRAXIS_PARTNER_USER* must be set to run this comparison',
    );

    const vijilanContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(vijilanRole, browser) });
    const partnerContext = await browser.newContext({ baseURL: BASE_URL, storageState: await getRoleStorageState(partnerRole, browser) });

    try {
      const vijilanTodo = new TodoListPage(await vijilanContext.newPage());
      await vijilanTodo.goto();
      const vijilanTotal = await vijilanTodo.getTotalCount();

      const partnerTodo = new TodoListPage(await partnerContext.newPage());
      await partnerTodo.goto();
      const partnerTotal = await partnerTodo.getTotalCount();

      expect(vijilanTotal).toBeGreaterThanOrEqual(partnerTotal);
    } finally {
      await vijilanContext.close();
      await partnerContext.close();
    }
  });
});
