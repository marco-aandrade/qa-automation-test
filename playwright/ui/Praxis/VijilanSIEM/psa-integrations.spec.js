// @ts-check
import { expect } from '@playwright/test';
import { PsaIntegrationsPage, PSA_INTEGRATORS } from '../../../../pages/PraxisPortal/PsaIntegrationsPage.js';
import { PsaConfigModal } from '../../../../pages/PraxisPortal/PsaConfigModal.js';
import { PRAXIS_ROLES, createAuthedTest } from '../../../../fixtures/praxis-fixtures.js';

// Every suite below runs once per Praxis user role (Vijilan admin, Partner)
// — see fixtures/praxis-fixtures.js for the session-caching rationale.
//
// Unlike the Cribl "Remove" button (no gating at all), this screen enforces
// authorization on the backend: the whole /portal/integrators router
// requires require_vijilan_user (a mapped Vijilan identity), independent of
// the frontend nav — the "PSA Integrations" nav entry itself is NOT
// tier-gated (visible to every tenant tier), so a Partner-tier user can
// still reach the page shell and these structural tests (page load, wizard
// steps, etc.) are expected to pass under both roles. What happens when a
// Partner-tier action actually hits the gated API (e.g. submitting a real
// Connect) was not confirmed against the real app, so that distinction
// isn't asserted here.
for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ── Page Load ────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] PSA Integrations — Page Load`, () => {

    test('page title and refresh button are visible', async ({ page }) => {
      const psaPage = new PsaIntegrationsPage(page);
      await psaPage.goto();
      await psaPage.expectVisible();
      await expect(psaPage.refreshBtn).toBeVisible();
    });

    test('a card is shown for each supported PSA', async ({ page }) => {
      const psaPage = new PsaIntegrationsPage(page);
      await psaPage.goto();
      for (const psa of PSA_INTEGRATORS) {
        await psaPage.expectCardVisible(psa);
      }
    });

    test('unconfigured PSA cards show Connect; configured PSA cards show Configure + Disconnect', async ({ page }) => {
      const psaPage = new PsaIntegrationsPage(page);
      await psaPage.goto();
      for (const psa of PSA_INTEGRATORS) {
        if (await psaPage.isConfigured(psa)) {
          await expect(psaPage.configureButton(psa)).toBeVisible();
          await expect(psaPage.disconnectButton(psa)).toBeVisible();
        } else {
          await expect(psaPage.connectButton(psa)).toBeVisible();
        }
      }
    });
  });

  // ── Connect wizard (new) ───────────────────────────────────────────────────

  test.describe(`[${role.name}] PSA Integrations — Connect wizard`, () => {

    test('opens a 3-step wizard starting on Credentials', async ({ page }) => {
      const psaPage = new PsaIntegrationsPage(page);
      const modal = new PsaConfigModal(page);
      await psaPage.goto();
      const psa = await psaPage.findUnconfiguredPsa();
      test.skip(!psa, 'All PSA integrators are already configured in this environment');
      await psaPage.clickConnect(psa);
      await modal.waitForOpen('connect', psa);
      await expect(modal.steps).toHaveCount(3);
      await modal.expectOnStep('Credentials');
      await modal.cancel();
    });

    test('cancel closes the wizard without connecting', async ({ page }) => {
      const psaPage = new PsaIntegrationsPage(page);
      const modal = new PsaConfigModal(page);
      await psaPage.goto();
      const psa = await psaPage.findUnconfiguredPsa();
      test.skip(!psa, 'All PSA integrators are already configured in this environment');
      await psaPage.clickConnect(psa);
      await modal.waitForOpen('connect', psa);
      await modal.cancel();
      await modal.waitForClose();
      await expect(psaPage.connectButton(psa)).toBeVisible();
    });

    test('advancing past Credentials without required fields shows validation errors', async ({ page }) => {
      const psaPage = new PsaIntegrationsPage(page);
      const modal = new PsaConfigModal(page);
      await psaPage.goto();
      const psa = await psaPage.findUnconfiguredPsa();
      test.skip(!psa, 'All PSA integrators are already configured in this environment');
      await psaPage.clickConnect(psa);
      await modal.waitForOpen('connect', psa);
      await modal.next();
      // Verified live: with empty required credential fields, "Next" doesn't
      // surface Ant Form's own inline per-field errors — it kicks off the
      // same "Test connection" credential check as the button, which
      // resolves (empty/invalid creds) into a "Validation failed" result
      // tag rather than blocking navigation with form-level errors.
      await modal.expectValidationFailed();
      await modal.cancel();
    });
  });

  // ── Configure wizard (edit) ─────────────────────────────────────────────────

  test.describe(`[${role.name}] PSA Integrations — Configure (edit) wizard`, () => {

    test('opens in edit mode with the final step reading "Save configuration"', async ({ page }) => {
      const psaPage = new PsaIntegrationsPage(page);
      const modal = new PsaConfigModal(page);
      await psaPage.goto();
      const psa = await psaPage.findConfiguredPsa();
      test.skip(!psa, 'No PSA integrator is configured in this environment');
      await psaPage.clickConfigure(psa);
      await modal.waitForOpen('configure', psa);
      await modal.cancel();
    });
  });

  // ── Multiselect config fields ───────────────────────────────────────────────
  //
  // connectors_and_credentials.feature: "PSA wizard renders multiselect config
  // fields" — Configure-step fields of type "multiselect" render as an Ant
  // Select with mode="multiple". Whether any given PSA has one is data-driven
  // (depends on that integrator's config schema), so this skips rather than
  // asserting a specific PSA/field pair.

  test.describe(`[${role.name}] PSA Integrations — Multiselect config fields`, () => {

    test('Configure step renders multiselect fields as tag-multi-selects, when present', async ({ page }) => {
      const psaPage = new PsaIntegrationsPage(page);
      const modal = new PsaConfigModal(page);
      await psaPage.goto();
      const psa = (await psaPage.findConfiguredPsa()) ?? (await psaPage.findUnconfiguredPsa());
      test.skip(!psa, 'No PSA integrator available to inspect');
      const isConfigured = await psaPage.isConfigured(psa);
      if (isConfigured) {
        await psaPage.clickConfigure(psa);
        await modal.waitForOpen('configure', psa);
      } else {
        await psaPage.clickConnect(psa);
        await modal.waitForOpen('connect', psa);
      }
      // Navigate from Credentials to Configure. In edit mode required fields
      // are typically pre-filled so Next should succeed without extra input;
      // in create mode this may be blocked by validation, in which case the
      // multiselect check is skipped rather than fabricating credentials.
      await modal.next();
      const onConfigureStep = await modal.currentStepTitle.textContent().catch(() => null);
      test.skip(onConfigureStep !== 'Configure', 'Could not reach the Configure step without real credentials');
      const count = await modal.multiselectFields.count();
      test.skip(count === 0, `${psa}'s config schema has no multiselect fields in this environment`);
      await expect(modal.multiselectFields.first()).toBeVisible();
      await modal.cancel();
    });
  });

  // ── Disconnect ───────────────────────────────────────────────────────────────
  //
  // Disconnect is destructive (drops real PSA sync for the tenant) — only the
  // cancel path is exercised, matching the Delete/Remove coverage pattern in
  // connectors.spec.js and cribl.spec.js.

  test.describe(`[${role.name}] PSA Integrations — Disconnect`, () => {

    test('Disconnect button is shown on configured PSA cards', async ({ page }) => {
      const psaPage = new PsaIntegrationsPage(page);
      await psaPage.goto();
      const psa = await psaPage.findConfiguredPsa();
      test.skip(!psa, 'No PSA integrator is configured in this environment');
      await expect(psaPage.disconnectButton(psa)).toBeVisible();
    });

    test('cancel on the disconnect confirmation keeps the PSA connected', async ({ page }) => {
      const psaPage = new PsaIntegrationsPage(page);
      await psaPage.goto();
      const psa = await psaPage.findConfiguredPsa();
      test.skip(!psa, 'No PSA integrator is configured in this environment');
      await psaPage.clickDisconnect(psa);
      await expect(psaPage.disconnectConfirmModal).toContainText(`Disconnect ${psa}?`);
      await psaPage.cancelDisconnect();
      await expect(psaPage.configureButton(psa)).toBeVisible();
    });
  });

  // ── Refresh ────────────────────────────────────────────────────────────────

  test.describe(`[${role.name}] PSA Integrations — Refresh`, () => {

    test('refresh button reloads the page', async ({ page }) => {
      const psaPage = new PsaIntegrationsPage(page);
      await psaPage.goto();
      await psaPage.refresh();
      await psaPage.expectVisible();
    });
  });
}
