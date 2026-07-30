// @ts-check
import { BasePage } from './BasePage.js';

/**
 * IamPage — /admin/iam
 * Identity & Access Management: users, tenants, roles, invitations, and
 * service accounts, in one tabbed page.
 *
 * Cross-checked against the live frontend (app/admin/iam/page.tsx). The
 * original page object was written speculatively and did NOT match the
 * real DOM — corrected here:
 *   - No `<h1>` anywhere on this page. The title is a plain, unstyled
 *     `<h2>Identity &amp; Access Management</h2>` — not an AntD
 *     Typography.Title either. Same "hand-rolled, not a real heading"
 *     pattern flagged in cases.spec.js.
 *   - There are SIX tabs, not four: Users, Tenants, Roles, Invitations
 *     (NOT "Invites" — the old `/invites/i` regex never matched the real
 *     label "Invitations", which has no literal "invites" substring),
 *     Service Accounts, and Page Permissions. The old page object had no
 *     getter at all for the latter two.
 *   - Every list (Users/Tenants/Roles/Invitations/Service Accounts) is a
 *     hand-rolled CSS-grid `<div>` layout, not an AntD `<Table>` — there is
 *     no `.ant-table-row` anywhere on this page, and rows carry no class or
 *     data-testid. Rows are counted/anchored via a marker unique to that
 *     row kind instead (Active-status switch for users, "Permissions"
 *     button for roles, "Revoke" button for invitations, "Machine" tag for
 *     service accounts).
 *   - The "invite" trigger reads "Send Invitation", not "Invite" — fixed.
 *   - The Send Invitation modal's only "expiry" concept is
 *     `expires_hours` (a preset dropdown: 24h/48h/72h/7 days) for the
 *     INVITATION TOKEN itself — not a date field, and not the same thing
 *     as a UserRoleBinding's expiry.
 *   - A UserRoleBinding (role assignment) is created from the per-user
 *     "Role Bindings" modal (shield icon on a user row) via "Assign role
 *     directly" — Tenant select + Role select + Assign button only.
 *     Confirmed against `addBinding()`: it POSTs only
 *     `{ tenant_node_id, role_id }`. There is NO expiry-date field
 *     anywhere on a role binding in this build, despite the Gherkin
 *     scenario describing one ("expires_at") — verified as an actual gap,
 *     not assumed, by the spec that drives this page object.
 */
export class IamPage extends BasePage {
  static URL = '/admin/iam';

  constructor(page) {
    super(page);
  }

  // ── Page chrome ──────────────────────────────────────────────────────────

  get pageHeading() { return this.page.getByText('Identity & Access Management', { exact: true }); }

  // Tabs — real AntD Tabs (role="tab"). Unanchored regexes: each tab label
  // is followed immediately (no separating space) by an AntD <Badge> count,
  // e.g. "Users5", so a leading `^`/`\b` anchor would not match.
  get usersTab()           { return this.page.getByRole('tab', { name: /users/i }); }
  get tenantsTab()         { return this.page.getByRole('tab', { name: /tenants/i }); }
  get rolesTab()           { return this.page.getByRole('tab', { name: /roles/i }); }
  get invitationsTab()     { return this.page.getByRole('tab', { name: /invitations/i }); }
  get serviceAccountsTab() { return this.page.getByRole('tab', { name: /service accounts/i }); }

  // ── Users tab ────────────────────────────────────────────────────────────

  get createUserButton()     { return this.page.getByRole('button', { name: /create user/i }); }
  get sendInvitationButton() { return this.page.getByRole('button', { name: /send invitation/i }).first(); }
  get noUsersMessage()       { return this.page.getByText('No users found', { exact: true }); }
  // Anchor: every user row has exactly one Active-status Switch; nothing
  // else on the page (toolbar/header) renders a switch.
  get userStatusSwitches()  { return this.page.getByRole('switch'); }
  // The "View role bindings" button and the (dangerous) "Reset MFA" button
  // share the same SafetyCertificateOutlined icon — distinguished only by
  // the `danger` prop (→ .ant-btn-dangerous class). This targets the
  // non-dangerous one only.
  get viewBindingsButtons() { return this.page.locator('button.ant-btn:not(.ant-btn-dangerous):has(.anticon-safety-certificate)'); }

  // ── Roles tab ────────────────────────────────────────────────────────────

  get newRoleButton()   { return this.page.getByRole('button', { name: /new role/i }); }
  get noRolesMessage()  { return this.page.getByText(/no roles found/i); }
  // Anchor: every role row has exactly one "Permissions" button.
  get rolePermissionButtons() { return this.page.getByRole('button', { name: /^permissions$/i }); }

  // ── Invitations tab ──────────────────────────────────────────────────────

  get noInvitationsMessage() { return this.page.getByText('No pending invitations', { exact: true }); }
  // Anchor: every invitation row has exactly one "Revoke" button.
  get revokeInvitationButtons() { return this.page.getByRole('button', { name: /^revoke$/i }); }

  // ── Service Accounts tab ─────────────────────────────────────────────────

  get newServiceAccountButton()  { return this.page.getByRole('button', { name: /new service account/i }); }
  get noServiceAccountsMessage() { return this.page.getByText('No service accounts', { exact: true }); }
  // Anchor: every service-account row carries a "Machine" tag, unique to
  // that row kind.
  get serviceAccountMachineTags() { return this.page.getByText('Machine', { exact: true }); }

  // ── Send Invitation modal ────────────────────────────────────────────────

  get inviteModal()         { return this.page.locator('.ant-modal-content').filter({ hasText: 'Send Invitation' }); }
  get inviteEmailInput()    { return this.inviteModal.getByLabel(/email address/i); }
  get inviteTenantSelect()  { return this.inviteModal.locator('.ant-select').filter({ hasText: /tenant/i }); }
  get inviteRoleSelect()    { return this.inviteModal.locator('.ant-select').filter({ hasText: /select role/i }); }
  get inviteExpiresSelect() { return this.inviteModal.locator('.ant-select').filter({ hasText: /hours|days/i }); }
  get inviteSubmitButton()  { return this.inviteModal.getByRole('button', { name: /send invitation/i }); }
  get inviteCancelButton()  { return this.inviteModal.getByRole('button', { name: /cancel/i }); }
  get inviteEmailFormItem() { return this.inviteModal.locator('.ant-form-item').filter({ has: this.page.getByLabel(/email address/i) }); }
  get modalFieldErrors()    { return this.page.locator('.ant-form-item-explain-error'); }

  // ── New Role modal ───────────────────────────────────────────────────────

  get roleModal()        { return this.page.locator('.ant-modal-content').filter({ hasText: 'New Role' }); }
  get roleNameInput()     { return this.roleModal.getByLabel(/role name/i); }
  get roleScopeSelect()   { return this.roleModal.locator('.ant-select').filter({ hasText: /select scope/i }); }
  get roleSubmitButton()  { return this.roleModal.getByRole('button', { name: /create role/i }); }
  get roleCancelButton()  { return this.roleModal.getByRole('button', { name: /cancel/i }); }

  // ── Role Bindings modal (per-user) ───────────────────────────────────────

  get bindingsModal()           { return this.page.locator('.ant-modal-content').filter({ hasText: 'Role Bindings' }); }
  get assignRoleDirectlyLabel() { return this.bindingsModal.getByText('Assign role directly', { exact: true }); }
  get bindingTenantSelect()     { return this.bindingsModal.locator('.ant-select').filter({ hasText: /tenant/i }); }
  get bindingRoleSelect()       { return this.bindingsModal.locator('.ant-select').filter({ hasText: /^role$/i }); }
  get bindingAssignButton()     { return this.bindingsModal.getByRole('button', { name: /^assign$/i }); }
  get bindingsCloseButton()     { return this.bindingsModal.getByRole('button', { name: /^close$/i }); }
  // There is no date-picker/expiry input anywhere in this modal — see file header.
  get bindingsDateInputs()      { return this.bindingsModal.locator('input[type="date"], .ant-picker'); }

  // ── New Service Account modal ────────────────────────────────────────────

  get saModal()        { return this.page.locator('.ant-modal-content').filter({ hasText: 'New Service Account' }); }
  get saNameInput()     { return this.saModal.getByLabel(/^name$/i); }
  get saTenantSelect()  { return this.saModal.locator('.ant-select').filter({ hasText: /select tenant/i }); }
  get saSubmitButton()  { return this.saModal.getByRole('button', { name: /^create$/i }); }
  get saCancelButton()  { return this.saModal.getByRole('button', { name: /cancel/i }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(IamPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async switchToUsersTab()           { await this.usersTab.click(); }
  async switchToRolesTab()           { await this.rolesTab.click(); }
  async switchToInvitationsTab()     { await this.invitationsTab.click(); }
  async switchToServiceAccountsTab() { await this.serviceAccountsTab.click(); }

  async getUserRowCount()       { return this.userStatusSwitches.count(); }

  /**
   * The Users list loads asynchronously after the (static) page heading
   * renders, so counting user rows right after `goto()` is racy — it can
   * read 0 while the list API call is still in flight, which then looks
   * like a mismatch against the real ("has users") state once the list
   * finishes loading a moment later. Wait for network idle (this page does
   * not poll continuously) before counting.
   */
  async waitForUsersListSettled() {
    await this.page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});
  }
  async getRoleRowCount()       { return this.rolePermissionButtons.count(); }
  async getInvitationRowCount() { return this.revokeInvitationButtons.count(); }
  async getServiceAccountRowCount() { return this.serviceAccountMachineTags.count(); }

  async openInviteModal() {
    await this.sendInvitationButton.click();
    await this.inviteModal.waitFor({ state: 'visible' });
  }

  async cancelInviteModal() {
    await this.inviteCancelButton.click();
    await this.inviteModal.waitFor({ state: 'hidden' });
  }

  async openNewRoleModal() {
    await this.newRoleButton.click();
    await this.roleModal.waitFor({ state: 'visible' });
  }

  async cancelRoleModal() {
    await this.roleCancelButton.click();
    await this.roleModal.waitFor({ state: 'hidden' });
  }

  /** Opens the Role Bindings modal for the first user row in the current (unfiltered) list. */
  async openBindingsForFirstUser() {
    await this.viewBindingsButtons.first().click();
    await this.bindingsModal.waitFor({ state: 'visible' });
  }

  async closeBindingsModal() {
    await this.bindingsCloseButton.click();
    await this.bindingsModal.waitFor({ state: 'hidden' });
  }

  async openNewServiceAccountModal() {
    await this.newServiceAccountButton.click();
    await this.saModal.waitFor({ state: 'visible' });
  }

  async cancelSaModal() {
    await this.saCancelButton.click();
    await this.saModal.waitFor({ state: 'hidden' });
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectIamPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }
}
