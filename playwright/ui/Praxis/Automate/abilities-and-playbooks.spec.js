// @ts-check
import { expect } from '@playwright/test';
import { AbilitiesPage } from '../../../../pages/PraxisPortal/AbilitiesPage.js';
import { PlaybooksPage } from '../../../../pages/PraxisPortal/PlaybooksPage.js';
import { PRAXIS_ROLES, createAuthedTest } from '../../../../fixtures/praxis-fixtures.js';

// Covers docs/features/ui/Praxis/abilities_and_playbooks.feature —
// UI-observable scenarios only. The Gherkin is written entirely at the
// HTTP/API level (every scenario is "they GET/POST/PATCH ..."); this file
// implements only what actually surfaces in the frontend, cross-checked
// against frontend/app/abilities/page.tsx, frontend/app/abilities/[slug]/
// page.tsx, frontend/app/admin/playbooks/page.tsx, and the corresponding
// backend routes (app/api/routes/abilities.py, app/api/routes/workflows.py)
// in ../ai-soc-platform. Several Gherkin scenarios have NO UI counterpart at
// all in this build and are written below as documented `test.skip()`s
// rather than invented selectors — see inline comments at each one:
//   - "Admin creates/updates a custom ability" — no create/edit form exists
//     anywhere in the frontend for any role. POST /api/v1/abilities and a
//     tenant-override PATCH exist on the backend, but abilitiesApi.ts only
//     exports listAbilities/getAbility/getAbilityBySlug/testInvokeAbility/
//     setTenantOverride — nothing calls a create/generic-update endpoint.
//   - "Filter abilities by category" and "filter by risk level" — the only
//     filters actually rendered are Integration, MITRE technique, Autonomy,
//     Reversibility, and Blast radius (confirmed in abilities/page.tsx).
//     There is no Category or risk_level/impact_level Select anywhere.
//   - "Platform admin views /admin/abilities" — that route is a bare
//     `redirect("/abilities")` (Phase 3.5 catalog consolidation); it is not
//     a distinct page.
//   - "Playbook template changes do not affect already-instantiated
//     workflows" — verifying this for real would require actually mutating
//     a template's graph, which this suite never does (assert-then-cancel
//     only, per the project's hard rule against real mutations).
//
// SECURITY NOTE (flagged per this UI-observable behavior, not fixed here):
// the bulk "Disable" / "Raise to manual_only" toolbar on /abilities and the
// per-ability "Tenant override" tab are NOT hidden or disabled in the
// frontend for non-platform-admin users, even though the backend's
// `set_tenant_override` (abilities.py) hard-403s anyone who isn't
// `is_platform_admin`. The frontend silently eats the resulting failures
// via `Promise.allSettled` and shows a generic "N of M succeeded" warning
// rather than gating the controls up front. See the "non-admin" tests below.
//
// Every consequential/mutating control in this file (bulk Disable/Raise,
// tenant override Switch/Select, playbook instantiate) is opened/asserted
// and then cancelled or simply never interacted with — nothing here ever
// actually disables a real ability, changes a real tenant policy, or
// instantiates a real workflow.

const TEST_ABILITY_SLUG             = process.env.PRAXIS_TEST_ABILITY_SLUG;
const TEST_ABILITY_HIGH_IMPACT_SLUG = process.env.PRAXIS_TEST_ABILITY_HIGH_IMPACT_SLUG;
const TEST_ABILITY_AUTO_EXEC_SLUG   = process.env.PRAXIS_TEST_ABILITY_AUTO_EXECUTE_SLUG;
const TEST_ABILITY_PROVIDER         = process.env.PRAXIS_TEST_ABILITY_PROVIDER;
const TEST_ABILITY_SEARCH_TERM      = process.env.PRAXIS_TEST_ABILITY_SEARCH_TERM;
const TEST_PLAYBOOK_TEMPLATE_NAME   = process.env.PRAXIS_TEST_PLAYBOOK_TEMPLATE_NAME;

for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Abilities — Page Load ──────────────────────────────────────────────

  test.describe(`[${role.name}] Abilities — Page Load`, () => {

    test('heading, search, and all five filters are visible', async ({ page }) => {
      const abilitiesPage = new AbilitiesPage(page);
      await abilitiesPage.goto();
      await abilitiesPage.expectAbilitiesPageVisible();
      await expect(abilitiesPage.searchInput).toBeVisible();
      await expect(abilitiesPage.integrationFilter).toBeVisible();
      await expect(abilitiesPage.mitreFilter).toBeVisible();
      await expect(abilitiesPage.autonomyFilter).toBeVisible();
      await expect(abilitiesPage.reversibilityFilter).toBeVisible();
      await expect(abilitiesPage.blastRadiusFilter).toBeVisible();
      const count = await abilitiesPage.getRowCount();
      if (count === 0) {
        await abilitiesPage.expectNoResults();
      } else {
        expect(count).toBeGreaterThan(0);
      }
    });
  });

  // ── Abilities — Search ───────────────────────────────────────────────────

  test.describe(`[${role.name}] Abilities — Search`, () => {

    test('search with no match shows the empty state', async ({ page }) => {
      const abilitiesPage = new AbilitiesPage(page);
      await abilitiesPage.goto();
      await abilitiesPage.search('__NO_MATCH_XYZ_99999__');
      await abilitiesPage.expectNoResults();
    });

    test('search by a known keyword narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_ABILITY_SEARCH_TERM, 'Set PRAXIS_TEST_ABILITY_SEARCH_TERM to run this test');
      const abilitiesPage = new AbilitiesPage(page);
      await abilitiesPage.goto();
      const totalBefore = await abilitiesPage.getRowCount();
      await abilitiesPage.search(TEST_ABILITY_SEARCH_TERM);
      await abilitiesPage.expectRowsLoaded();
      const totalAfter = await abilitiesPage.getRowCount();
      expect(totalAfter).toBeLessThanOrEqual(totalBefore);
      await abilitiesPage.clearSearch();
      expect(await abilitiesPage.getRowCount()).toBe(totalBefore);
    });
  });

  // ── Abilities — Filter by Provider (Integration) ─────────────────────────

  test.describe(`[${role.name}] Abilities — Filter by Provider`, () => {

    test('filtering by a known integration/provider narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_ABILITY_PROVIDER, 'Set PRAXIS_TEST_ABILITY_PROVIDER to run this test');
      const abilitiesPage = new AbilitiesPage(page);
      await abilitiesPage.goto();
      const totalBefore = await abilitiesPage.getRowCount();
      test.skip(totalBefore === 0, 'No abilities in environment');
      await abilitiesPage.filterByIntegration(TEST_ABILITY_PROVIDER);
      expect(await abilitiesPage.getRowCount()).toBeLessThanOrEqual(totalBefore);
      await abilitiesPage.clearIntegrationFilter();
      expect(await abilitiesPage.getRowCount()).toBe(totalBefore);
    });

    test('filtering by category has no UI control', async () => {
      test.skip(true, 'Confirmed against frontend/app/abilities/page.tsx: the rendered filters are Integration, MITRE technique, Autonomy, Reversibility, and Blast radius only — there is no "Category" Select anywhere, even though the backend list endpoint accepts ?category= and the table renders a read-only Category column.');
    });

    test('filtering by risk level has no UI control', async () => {
      test.skip(true, 'Confirmed against frontend/app/abilities/page.tsx and app/admin/abilities/page.tsx (a bare redirect to /abilities): there is no risk_level/impact_level Select anywhere in this build. impact_level is only ever shown read-only, as an "impact: <level>" Tag on the ability detail page.');
    });
  });

  // ── Abilities — Detail ────────────────────────────────────────────────────

  test.describe(`[${role.name}] Abilities — Detail`, () => {

    test('detail page loads for a known slug with autonomy/reversibility tags and MITRE chips', async ({ page }) => {
      test.skip(!TEST_ABILITY_SLUG, 'Set PRAXIS_TEST_ABILITY_SLUG to run this test');
      const abilitiesPage = new AbilitiesPage(page);
      await abilitiesPage.gotoAbilityDetail(TEST_ABILITY_SLUG);
      await expect(abilitiesPage.abilityTitle).toBeVisible();
      await expect(abilitiesPage.autonomyBadge).toBeVisible();
      // MitreChip is only rendered when the ability has mitre_techniques —
      // soft-check, matching the established convention for optional strips.
      const mitreCount = await abilitiesPage.mitreChips.count();
      if (mitreCount > 0) {
        await expect(abilitiesPage.mitreChips.first()).toBeVisible();
      }
    });

    test('opening a non-existent slug surfaces the "not found" alert', async ({ page }) => {
      const abilitiesPage = new AbilitiesPage(page);
      await abilitiesPage.gotoAbilityDetail('__no_such_ability_xyz__');
      await expect(abilitiesPage.notFoundAlert).toContainText(/not found/i);
    });
  });

  // ── Abilities — High-Impact Approval Requirement ─────────────────────────

  test.describe(`[${role.name}] Abilities — High-Impact Approval Requirement`, () => {

    test('a known high-impact ability shows requires_approval=Yes and a non-Auto autonomy tag', async ({ page }) => {
      test.skip(!TEST_ABILITY_HIGH_IMPACT_SLUG, 'Set PRAXIS_TEST_ABILITY_HIGH_IMPACT_SLUG to run this test');
      const abilitiesPage = new AbilitiesPage(page);
      await abilitiesPage.gotoAbilityDetail(TEST_ABILITY_HIGH_IMPACT_SLUG);
      await abilitiesPage.openTab(abilitiesPage.tabOverview);
      await expect(abilitiesPage.requiresApprovalValue).toHaveText(/yes/i);
      // "Gated" (approval gate required) or "Manual only" — never "Auto" for a high-impact ability.
      await expect(abilitiesPage.autonomyBadge).toHaveText(/^(Gated|Manual only)$/);
    });
  });

  // ── Abilities — Auto-Execute Tag ─────────────────────────────────────────

  test.describe(`[${role.name}] Abilities — Auto-Execute Tag`, () => {

    test('a known low-risk auto-execute ability shows the "Auto" autonomy tag', async ({ page }) => {
      test.skip(!TEST_ABILITY_AUTO_EXEC_SLUG, 'Set PRAXIS_TEST_ABILITY_AUTO_EXECUTE_SLUG to run this test');
      const abilitiesPage = new AbilitiesPage(page);
      await abilitiesPage.gotoAbilityDetail(TEST_ABILITY_AUTO_EXEC_SLUG);
      // Confirmed against components/abilities/AutonomyTag.tsx: the real
      // rendered label is "Auto", not "Auto-Execute" as the Gherkin names it.
      await expect(abilitiesPage.autonomyBadge).toHaveText('Auto');
      await abilitiesPage.openTab(abilitiesPage.tabOverview);
      await expect(abilitiesPage.requiresApprovalValue).toHaveText(/no/i);
    });
  });

  // ── Abilities — Bulk Disable (assert-then-cancel only) ───────────────────
  //
  // The bulk toolbar's "Disable" action is the closest real UI analog to the
  // Gherkin's "admin disables an ability" — it's a genuine on/off control
  // (setTenantOverride is_enabled:false) gated behind a Modal.confirm, unlike
  // "Raise to manual_only" which has no confirmation step at all. Only
  // Disable is exercised here, and only ever cancelled — see file header.

  test.describe(`[${role.name}] Abilities — Bulk Disable`, () => {

    test('selecting a row and opening Disable shows a confirmation that can be cancelled', async ({ page }) => {
      test.skip(!TEST_ABILITY_SLUG, 'Set PRAXIS_TEST_ABILITY_SLUG to run this test');
      const abilitiesPage = new AbilitiesPage(page);
      await abilitiesPage.goto();
      await abilitiesPage.search(TEST_ABILITY_SLUG);
      await abilitiesPage.expectRowsLoaded();
      await abilitiesPage.selectRowByText(TEST_ABILITY_SLUG);
      await expect(abilitiesPage.selectedCountLabel).toBeVisible();
      await expect(abilitiesPage.raiseToManualOnlyButton).toBeVisible();
      await abilitiesPage.openBulkDisableConfirm();
      await expect(abilitiesPage.bulkConfirmModal).toContainText(/disable/i);
      await abilitiesPage.cancelBulkConfirm();
      // Row is still there, untouched.
      await expect(abilitiesPage.row(TEST_ABILITY_SLUG)).toBeVisible();
    });
  });

  // ── Abilities — Custom Ability CRUD (admin) ──────────────────────────────

  test.describe(`[${role.name}] Abilities — Custom Ability CRUD`, () => {

    test('creating or updating a custom ability has no UI control for any role', async () => {
      test.skip(true, 'Confirmed against lib/abilitiesApi.ts and app/abilities/page.tsx + [slug]/page.tsx: there is no "New Ability" / "Edit Ability" form anywhere in this frontend. POST /api/v1/abilities (create, platform-admin only) exists on the backend — app/api/routes/abilities.py `create_ability` — but abilitiesApi.ts never calls it. This is API/backend-only in the current build; the closest UI-observable "disable" control is the bulk Disable action covered in the "Bulk Disable" describe above.');
    });
  });

  // ── Abilities — Tenant Override Control (admin only) ─────────────────────

  if (role.name === 'Vijilan') {
    test.describe(`[${role.name}] Abilities — Tenant Override Control`, () => {

      test('Tenant override tab shows the enabled switch and autonomy override select', async ({ page }) => {
        test.skip(!TEST_ABILITY_SLUG, 'Set PRAXIS_TEST_ABILITY_SLUG to run this test');
        const abilitiesPage = new AbilitiesPage(page);
        await abilitiesPage.gotoAbilityDetail(TEST_ABILITY_SLUG);
        await abilitiesPage.openTab(abilitiesPage.tabTenantOverride);
        // Never toggled/changed — see file header. The Switch persists
        // immediately on change (no confirm step), so asserting visibility
        // without interacting is the only safe check here.
        await expect(abilitiesPage.tenantOverrideEnabledSwitch).toBeVisible();
        await expect(abilitiesPage.tenantOverrideAutonomySelect).toBeVisible();
      });
    });
  }

  // ── Abilities — Non-Admin Gating (Partner only) ──────────────────────────

  if (role.name === 'Partner') {
    test.describe(`[${role.name}] Abilities — Non-Admin Gating`, () => {

      test('there is no create/edit ability form to hide from a non-admin — flagging the actual gap instead', async ({ page }) => {
        test.skip(!TEST_ABILITY_SLUG, 'Set PRAXIS_TEST_ABILITY_SLUG to run this test');
        // SECURITY GAP (documented, not fixed here — see file header): the
        // bulk Disable/Raise toolbar and the per-ability Tenant Override
        // Switch/Select are rendered and left fully interactive for the
        // Partner role in the frontend, even though `set_tenant_override`
        // (abilities.py) hard-403s any non-platform-admin caller. The
        // frontend never checks `is_platform_admin` before rendering these
        // controls, so a Partner user sees live, clickable mutation controls
        // that are guaranteed to fail server-side — a fail-open UX (though
        // not a fail-open security boundary, since the backend still
        // enforces it) worth a follow-up ticket to gate client-side too.
        const abilitiesPage = new AbilitiesPage(page);
        await abilitiesPage.goto();
        await abilitiesPage.search(TEST_ABILITY_SLUG);
        await abilitiesPage.expectRowsLoaded();
        await abilitiesPage.selectRowByText(TEST_ABILITY_SLUG);
        await expect(abilitiesPage.bulkDisableButton).toBeVisible();
        await expect(abilitiesPage.bulkDisableButton).toBeEnabled();
        await expect(abilitiesPage.raiseToManualOnlyButton).toBeVisible();

        await abilitiesPage.gotoAbilityDetail(TEST_ABILITY_SLUG);
        await abilitiesPage.openTab(abilitiesPage.tabTenantOverride);
        await expect(abilitiesPage.tenantOverrideEnabledSwitch).toBeVisible();
        await expect(abilitiesPage.tenantOverrideAutonomySelect).toBeVisible();
      });
    });
  }

  // ── Abilities — Admin View & "/admin/abilities" Redirect ─────────────────

  test.describe(`[${role.name}] Abilities — Admin View`, () => {

    test('/admin/abilities redirects to /abilities (Phase 3.5 catalog consolidation)', async ({ page }) => {
      await page.goto('/admin/abilities');
      await expect(page).toHaveURL(/\/abilities$/);
    });

    test('tenant-override "indicator badge" does not exist as a distinct control', async () => {
      test.skip(true, 'Confirmed against app/abilities/page.tsx: overridden abilities are reflected inline (the Status Tag appends " · off" when the effective is_enabled is false, and the Autonomy column shows autonomy_tier_effective post-override) — there is no separate "this ability has a tenant override" badge distinct from those already-covered columns.');
    });
  });
}

// ─────────────────────────────────────────────────────────────────────────
// Playbooks (/admin/playbooks) — platform-admin only in this build.
//
// Confirmed against lib/pagePermissions.ts + components/AuthGuard.tsx:
// /admin/playbooks is not in PAGE_PERM_MAP, and AuthGuard treats any
// unmapped /admin/* path as platform-admin-only regardless of any page.*
// grant a scoped user holds. There is also no sidebar nav entry for this
// route at all (confirmed by grep across components/AppShell.tsx) — it's
// reachable only by direct URL. Same double-gated shape as DucTemplatesPage,
// so the full suite below only runs for Vijilan, matching that convention;
// Partner only gets the redirect-away check.
//
// NOTE ON SCOPE: the Gherkin frames "analyst instantiates a playbook" as a
// general analyst action, but in the current frontend build /admin/playbooks
// (the only UI entry point to instantiate a template) is platform-admin
// gated — a non-platform-admin analyst cannot reach this screen at all. That
// mismatch between the Gherkin's framing and the real build is noted here
// rather than worked around with an invented analyst-reachable route.
// ─────────────────────────────────────────────────────────────────────────

const vijilanRole = PRAXIS_ROLES.find((r) => r.name === 'Vijilan');
const partnerRole = PRAXIS_ROLES.find((r) => r.name === 'Partner');

if (vijilanRole) {
  const test = createAuthedTest(vijilanRole);

  test.describe('[Vijilan] Playbooks — Page Load', () => {

    test('heading, "Build a workflow", and the template list are visible', async ({ page }) => {
      const playbooksPage = new PlaybooksPage(page);
      await playbooksPage.goto();
      await playbooksPage.expectPlaybooksPageVisible();
      await expect(playbooksPage.buildWorkflowButton).toBeVisible();
      await expect(playbooksPage.searchInput).toBeVisible();
      const count = await playbooksPage.getTemplateCount();
      if (count === 0) {
        await expect(playbooksPage.noTemplatesYetMessage).toBeVisible();
      } else {
        expect(count).toBeGreaterThan(0);
      }
    });
  });

  test.describe('[Vijilan] Playbooks — New Template', () => {

    // /admin/playbooks itself has no template-authoring form — per the
    // page's own header comment in page.tsx, "New templates are authored
    // from the workflow editor's 'Save as template' button." The only
    // "create" affordance HERE is "Build a workflow", which opens a blank
    // workflow (not specifically a template) at /workflows/new. That editor
    // and its "Save as template" modal belong to workflows.spec.js (owned by
    // another agent concurrently) and are not duplicated here — this test
    // only confirms the entry point navigates correctly and is abandoned
    // without saving anything.
    test('"Build a workflow" opens the blank editor; navigating away discards it', async ({ page }) => {
      const playbooksPage = new PlaybooksPage(page);
      await playbooksPage.goto();
      await playbooksPage.clickBuildWorkflow();
      await expect(page).toHaveURL(/\/workflows\/new$/);
      // Never saved — go back without touching the editor.
      await playbooksPage.goto();
      await playbooksPage.expectPlaybooksPageVisible();
    });
  });

  test.describe('[Vijilan] Playbooks — Instantiate', () => {

    test('"Use this template" opens the instantiate modal, which can be cancelled without creating a workflow', async ({ page }) => {
      test.skip(!TEST_PLAYBOOK_TEMPLATE_NAME, 'Set PRAXIS_TEST_PLAYBOOK_TEMPLATE_NAME to run this test');
      const playbooksPage = new PlaybooksPage(page);
      await playbooksPage.goto();
      await playbooksPage.openInstantiate(TEST_PLAYBOOK_TEMPLATE_NAME);
      await expect(playbooksPage.instantiateModal).toContainText(new RegExp(`instantiate.*${TEST_PLAYBOOK_TEMPLATE_NAME}`, 'i'));
      // Name field is pre-filled with "<template name> — instance".
      await expect(playbooksPage.instantiateNameInput).not.toHaveValue('');
      await expect(playbooksPage.instantiateOkButton).toHaveText(/instantiate/i);
      await playbooksPage.cancelInstantiate();
      // Never actually submitted — no new workflow was created.
      await playbooksPage.expectPlaybooksPageVisible();
    });
  });

  test.describe('[Vijilan] Playbooks — Template Lifecycle', () => {

    test('template changes do not affect already-instantiated workflows', async () => {
      test.skip(true, 'Verifying this for real would require actually mutating a template\'s graph (POST/PATCH against a real WorkflowDefinition) and then diffing an already-instantiated workflow\'s graph — a genuinely consequential write this suite never performs under any circumstance (assert-then-cancel only, per the project\'s hard rule). No safe read-only path exists to observe this invariant, so it is skipped unconditionally rather than gated behind an env var that would imply it could safely run.');
    });
  });
}

if (partnerRole) {
  const test = createAuthedTest(partnerRole);

  test.describe('[Partner] Playbooks — Access', () => {

    test('navigating to /admin/playbooks redirects away (platform-admin only)', async ({ page }) => {
      const playbooksPage = new PlaybooksPage(page);
      await playbooksPage.gotoAndWaitForOutcome();
      await expect(page).not.toHaveURL(/\/admin\/playbooks/);
    });
  });
}
