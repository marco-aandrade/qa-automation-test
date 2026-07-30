// @ts-check
import { test as base, expect } from '@playwright/test';
import { IamPage } from '../../../../pages/PraxisPortal/IamPage.js';
import { MsspPortfolioPage } from '../../../../pages/PraxisPortal/MsspPortfolioPage.js';
import { BrandingPage } from '../../../../pages/PraxisPortal/BrandingPage.js';
import { PRAXIS_ROLES, createAuthedTest, BASE_URL } from '../../../../fixtures/praxis-fixtures.js';

// Covers docs/features/ui/Praxis/admin.feature's IAM (users/roles/service
// accounts/invitations), MSSP (tenant portfolio/provisioning), and Branding
// scenarios (UI-observable only) — the Admin "Identity & Access" and
// "Tenant Management" nav groups: IAM (/admin/iam), MSSP Portfolio
// (/admin/mssp), Branding (/admin/branding), plus the public
// /accept-invite page (invitation accept/expiry). Autonomy/SLA/Case
// Governance/AI Budget/parsers/ingestion/webhooks/ai-config/audit
// scenarios in that same Gherkin file are OUT OF SCOPE here — they belong
// to sibling spec files (admin-policies.spec.js,
// admin-operations-and-ingestion.spec.js, admin-platform.spec.js) other
// agents are writing concurrently.
//
// Cross-checked against the live frontend (ai-soc-platform/frontend/app/
// admin/{iam,mssp,branding}/page.tsx, app/admin/mssp/[tenantId]/page.tsx,
// app/onboarding/partner/page.tsx, app/accept-invite/page.tsx). All three
// assigned page objects were written speculatively and did NOT match the
// real DOM — every one of them has been corrected in this same change (see
// each page object's file header for full detail). Highlights:
//   - None of the three admin pages have an `<h1>`. IAM uses a plain
//     `<h2>`, Branding has no heading element at all (just styled
//     Typography.Text), and MSSP's portfolio page uses
//     `<Typography.Title level={3}>` while its tenant-detail page uses a
//     plain `<h2>`.
//   - IAM/Branding are hand-rolled CSS-grid layouts (no `.ant-table-row`,
//     same pattern flagged in cases.spec.js) — MSSP's portfolio table is
//     the one exception and IS a genuine AntD `<Table>`.
//   - The Gherkin's "Admin assigns a role to a user with an expiry date"
//     scenario describes a UserRoleBinding.expires_at that has NO UI
//     control anywhere in this build — the real "Assign role directly"
//     control (in the per-user Role Bindings modal) posts only
//     `{ tenant_node_id, role_id }`. Verified below as an actual DOM gap
//     (asserted absent), not assumed.
//   - There is no "Add Tenant"/provisioning button anywhere on
//     /admin/mssp. Provisioning a new PARTNER tenant is a completely
//     separate 6-step wizard at /onboarding/partner (reachable from the
//     /onboarding hub in the live app), not a modal on the portfolio page.
//   - Branding has no reset-to-default control and no Cancel/Discard
//     button — only "Save Branding". Verified below as an actual DOM gap.
//   - /accept-invite is a public, unauthenticated page (no Praxis login
//     required) — its tests run directly against BASE_URL, not through
//     createAuthedTest().
//
// Every consequential/mutating action below (sending an invitation,
// creating a role, assigning a role binding, creating a service account,
// provisioning a partner tenant, saving a branding change) is opened
// and/or filled, then cancelled/abandoned — nothing here ever actually
// sends a real invitation email, creates a real role/service
// account/tenant, or saves a real branding change. The one exception is
// the /accept-invite flow: accepting an invitation (as opposed to sending
// one) is only ever exercised against operator-supplied, disposable
// tokens gated behind env vars, and is skipped entirely by default.

const IAM_INVITE_TOKEN = process.env.PRAXIS_TEST_IAM_INVITE_TOKEN;
const IAM_INVITE_EXPIRED_TOKEN = process.env.PRAXIS_TEST_IAM_INVITE_EXPIRED_TOKEN;

for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── IAM — Page Load ────────────────────────────────────────────────────

  test.describe(`[${role.name}] IAM — Page Load`, () => {

    test('heading, tabs, and users list are visible', async ({ page }) => {
      const iamPage = new IamPage(page);
      await iamPage.goto();
      await iamPage.expectIamPageVisible();
      await expect(iamPage.usersTab).toBeVisible();
      await expect(iamPage.rolesTab).toBeVisible();
      await expect(iamPage.invitationsTab).toBeVisible();
      await expect(iamPage.serviceAccountsTab).toBeVisible();
      await expect(iamPage.createUserButton).toBeVisible();
      await expect(iamPage.sendInvitationButton).toBeVisible();

      // Users list loads asynchronously after the heading — settle before
      // counting, otherwise this can read a false 0 while the list API
      // call is still in flight.
      await iamPage.waitForUsersListSettled();
      const count = await iamPage.getUserRowCount();
      if (count === 0) {
        await expect(iamPage.noUsersMessage).toBeVisible();
      } else {
        expect(count).toBeGreaterThan(0);
      }
    });
  });

  // ── IAM — Invite a New User (never sent) ────────────────────────────────

  test.describe(`[${role.name}] IAM — Invite User`, () => {

    test('Send Invitation modal opens with Email/Tenant/Role/Expiry fields; Cancel sends nothing', async ({ page }) => {
      const iamPage = new IamPage(page);
      await iamPage.goto();
      await iamPage.switchToInvitationsTab();
      const before = await iamPage.getInvitationRowCount();
      await iamPage.switchToUsersTab();

      await iamPage.openInviteModal();
      await expect(iamPage.inviteEmailInput).toBeVisible();
      await expect(iamPage.inviteTenantSelect).toBeVisible();
      await expect(iamPage.inviteRoleSelect).toBeVisible();
      await expect(iamPage.inviteExpiresSelect).toBeVisible();
      await iamPage.cancelInviteModal();
      await expect(iamPage.inviteModal).not.toBeVisible();

      await iamPage.switchToInvitationsTab();
      expect(await iamPage.getInvitationRowCount()).toBe(before);
    });

    test('submitting the Send Invitation modal empty is blocked by required-field validation', async ({ page }) => {
      const iamPage = new IamPage(page);
      await iamPage.goto();
      await iamPage.openInviteModal();
      await iamPage.inviteSubmitButton.click();
      // Client-side Form.validateFields() rejects before any apiPost call.
      await expect(iamPage.inviteModal).toBeVisible();
      expect(await iamPage.modalFieldErrors.count()).toBeGreaterThan(0);
      await iamPage.cancelInviteModal();
    });

    test('an invalid email format is rejected without sending an invitation', async ({ page }) => {
      const iamPage = new IamPage(page);
      await iamPage.goto();
      await iamPage.openInviteModal();
      await iamPage.inviteEmailInput.fill('not-an-email');
      await iamPage.inviteSubmitButton.click();
      await expect(iamPage.inviteEmailFormItem.locator('.ant-form-item-explain-error')).toBeVisible();
      await expect(iamPage.inviteModal).toBeVisible();
      await iamPage.cancelInviteModal();
    });
  });

  // ── IAM — Create a New Role (never created) ─────────────────────────────

  test.describe(`[${role.name}] IAM — Create Role`, () => {

    test('New Role modal opens with a required Role name field; Cancel creates nothing', async ({ page }) => {
      const iamPage = new IamPage(page);
      await iamPage.goto();
      await iamPage.switchToRolesTab();
      const before = await iamPage.getRoleRowCount();

      await iamPage.openNewRoleModal();
      await expect(iamPage.roleNameInput).toBeVisible();
      await expect(iamPage.roleScopeSelect).toBeVisible();
      await iamPage.roleSubmitButton.click();
      await expect(iamPage.roleModal).toBeVisible();
      expect(await iamPage.modalFieldErrors.count()).toBeGreaterThan(0);

      await iamPage.roleNameInput.fill(`qa-temp-role-never-created-${Date.now()}`);
      await iamPage.cancelRoleModal();
      await expect(iamPage.roleModal).not.toBeVisible();

      await iamPage.switchToRolesTab();
      expect(await iamPage.getRoleRowCount()).toBe(before);
    });
  });

  // ── IAM — Assign a Role to a User (Role Bindings) ───────────────────────

  test.describe(`[${role.name}] IAM — Assign Role to User`, () => {

    test('Role Bindings modal exposes Tenant + Role assignment; there is NO expiry-date field in this build', async ({ page }) => {
      const iamPage = new IamPage(page);
      await iamPage.goto();
      await iamPage.switchToUsersTab();
      const userCount = await iamPage.getUserRowCount();
      test.skip(userCount === 0, 'No users in environment to open Role Bindings for');

      await iamPage.openBindingsForFirstUser();
      await expect(iamPage.assignRoleDirectlyLabel).toBeVisible();
      await expect(iamPage.bindingTenantSelect).toBeVisible();
      await expect(iamPage.bindingRoleSelect).toBeVisible();
      await expect(iamPage.bindingAssignButton).toBeVisible();
      // The Gherkin scenario ("Admin assigns a role to a user with an
      // expiry date") describes a UserRoleBinding.expires_at field that
      // does not exist anywhere in this modal — verified directly rather
      // than assumed, per addBinding() only POSTing tenant_node_id+role_id.
      expect(await iamPage.bindingsDateInputs.count()).toBe(0);
      // Assign is left disabled (no tenant/role picked) — never clicked regardless.
      await iamPage.closeBindingsModal();
    });
  });

  // ── IAM — Create a Service Account (never created) ──────────────────────

  test.describe(`[${role.name}] IAM — Create Service Account`, () => {

    test('New Service Account modal opens with required Name + Tenant fields; Cancel creates nothing', async ({ page }) => {
      const iamPage = new IamPage(page);
      await iamPage.goto();
      await iamPage.switchToServiceAccountsTab();
      const before = await iamPage.getServiceAccountRowCount();

      await iamPage.openNewServiceAccountModal();
      await expect(iamPage.saNameInput).toBeVisible();
      await expect(iamPage.saTenantSelect).toBeVisible();
      await iamPage.saSubmitButton.click();
      // Required: name + tenant_node_id. A real service account creation
      // returns a one-time-only API key/secret — never submitted for real.
      await expect(iamPage.saModal).toBeVisible();
      expect(await iamPage.modalFieldErrors.count()).toBeGreaterThan(0);

      await iamPage.saNameInput.fill(`qa-temp-sa-never-created-${Date.now()}`);
      await iamPage.cancelSaModal();
      await expect(iamPage.saModal).not.toBeVisible();

      await iamPage.switchToServiceAccountsTab();
      expect(await iamPage.getServiceAccountRowCount()).toBe(before);
    });
  });

  // ── MSSP Portfolio — Page Load ───────────────────────────────────────────

  test.describe(`[${role.name}] MSSP Portfolio — Page Load`, () => {

    test('heading, portfolio stats, and the tenant table are visible', async ({ page }) => {
      const msspPage = new MsspPortfolioPage(page);
      await msspPage.goto();

      const isUnavailable = await msspPage.portfolioUnavailableMessage.isVisible().catch(() => false);
      test.skip(isUnavailable, 'Portfolio data unavailable for this role/environment');

      await expect(msspPage.totalTenantsCard).toBeVisible();
      await expect(msspPage.avgHealthScoreCard).toBeVisible();
      await expect(msspPage.totalOpenCard).toBeVisible();
      await expect(msspPage.criticalOpenCard).toBeVisible();
      await expect(msspPage.atRiskTenantsCard).toBeVisible();

      const count = await msspPage.getTenantRowCount();
      if (count === 0) {
        await expect(msspPage.emptyTablePlaceholder).toBeVisible();
      } else {
        expect(count).toBeGreaterThan(0);
      }
    });
  });

  // ── MSSP Portfolio — Viewing a Specific Tenant ──────────────────────────

  test.describe(`[${role.name}] MSSP Portfolio — Tenant Detail`, () => {

    test('opening a tenant row shows its KPI cards and incidents list', async ({ page }) => {
      const msspPage = new MsspPortfolioPage(page);
      await msspPage.goto();
      const isUnavailable = await msspPage.portfolioUnavailableMessage.isVisible().catch(() => false);
      test.skip(isUnavailable, 'Portfolio data unavailable for this role/environment');

      const count = await msspPage.getTenantRowCount();
      test.skip(count === 0, 'No tenants in environment to view details for');

      await msspPage.openFirstTenant();
      await expect(msspPage.tenantDetailHeading).toBeVisible();
      await expect(msspPage.backToPortfolioButton).toBeVisible();
      await expect(msspPage.incidentsHeading).toBeVisible();
      // Incidents render either a populated list or the documented empty
      // state — soft-check, same convention as cases.spec.js's Timeline test.
      const hasEmpty = await msspPage.noIncidentsMessage.isVisible().catch(() => false);
      const hasRows = await page.getByText(/ago$|just now/i).first().isVisible().catch(() => false);
      expect(hasEmpty || hasRows).toBeTruthy();
    });
  });

  // ── MSSP Portfolio — Provisioning a New Partner Tenant (never provisioned) ─
  //
  // No "Add Tenant" control exists on /admin/mssp itself — the real
  // provisioning flow is the 6-step wizard at /onboarding/partner. This
  // suite never advances past step 1's required-field validation, and
  // never clicks the final "Go-live" button that would actually call
  // provisioning — see file header comment.

  test.describe(`[${role.name}] MSSP Portfolio — Provision New Partner Tenant`, () => {

    test('Partner Onboarding wizard requires Partner display name and Business model before advancing', async ({ page }) => {
      const msspPage = new MsspPortfolioPage(page);
      await msspPage.gotoPartnerWizard();
      await expect(msspPage.wizardStepsIndicator).toBeVisible();
      await expect(msspPage.partnerDisplayNameInput).toBeVisible();
      await expect(msspPage.businessModelSelect).toBeVisible();

      await msspPage.wizardNextButton.click();
      // Client-side validation blocks advancing to step 2 — still on the
      // Profile step, still showing the same required fields.
      expect(await msspPage.wizardFieldErrors.count()).toBeGreaterThan(0);
      await expect(msspPage.partnerDisplayNameInput).toBeVisible();
      await expect(page).toHaveURL(/\/onboarding\/partner/);

      // Abandon the draft — never complete the wizard or reach "Go-live".
      await msspPage.goto();
      await msspPage.expectPortfolioPageVisible();
    });
  });

  // ── Branding — Page Load ─────────────────────────────────────────────────

  test.describe(`[${role.name}] Branding — Page Load`, () => {

    test('current branding settings (logo, colors, copy) are visible', async ({ page }) => {
      const brandingPage = new BrandingPage(page);
      await brandingPage.goto();
      await brandingPage.expectBrandingPageVisible();
      await brandingPage.expectLivePreviewVisible();
      await expect(brandingPage.displayNameInput).toBeVisible();
      await expect(brandingPage.logoUrlInput).toBeVisible();
      await expect(brandingPage.faviconUrlInput).toBeVisible();
      await expect(brandingPage.primaryColorInput).toBeVisible();
      await expect(brandingPage.secondaryColorInput).toBeVisible();
      await expect(brandingPage.ctaColorInput).toBeVisible();
      await expect(brandingPage.loginCopyInput).toBeVisible();
      await expect(brandingPage.supportEmailInput).toBeVisible();
      await expect(brandingPage.supportUrlInput).toBeVisible();
      await expect(brandingPage.customDomainInput).toBeVisible();
      await expect(brandingPage.saveButton).toBeVisible();
    });
  });

  // ── Branding — Customize Tenant Branding (discard only, never saved) ────

  test.describe(`[${role.name}] Branding — Customize`, () => {

    test('logo upload control and the three color pickers are present', async ({ page }) => {
      const brandingPage = new BrandingPage(page);
      await brandingPage.goto();
      await expect(brandingPage.uploadLogoButton).toBeVisible();
      await expect(brandingPage.logoFileInput).toBeAttached();
      await expect(brandingPage.primaryColorInput).toBeVisible();
      await expect(brandingPage.secondaryColorInput).toBeVisible();
      await expect(brandingPage.ctaColorInput).toBeVisible();
    });

    test('editing a field updates the live preview locally; reloading without saving discards it', async ({ page }) => {
      const brandingPage = new BrandingPage(page);
      await brandingPage.goto();
      const original = await brandingPage.loginCopyInput.inputValue();
      const draftValue = `QA draft copy — never saved (${Date.now()})`;

      await brandingPage.loginCopyInput.fill(draftValue);
      // Live preview reflects the in-flight, unsaved form state.
      await expect(brandingPage.livePreview).toContainText(draftValue);

      // "Save Branding" is deliberately never clicked — reloading the page
      // (instead of saving) is this suite's cancel/discard equivalent for
      // a page with no explicit Cancel button.
      await brandingPage.goto();
      await expect(brandingPage.loginCopyInput).toHaveValue(original);
    });
  });

  // ── Branding — "update replaces existing branding" / reset-to-default ───

  test.describe(`[${role.name}] Branding — Reset to Default`, () => {

    test('there is no reset-to-default control in this build', async ({ page }) => {
      const brandingPage = new BrandingPage(page);
      await brandingPage.goto();
      // Verified directly (not assumed): no button anywhere on this page
      // resets/restores default branding — "Save Branding" is the only
      // action control that exists.
      expect(await brandingPage.resetToDefaultButton.count()).toBe(0);
    });
  });
}

// ── Accept Invite (public, unauthenticated) — invitation accept/expiry ─────
//
// /accept-invite requires no Praxis login at all, so these run directly
// against BASE_URL rather than through createAuthedTest(). Only the
// negative/shape-only paths run by default (missing token, form-renders,
// client-side password-mismatch validation, and rejection of a bogus
// token). The genuine "accept a valid pending invitation" and "expired
// invitation is rejected" scenarios need a real token that this suite
// refuses to generate itself (that would require actually sending an
// invitation — forbidden elsewhere in this file) — those two are gated
// behind operator-supplied env vars and skipped by default.

base.describe('Accept Invite — invitation accept/expiry', () => {

  base('missing token shows an "Invalid invitation link" error; the account form never renders', async ({ page }) => {
    await page.goto(`${BASE_URL}/accept-invite`);
    await expect(page.getByText('Invalid invitation link', { exact: true })).toBeVisible();
    expect(await page.getByLabel(/full name/i).count()).toBe(0);
  });

  base('a token in the URL renders the account-creation form', async ({ page }) => {
    await page.goto(`${BASE_URL}/accept-invite?token=qa-shape-check-${Date.now()}`);
    await expect(page.getByText("You've been invited", { exact: true })).toBeVisible();
    await expect(page.getByLabel(/full name/i)).toBeVisible();
    await expect(page.getByLabel(/^password$/i)).toBeVisible();
    await expect(page.getByLabel(/confirm password/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /create account/i })).toBeVisible();
    // Never submitted — no request of any kind is made for this shape check.
  });

  base('mismatched passwords are rejected client-side before any request is made', async ({ page }) => {
    await page.goto(`${BASE_URL}/accept-invite?token=qa-mismatch-check-${Date.now()}`);
    await page.getByLabel(/full name/i).fill('QA Automated Check');
    await page.getByLabel(/^password$/i).fill('TestPassword123!');
    await page.getByLabel(/confirm password/i).fill('DoesNotMatch456!');
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page.locator('.ant-message-error')).toContainText(/passwords do not match/i);
    // Confirmed in AcceptInviteForm's handleSubmit(): the mismatch check
    // returns before apiPost is ever called — zero network calls made.
  });

  base('an unknown/bogus token is rejected — never creates an account', async ({ page }) => {
    await page.goto(`${BASE_URL}/accept-invite?token=qa-invalid-token-${Date.now()}`);
    await page.getByLabel(/full name/i).fill('QA Automated Check');
    await page.getByLabel(/^password$/i).fill('TestPassword123!');
    await page.getByLabel(/confirm password/i).fill('TestPassword123!');
    await page.getByRole('button', { name: /create account/i }).click();
    // A nonexistent token can never resolve to a real UserInvitation, so
    // this safely stands in for the Gherkin's "expired token" rejection
    // when no real expired token is configured (see the env-gated test
    // below for the literal scenario).
    await expect(page.getByText('Account created!', { exact: true })).not.toBeVisible();
    await expect(page).toHaveURL(/\/accept-invite/);
  });

  base('a known-expired invitation token is rejected', async ({ page }) => {
    base.skip(!IAM_INVITE_EXPIRED_TOKEN, 'Set PRAXIS_TEST_IAM_INVITE_EXPIRED_TOKEN to a real, already-expired invitation token to run this test');
    await page.goto(`${BASE_URL}/accept-invite?token=${IAM_INVITE_EXPIRED_TOKEN}`);
    await page.getByLabel(/full name/i).fill('QA Automated Check');
    await page.getByLabel(/^password$/i).fill('TestPassword123!');
    await page.getByLabel(/confirm password/i).fill('TestPassword123!');
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page.getByText('Account created!', { exact: true })).not.toBeVisible();
  });

  // This is the only test in the whole file that creates a real record on
  // success — an actual Praxis user account — and it only runs when an
  // operator has explicitly provisioned a disposable, real pending
  // invitation token for this exact purpose.
  base('a valid pending invitation can be accepted, creating the invited account', async ({ page }) => {
    base.skip(!IAM_INVITE_TOKEN, 'Set PRAXIS_TEST_IAM_INVITE_TOKEN to a real, disposable, still-pending invitation token to run this test (this test WILL create a real user account)');
    await page.goto(`${BASE_URL}/accept-invite?token=${IAM_INVITE_TOKEN}`);
    await page.getByLabel(/full name/i).fill(`QA Automated Accept ${Date.now()}`);
    await page.getByLabel(/^password$/i).fill('TestPassword123!');
    await page.getByLabel(/confirm password/i).fill('TestPassword123!');
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page.getByText('Account created!', { exact: true })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole('button', { name: /go to login/i })).toBeVisible();
  });
});
