// @ts-check
import { BasePage } from './BasePage.js';

/**
 * PlaybooksPage — /admin/playbooks
 *
 * New page object — no prior version existed. Built directly from
 * frontend/app/admin/playbooks/page.tsx (no speculation).
 *
 * Access: this route is NOT in the sidebar nav at all (no "playbooks" entry
 * anywhere in components/AppShell.tsx's nav config — confirmed by grep).
 * It's also not in lib/pagePermissions.ts's PAGE_PERM_MAP, which means
 * components/AuthGuard.tsx's admin-route gate (`isAdminRoute` matches any
 * `/admin/*` path) treats it as an "unmapped /admin path" — per the guard's
 * own comment, those remain platform-admin-only regardless of any page.*
 * grant a scoped user holds. So only a platform-admin session can actually
 * land on this page; anyone else navigating here is client-side redirected
 * to "/" before the page ever renders. Same double-gating shape as
 * DucTemplatesPage (nav-hidden + hard-gated), except the gate here is a
 * frontend redirect rather than a backend 403.
 *
 * This page is the CONSUMER side of playbook templates only — per the
 * file's own header comment in page.tsx, authoring a brand new template
 * happens from the workflow editor's "Save as template" button
 * (frontend/app/workflows/[id]/page.tsx, owned by workflows.spec.js in this
 * suite — not duplicated here). The only "create" affordance on THIS page
 * is "Build a workflow", which routes to the blank workflow editor
 * (`/workflows/new`) — it does not create a template directly.
 */
export class PlaybooksPage extends BasePage {
  static URL = '/admin/playbooks';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()        { return this.page.getByRole('heading', { level: 4, name: 'Playbook Templates' }); }
  get buildWorkflowButton(){ return this.page.getByRole('button', { name: /build a workflow/i }); }
  get searchInput()        { return this.page.getByPlaceholder('Search by name or description'); }

  /** Tag.CheckableTag category filter chips: All / Containment / Investigation / Notification / Compliance / Other. */
  categoryChip(label) {
    return this.page.locator('.ant-tag-checkable').filter({ hasText: label });
  }

  get spinner()   { return this.page.locator('.ant-spin-spinning'); }
  get emptyState(){ return this.page.locator('.ant-empty'); }
  get noTemplatesYetMessage() { return this.page.getByText(/no playbook templates yet/i); }
  get noMatchMessage()        { return this.page.getByText(/no templates match the current filter/i); }

  get templateCards() { return this.page.locator('.ant-card').filter({ has: this.page.getByRole('button', { name: /use this template/i }) }); }

  templateCard(name) {
    return this.page.locator('.ant-card').filter({ hasText: name });
  }

  useTemplateButton(name)  { return this.templateCard(name).getByRole('button', { name: /^use this template$/i }); }
  editCopyButton(name)     { return this.templateCard(name).getByRole('button', { name: /^edit copy$/i }); }
  editTemplateButton(name) { return this.templateCard(name).getByRole('button', { name: /^edit template$/i }); }

  // Instantiate modal (shared by "Use this template" and "Edit copy").
  get instantiateModal()      { return this.page.locator('.ant-modal-content').filter({ hasText: /instantiate/i }); }
  get instantiateNameInput()  { return this.page.getByTestId('template-instantiate-name'); }
  get instantiateOkButton()   { return this.instantiateModal.locator('.ant-modal-footer .ant-btn-primary'); }
  get instantiateCancelButton(){ return this.instantiateModal.locator('.ant-modal-footer .ant-btn:not(.ant-btn-primary)'); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(PlaybooksPage.URL);
  }

  /** Waits for either the real heading (platform admin) or a redirect away (everyone else). */
  async gotoAndWaitForOutcome() {
    await this.page.goto(PlaybooksPage.URL);
    await Promise.race([
      this.pageHeading.waitFor({ state: 'visible', timeout: 15_000 }),
      this.page.waitForURL((url) => !url.pathname.startsWith('/admin/playbooks'), { timeout: 15_000 }),
    ]).catch(() => {});
  }

  async waitForLoaded() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async search(term) {
    await this.searchInput.fill(term);
    // Client-side filter (useMemo over the already-loaded template list).
    await this.page.waitForTimeout(400);
  }

  async clearSearch() {
    await this.searchInput.clear();
    await this.page.waitForTimeout(400);
  }

  async filterByCategory(label) {
    await this.categoryChip(label).click();
  }

  async getTemplateCount() {
    return this.templateCards.count();
  }

  async clickBuildWorkflow() {
    await this.buildWorkflowButton.click();
  }

  async openInstantiate(name) {
    await this.useTemplateButton(name).click();
    await this.instantiateModal.waitFor({ state: 'visible' });
  }

  async openEditCopy(name) {
    await this.editCopyButton(name).click();
    await this.instantiateModal.waitFor({ state: 'visible' });
  }

  async cancelInstantiate() {
    await this.instantiateCancelButton.click();
    await this.instantiateModal.waitFor({ state: 'hidden' });
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectPlaybooksPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectRedirectedAway() {
    await this.page.waitForURL((url) => !url.pathname.startsWith('/admin/playbooks'), { timeout: 15_000 });
  }
}
