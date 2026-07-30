// @ts-check
import { test as base, expect } from '@playwright/test';
import { OnboardingPage } from '../../../../pages/PraxisPortal/OnboardingPage.js';
import { PortalTokenPage } from '../../../../pages/PraxisPortal/PortalTokenPage.js';
import { CommunicationPlanPage } from '../../../../pages/PraxisPortal/CommunicationPlanPage.js';
import { ApiSettingsPage } from '../../../../pages/PraxisPortal/ApiSettingsPage.js';
import { PRAXIS_ROLES, createAuthedTest } from '../../../../fixtures/praxis-fixtures.js';

// Covers docs/features/ui/Praxis/onboarding_and_portal.feature's remaining
// onboarding/portal surfaces — UI-observable scenarios only. Already covered
// elsewhere and deliberately NOT duplicated here:
//   - Companies / Billing            -> VijilanSIEM/companies.spec.js, billing.spec.js
//   - Todo lists                     -> VijilanSIEM/todo-list.spec.js
//   - /accept-invite (accept/expiry) -> Admin/admin-iam-and-tenant.spec.js
//   - Partner wizard step-1 required-field validation ("Partner display
//     name"/"Business model" block advancing) -> already asserted in
//     Admin/admin-iam-and-tenant.spec.js's MSSP Portfolio section (reused
//     that context, not repeated verbatim here).
//   - "Using a communication plan during an escalation" -> implicitly
//     covered by Respond/cases.spec.js's Escalate test; only the templates
//     library itself (or, per the real frontend, the per-company plan
//     editor) is covered here.
//
// Cross-checked against the live frontend (ai-soc-platform/frontend):
// app/onboarding/{page,partner/page,customer/page}.tsx,
// app/profile/page.tsx (not exercised here — no scenario in this feature
// file maps to it), app/portal/[token]/page.tsx,
// app/communication-plan/page.tsx, app/api-settings/page.tsx. Every
// existing page object touched here was written speculatively and has been
// corrected against the real DOM — see each page object's file header for
// full detail. The highlights that shape the tests below:
//   - Both onboarding wizards bootstrap a resumable OnboardingDraft on
//     mount (POST .../start) — harmless, uncommitted rows, never a real
//     tenant. Only the final "Go-live" button provisions a real tenant +
//     Profile + SLA + AI budget defaults; NEVER clicked anywhere below.
//     Abandoning mid-wizard (navigating away) is this suite's cancel
//     convention here, since neither wizard has an explicit Cancel button.
//   - `/onboarding/partner` is platform-admin-only on the *backend* (hidden
//     from the nav for non-platform-admins) but is NOT front-gated by
//     AuthGuard, and the wizard's own step-save calls no-op silently on a
//     failed PATCH rather than surfacing an error — so full step-by-step
//     UI navigation is exercised for every role in PRAXIS_ROLES below
//     regardless of which role actually holds platform-admin rights.
//   - The public Portal (`/portal/[token]`) is genuinely unauthenticated
//     (confirmed in AuthGuard.tsx's PUBLIC_PREFIXES) — those tests use a
//     plain `base` test against BASE_URL directly, never createAuthedTest().
//     It is also NOT the "detections and tickets" dashboard the Gherkin
//     describes (a single Case Cinema summary instead), and it is NOT
//     strictly read-only either — a public "Post comment" control is an
//     intentional, always-available write path, and Approve/Reject render
//     for authorized viewers. See PortalTokenPage.js's header for the full
//     writeup of this mismatch; the read-only assertion below is scoped to
//     what's actually true (no case-editing controls), not the Gherkin's
//     broader claim.
//   - Communication Plan is NOT a templates library — it's a per-company
//     escalation-plan editor (one plan per company via a company picker).
//   - API Settings is NOT Vijilan-only — any authenticated user can load
//     it; Vijilan additionally sees a partner picker (their own partner is
//     resolved automatically for Partner/Customer-tier users).

const CUSTOMER_DRAFT_TOKEN = process.env.PRAXIS_TEST_ONBOARDING_CUSTOMER_DRAFT_TOKEN;
const PORTAL_TOKEN         = process.env.PRAXIS_TEST_PORTAL_TOKEN;
// Reused from companies.spec.js/etc. — any known subscriber/company name.
const TEST_SUBSCRIBER      = process.env.PRAXIS_TEST_SUBSCRIBER;

for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Onboarding Hub — Page Load ───────────────────────────────────────────

  test.describe(`[${role.name}] Onboarding Hub — Page Load`, () => {

    test('both onboarding entry points are visible', async ({ page }) => {
      const onboardingPage = new OnboardingPage(page);
      await onboardingPage.goto();
      await onboardingPage.expectHubVisible();
      await expect(onboardingPage.onboardPartnerCard).toBeVisible();
      await expect(onboardingPage.onboardCustomerCard).toBeVisible();
    });
  });

  // ── Partner Onboarding Wizard ────────────────────────────────────────────

  test.describe(`[${role.name}] Partner Onboarding Wizard`, () => {

    test('loads with the Profile step and its fields', async ({ page }) => {
      const onboardingPage = new OnboardingPage(page);
      await onboardingPage.gotoPartnerWizard();
      await onboardingPage.expectWizardVisible();
      await expect(onboardingPage.partnerDisplayNameInput).toBeVisible();
      await expect(onboardingPage.businessModelSelect).toBeVisible();
      await expect(onboardingPage.regionsSelect).toBeVisible();
      await expect(onboardingPage.certificationsSelect).toBeVisible();
    });

    // Full step-by-step walkthrough with valid data at every step — never
    // reaches "Go-live". Abandoning the draft by navigating away is this
    // suite's discard-without-provisioning convention.
    test('advances through every step with valid data and is abandoned before Go-live', async ({ page }) => {
      const onboardingPage = new OnboardingPage(page);
      await onboardingPage.gotoPartnerWizard();

      // Step 1 — Profile
      await onboardingPage.partnerDisplayNameInput.fill(`QA Draft Partner ${Date.now()}`);
      await onboardingPage.businessModelSelect.click();
      await page.locator('.ant-select-dropdown:visible').getByText('MSSP', { exact: false }).first().click();
      await onboardingPage.clickNext();

      // Step 2 — Operating model
      await expect(onboardingPage.coverageTierSelect).toBeVisible();
      await expect(onboardingPage.aiAutonomyPostureSelect).toBeVisible();
      await expect(onboardingPage.dailyAiCapInput).toBeVisible();
      await onboardingPage.clickNext();

      // Step 3 — Managed customers
      await expect(onboardingPage.managedCustomersTextarea).toBeVisible();
      await onboardingPage.managedCustomersTextarea.fill('QA Test Customer, qa@example.com');
      await onboardingPage.clickNext();

      // Step 4 — Integrations
      await expect(onboardingPage.integrationCheckbox('crowdstrike')).toBeVisible();
      await onboardingPage.clickNext();

      // Step 5 — Escalation
      await expect(onboardingPage.contactNameInput(0)).toBeVisible();
      await onboardingPage.contactEmailInput(0).fill('qa-escalation@example.com');
      await onboardingPage.clickNext();

      // Step 6 — Branding (final step)
      await expect(onboardingPage.primaryColorInput).toBeVisible();
      await expect(onboardingPage.secondaryColorInput).toBeVisible();
      await expect(onboardingPage.logoUrlInput).toBeVisible();
      await expect(onboardingPage.brandingPreview).toBeVisible();
      await expect(onboardingPage.goLiveButton).toBeVisible();
      // Deliberately never clicked — see file header. Abandon the draft.
      await onboardingPage.goto();
      await onboardingPage.expectHubVisible();
    });

    test('Back navigates to the previous step without losing the wizard', async ({ page }) => {
      const onboardingPage = new OnboardingPage(page);
      await onboardingPage.gotoPartnerWizard();
      await onboardingPage.partnerDisplayNameInput.fill(`QA Draft Partner ${Date.now()}`);
      await onboardingPage.businessModelSelect.click();
      await page.locator('.ant-select-dropdown:visible').getByText('MSSP', { exact: false }).first().click();
      await onboardingPage.clickNext();
      await expect(onboardingPage.coverageTierSelect).toBeVisible();

      await onboardingPage.clickBack();
      await expect(onboardingPage.partnerDisplayNameInput).toBeVisible();
      await expect(page).toHaveURL(/\/onboarding\/partner/);
    });
  });

  // ── Customer Onboarding Wizard ───────────────────────────────────────────

  test.describe(`[${role.name}] Customer Onboarding Wizard`, () => {

    test('loads with the Organization step and its fields', async ({ page }) => {
      const onboardingPage = new OnboardingPage(page);
      await onboardingPage.gotoCustomerWizard();
      await onboardingPage.expectWizardVisible();
      await expect(onboardingPage.orgNameInput).toBeVisible();
      await expect(onboardingPage.industrySelect).toBeVisible();
      await expect(onboardingPage.dataSensitivitySelect).toBeVisible();
    });

    // Not covered elsewhere (the admin-iam-and-tenant.spec.js validation
    // test only exercises the Partner wizard's step 1).
    test('submitting the Organization step empty is blocked by required-field validation', async ({ page }) => {
      const onboardingPage = new OnboardingPage(page);
      await onboardingPage.gotoCustomerWizard();
      await onboardingPage.clickNext();
      expect(await onboardingPage.fieldErrors.count()).toBeGreaterThan(0);
      await expect(onboardingPage.orgNameInput).toBeVisible();
      await expect(page).toHaveURL(/\/onboarding\/customer/);
    });

    test('advances through every step with valid data and is abandoned before Go-live', async ({ page }) => {
      const onboardingPage = new OnboardingPage(page);
      await onboardingPage.gotoCustomerWizard();

      // Step 1 — Organization
      await onboardingPage.orgNameInput.fill(`QA Draft Customer ${Date.now()}`);
      await onboardingPage.clickNext();

      // Step 2 — Users & roles
      await expect(onboardingPage.userEmailInput(0)).toBeVisible();
      await onboardingPage.userEmailInput(0).fill('qa-user@example.com');
      await onboardingPage.clickNext();

      // Step 3 — Data sources
      await expect(onboardingPage.dataSourceCheckbox('EDR')).toBeVisible();
      await onboardingPage.clickNext();

      // Step 4 — Asset inventory
      await expect(onboardingPage.assetNameInput(0)).toBeVisible();
      await onboardingPage.assetNameInput(0).fill('qa-test-host.example.com');
      await onboardingPage.clickNext();

      // Step 5 — Escalation
      await expect(onboardingPage.contactEmailInput(0)).toBeVisible();
      await onboardingPage.contactEmailInput(0).fill('qa-escalation@example.com');
      await onboardingPage.clickNext();

      // Step 6 — Compliance & autonomy (final step)
      await expect(onboardingPage.autonomyAlert).toBeVisible();
      await expect(onboardingPage.customerAiAutonomyPostureSelect).toBeVisible();
      await expect(onboardingPage.customerDailyAiCapInput).toBeVisible();
      await expect(onboardingPage.provisioningNoticeTag).toBeVisible();
      await expect(onboardingPage.goLiveButton).toBeVisible();
      // Deliberately never clicked — see file header. Abandon the draft.
      await onboardingPage.goto();
      await onboardingPage.expectHubVisible();
    });

    test('resuming a draft skips already-completed steps', async ({ page }) => {
      test.skip(!CUSTOMER_DRAFT_TOKEN, 'Set PRAXIS_TEST_ONBOARDING_CUSTOMER_DRAFT_TOKEN to a real, in-progress (not yet completed) customer onboarding draft token to run this test');
      const onboardingPage = new OnboardingPage(page);
      await onboardingPage.gotoCustomerWizardDraft(CUSTOMER_DRAFT_TOKEN);
      // The wizard resumes at the draft's saved current_step rather than
      // restarting at step 1 — confirmed via CustomerWizardPage's
      // `setStep(Math.max(0, (d.current_step || 1) - 1))` on load.
      await expect(onboardingPage.activeStepTitle).not.toContainText('Organization');
    });
  });
}

// ── Public Portal (unauthenticated, token-gated) ────────────────────────────
//
// /portal/[token] requires no Praxis login at all — runs directly against
// BASE_URL, never through createAuthedTest(). See file header for the
// documented mismatches against the Gherkin's "detections and tickets" /
// blanket "read-only" framing.

base.describe('Portal — public token-gated access', () => {

  base('an unknown/bogus token shows the "Link unavailable" error and no case data', async ({ page }) => {
    const portalPage = new PortalTokenPage(page);
    await portalPage.goto(`qa-invalid-portal-token-${Date.now()}`);
    await portalPage.expectLinkUnavailable();
    await expect(portalPage.linkUnavailableDescription).toBeVisible();
    await expect(portalPage.brandLabel).not.toBeVisible();
  });

  base('a valid token renders the read-only case summary with no case-editing controls', async ({ page }) => {
    base.skip(!PORTAL_TOKEN, 'Set PRAXIS_TEST_PORTAL_TOKEN to a real, active portal access token to run this test');
    const portalPage = new PortalTokenPage(page);
    await portalPage.goto(PORTAL_TOKEN);
    await portalPage.expectCaseSummaryVisible();
    expect(await portalPage.caseTags.count()).toBeGreaterThanOrEqual(3); // case_key, priority, status
    expect(await portalPage.expectNoCaseEditingControls()).toBe(true);
  });

  base('Post Comment and (when authorized) Approve/Reject are real, intentional write paths — not a read-only bug', async () => {
    base.skip(true, 'Confirmed against app/portal/[token]/page.tsx: a "Post comment" control is always rendered for any holder of a valid token (POSTs /portal/{token}/comment) and is a deliberate feature, not an oversight; Approve/Reject additionally render when viewer.can_approve is true and fire immediately with no confirmation step. The Gherkin\'s blanket "Portal access is read-only for customers" claim does not hold for these controls — only case-editing (no edit/delete controls exist) is genuinely read-only. Approve/Reject are never clicked in this suite regardless (same "fires immediately, assert-only" convention as Cases\' bulk Assign/Resolve).');
  });

  base('Approve/Reject, when present, are asserted visible and never clicked', async ({ page }) => {
    base.skip(!PORTAL_TOKEN, 'Set PRAXIS_TEST_PORTAL_TOKEN to a real, active portal access token (belonging to a viewer with can_approve=true) to run this test');
    const portalPage = new PortalTokenPage(page);
    await portalPage.goto(PORTAL_TOKEN);
    await portalPage.expectCaseSummaryVisible();
    const canApprove = await portalPage.approveButton.isVisible().catch(() => false);
    base.skip(!canApprove, 'This token\'s viewer is not authorized to approve/reject');
    await expect(portalPage.approveButton).toBeVisible();
    await expect(portalPage.rejectButton).toBeVisible();
    // Deliberately never clicked — see file header.
  });
});

// ── Communication Plan (per-company escalation plan editor) ────────────────

for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  test.describe(`[${role.name}] Communication Plan — Page Load`, () => {

    test('page and company picker are visible; no company selected shows the empty state', async ({ page }) => {
      const commPlanPage = new CommunicationPlanPage(page);
      await commPlanPage.goto();
      await commPlanPage.expectPageVisible();
      await commPlanPage.expectEmptyState();
    });
  });

  test.describe(`[${role.name}] Communication Plan — Per-Company Plan`, () => {

    test('selecting a known company loads its plan (or create-mode form); Save is never clicked', async ({ page }) => {
      test.skip(!TEST_SUBSCRIBER, 'Set PRAXIS_TEST_SUBSCRIBER to a real company name to run this test');
      const commPlanPage = new CommunicationPlanPage(page);
      await commPlanPage.goto();
      await commPlanPage.selectCompany(TEST_SUBSCRIBER);

      // Either an existing plan loaded, or the create-mode defaults did —
      // either way the same form renders (see file header note: this is a
      // single-plan editor, not a templates library).
      const hasExistingPlan = await commPlanPage.editingPlanLabel.isVisible().catch(() => false);
      const isCreateMode = await commPlanPage.noPlanYetMessage.isVisible().catch(() => false);
      expect(hasExistingPlan || isCreateMode).toBeTruthy();

      await expect(commPlanPage.firstPointOfContactSelect).toBeVisible();
      await expect(commPlanPage.notificationListSelect).toBeVisible();
      await expect(commPlanPage.addEmergencyContactButton).toBeVisible();
      await expect(commPlanPage.afterHoursProtocolTextarea).toBeVisible();
      await expect(commPlanPage.weekendHolidaysProtocolTextarea).toBeVisible();
      await expect(commPlanPage.saveButton).toBeVisible();
      // Deliberately never clicked — this would create/update a real
      // company's escalation configuration. Navigate away instead.
      await commPlanPage.goto();
      await commPlanPage.expectPageVisible();
    });

    test('there is no separate communication-plan templates library in this build', async () => {
      test.skip(true, 'Confirmed against app/communication-plan/page.tsx: this is a per-company plan editor (one plan per company via a company picker), not a list of reusable templates — the Gherkin\'s "communication plan template #2" has no corresponding entity anywhere in this frontend.');
    });
  });

  // ── API Settings ──────────────────────────────────────────────────────────

  test.describe(`[${role.name}] API Settings — Page Load`, () => {

    test('page loads; Vijilan sees a partner picker, Partner sees their own key directly', async ({ page }) => {
      const apiSettingsPage = new ApiSettingsPage(page);
      await apiSettingsPage.goto();
      await apiSettingsPage.expectPageVisible();

      if (role.name === 'Vijilan') {
        await expect(apiSettingsPage.partnerSelector).toBeVisible();
        await expect(apiSettingsPage.selectPartnerPrompt).toBeVisible();
      } else {
        // Partner-tier: own partner resolved automatically, no picker shown.
        await expect(apiSettingsPage.partnerSelector).toHaveCount(0);
      }
    });
  });

  test.describe(`[${role.name}] API Settings — View & Regenerate (never mutated)`, () => {

    test('current settings are visible; regenerating (or first-time generation) is opened/asserted but never confirmed', async ({ page }) => {
      const apiSettingsPage = new ApiSettingsPage(page);
      await apiSettingsPage.goto();

      if (role.name === 'Vijilan') {
        const optionCount = await apiSettingsPage.getPartnerOptionCount();
        test.skip(optionCount === 0, 'No partners available to select in this environment');
        await apiSettingsPage.selectFirstPartner();
      }

      const hasKey = await apiSettingsPage.sharedKeyCardTitle.isVisible().catch(() => false);
      test.skip(!hasKey && !(await apiSettingsPage.noKeyMessage.isVisible().catch(() => false)), 'Neither the has-key nor no-key state rendered — nothing to assert');

      if (hasKey) {
        await expect(apiSettingsPage.rotateWarningAlert).toBeVisible();
        await expect(apiSettingsPage.sharedKeyTextarea).toBeVisible();
        await expect(apiSettingsPage.copyButton).toBeVisible();
        await apiSettingsPage.openRegenerateConfirm();
        await expect(apiSettingsPage.regeneratePopconfirm).toContainText('Regenerate API token?');
        await apiSettingsPage.cancelRegenerate();
        await expect(apiSettingsPage.regeneratePopconfirm).not.toBeVisible();
      } else {
        // No confirmation step exists on first-time generation at all —
        // assert-only, never clicked (see file header).
        await expect(apiSettingsPage.noKeyMessage).toBeVisible();
        await expect(apiSettingsPage.generateApiTokenButton).toBeVisible();
      }
    });
  });
}
