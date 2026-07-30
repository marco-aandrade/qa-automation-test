// @ts-check
import { test as base, expect } from '@playwright/test';
import { ThreatHuntingPage } from '../../../../pages/PraxisPortal/ThreatHuntingPage.js';
import { EntitiesPage } from '../../../../pages/PraxisPortal/EntitiesPage.js';
import { ThreatIntelPage } from '../../../../pages/PraxisPortal/ThreatIntelPage.js';
import { ChatPage } from '../../../../pages/PraxisPortal/ChatPage.js';
import { PRAXIS_ROLES, createAuthedTest } from '../../../../fixtures/praxis-fixtures.js';

// Covers docs/features/ui/Praxis/hunting_and_threat_intel.feature for the
// "Investigate" nav group — Threat Hunting, Entities, Threat Intel, AI Chat
// (frontend/app/hunting|entities|threat-intel|chat/page.tsx). UI-observable
// scenarios only; the Gherkin is itself written at the API level, and this
// build's real UI diverges from it more than most other domains in this
// suite — see the per-suite comments below and the page objects themselves
// (ThreatHuntingPage.js, EntitiesPage.js, ThreatIntelPage.js, ChatPage.js)
// for exactly what was cross-checked and fixed.
//
// Notably NOT present anywhere in this nav group's real UI (confirmed by
// reading the .tsx source, not by trial and error):
//   - "Start" a saved hunting campaign / view its recorded "hits" — no
//     `/start` or `/hits` endpoint is called anywhere in hunting/page.tsx.
//     The only hunt EXECUTION control that exists is the manual "Hunt"
//     button, which is a pure client-side filter over already-fetched
//     incidents (no SIEM/EDR dispatch, no cost) — safe to actually click.
//   - Entity correlations — EntitiesPage's detail modal shows stats +
//     related detections only, no correlation-scoring UI anywhere.
//   - Enrichment, watchlist (add/list), and fleet-wide threat intel — none
//     of these are reachable from /threat-intel or /entities. The only
//     "Add to Watchlist"/"Refresh TI" controls in the entire app live in
//     components/investigation/EntityDetailPanel.tsx, which is opened only
//     from the EntityGraph inside Case Cinema's Graph tab (case detail —
//     Respond group, out of scope here and covered, if at all, by
//     Respond/cases.spec.js, which this file does not touch). Fleet-wide
//     intel is a small badge in the Dashboard's TenantPulseZone
//     (data-testid="fleet-intel-badge") — also a different, out-of-scope
//     page. There is no dedicated /watchlist or /fleet-intel route at all.
//
// Every consequential action below (autonomous-hunt trigger, "Run due now",
// hunt-schedule creation) is asserted-visible only and NEVER clicked — see
// inline comments for the specific cost/risk each one carries. Saving/
// deleting a hunt campaign, by contrast, is a real create-then-delete
// mutation exercised for real: both are single-click, immediately
// reversible, no-cost DB row operations (no execution, no schedule, no AI
// involved) — the same "genuinely low-risk" bar the rest of this suite uses
// for e.g. todo items and ticket notes.

const TEST_HUNT_SEARCH_TERM             = process.env.PRAXIS_TEST_HUNT_SEARCH_TERM;
const TEST_HUNT_SCHEDULE_CAMPAIGN_NAME  = process.env.PRAXIS_TEST_HUNT_SCHEDULE_CAMPAIGN_NAME;
const TEST_ENTITY_VALUE                 = process.env.PRAXIS_TEST_ENTITY_VALUE;
const TEST_INTEL_IOC_VALUE              = process.env.PRAXIS_TEST_INTEL_IOC_VALUE;

for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  // ══════════════════════════════════════════════════════════════════════
  // Threat Hunting — /hunting
  // ══════════════════════════════════════════════════════════════════════

  test.describe(`[${role.name}] Threat Hunting — Page Load`, () => {

    test('manual-hunt workspace, saved campaigns, and MITRE panel are visible', async ({ page }) => {
      const huntingPage = new ThreatHuntingPage(page);
      await huntingPage.goto();
      await expect(huntingPage.huntQueryInput).toBeVisible();
      await expect(huntingPage.runHuntButton).toBeVisible();
      await expect(huntingPage.saveHuntButton).toBeVisible();
      await expect(huntingPage.savedCampaignsHeading).toBeVisible();
      await expect(huntingPage.mitrePanelHeading).toBeVisible();
    });

    test('Autonomous Hunts and Scheduled tabs are reachable', async ({ page }) => {
      const huntingPage = new ThreatHuntingPage(page);
      await huntingPage.goto();

      await huntingPage.switchToAutonomousTab();
      await expect(huntingPage.autonomousHuntsPanel).toBeVisible();
      // Never clicked — see file header comment (real, billable AI agent run).
      await expect(huntingPage.triggerAutonomousHunt).toBeVisible();

      await huntingPage.switchToScheduledTab();
      await expect(huntingPage.scheduleCampaignSelect).toBeVisible();
      await expect(huntingPage.scheduleCronSelect).toBeVisible();
      await expect(huntingPage.scheduleSubmitButton).toBeVisible();

      await huntingPage.switchToManualTab();
      await expect(huntingPage.huntQueryInput).toBeVisible();
    });
  });

  test.describe(`[${role.name}] Threat Hunting — Saved Campaigns (built-in list)`, () => {

    test('built-in template hunts are always listed, regardless of environment data', async ({ page }) => {
      // BUILTIN_HUNTS is a hardcoded constant in hunting/page.tsx (6 entries)
      // rendered unconditionally alongside any DB-backed campaigns — this
      // list can never be empty, so no env-var gate is needed here.
      const huntingPage = new ThreatHuntingPage(page);
      await huntingPage.goto();
      await expect(huntingPage.savedCampaignsHeading).toBeVisible();
      const builtinBadgeCount = await page.getByText('built-in', { exact: true }).count();
      expect(builtinBadgeCount).toBeGreaterThanOrEqual(1);
    });
  });

  test.describe(`[${role.name}] Threat Hunting — Manual Hunt (search)`, () => {

    test('hunting with no match shows the empty state', async ({ page }) => {
      const huntingPage = new ThreatHuntingPage(page);
      await huntingPage.goto();
      await huntingPage.runHunt('__NO_MATCH_XYZ_99999__');
      await expect(huntingPage.noHuntResultsMessage).toBeVisible();
    });

    test('hunting with a known term surfaces matching results', async ({ page }) => {
      test.skip(!TEST_HUNT_SEARCH_TERM, 'Set PRAXIS_TEST_HUNT_SEARCH_TERM to run this test');
      const huntingPage = new ThreatHuntingPage(page);
      await huntingPage.goto();
      await huntingPage.runHunt(TEST_HUNT_SEARCH_TERM);
      await expect(huntingPage.huntResultsHeading).toBeVisible();
    });
  });

  // ── Create / delete a hunt campaign (real, low-risk, cleaned up) ────────
  //
  // "Save" persists the current search box as a named campaign (POST
  // /api/v1/hunting-campaigns — no execution, no schedule attached) and the
  // per-card delete icon removes it immediately with no confirmation dialog
  // — both single-click and fully reversible, so exercised for real rather
  // than cancel-only, matching this suite's convention for cheap/reversible
  // creates (e.g. todo items, ticket notes).

  test.describe(`[${role.name}] Threat Hunting — Create/Delete Campaign`, () => {

    test('Save is disabled with an empty search box and no MITRE technique selected', async ({ page }) => {
      const huntingPage = new ThreatHuntingPage(page);
      await huntingPage.goto();
      await huntingPage.huntQueryInput.fill('');
      await expect(huntingPage.saveHuntButton).toBeDisabled();
    });

    test('saving the current search creates a campaign card, deleting it removes it', async ({ page }) => {
      const huntingPage = new ThreatHuntingPage(page);
      await huntingPage.goto();
      const campaignName = `qa-automated-hunt-${Date.now()}`;
      await huntingPage.huntQueryInput.fill(campaignName);
      await huntingPage.saveCurrentSearchAsCampaign();
      await huntingPage.waitForSuccessToast();
      await expect(page.getByText(campaignName, { exact: true })).toBeVisible({ timeout: 10_000 });

      await huntingPage.deleteCampaignByName(campaignName);
      await huntingPage.waitForSuccessToast();
      await expect(page.getByText(campaignName, { exact: true })).toHaveCount(0);
    });
  });

  test.describe(`[${role.name}] Threat Hunting — Starting a Campaign / Viewing Hits`, () => {

    test('starting a saved campaign and viewing its hits has no UI control', async () => {
      test.skip(true, 'Confirmed against frontend/app/hunting/page.tsx: no button anywhere calls POST .../hunting-campaigns/:id/start or GET .../hunting-campaigns/:id/hits — both are backend-only in this build. The only hunt-execution control in the UI is the manual "Hunt" search box, covered above.');
    });
  });

  test.describe(`[${role.name}] Threat Hunting — Scheduling a Recurring Hunt`, () => {

    test('the inline schedule form is visible and Schedule is disabled until a campaign is picked', async ({ page }) => {
      // There is no "New Schedule" button/modal in this build — scheduling
      // is an always-visible inline form that submits immediately on
      // click, with no confirmation step at all. Rather than invent a
      // cancel step that doesn't exist, this test only asserts the form
      // and its disabled-until-valid state — never actually submits it.
      const huntingPage = new ThreatHuntingPage(page);
      await huntingPage.goto();
      await huntingPage.switchToScheduledTab();
      await expect(huntingPage.scheduleCampaignSelect).toBeVisible();
      await expect(huntingPage.scheduleCronSelect).toBeVisible();
      await expect(huntingPage.scheduleSubmitButton).toBeDisabled();
      // "Run due now" POSTs to /api/v1/hunt-schedules/run-due, which can
      // actually execute any due schedules server-side — never clicked.
      await expect(huntingPage.scheduleRunDueButton).toBeVisible();
    });
  });

  test.describe(`[${role.name}] Threat Hunting — Disabling a Schedule`, () => {

    test('Pause/Resume toggles a schedule and reverts it', async ({ page }) => {
      test.skip(!TEST_HUNT_SCHEDULE_CAMPAIGN_NAME, 'Set PRAXIS_TEST_HUNT_SCHEDULE_CAMPAIGN_NAME (a designated non-critical schedule\'s campaign name) to run this test');
      const huntingPage = new ThreatHuntingPage(page);
      await huntingPage.goto();
      await huntingPage.switchToScheduledTab();
      const row = page.getByText(TEST_HUNT_SCHEDULE_CAMPAIGN_NAME, { exact: false }).locator('xpath=ancestor::div[.//button][1]');
      const toggleButton = row.getByRole('button', { name: /^(Pause|Resume)$/ });
      const originalLabel = (await toggleButton.textContent())?.trim();
      await toggleButton.click();
      const revertButton = row.getByRole('button', { name: /^(Pause|Resume)$/ });
      await expect(revertButton).not.toHaveText(originalLabel ?? '', { timeout: 10_000 });
      // Revert to the original state — this is the whole point of treating
      // it as a low-risk, reversible action.
      await revertButton.click();
      await expect(row.getByRole('button', { name: /^(Pause|Resume)$/ })).toHaveText(originalLabel ?? '', { timeout: 10_000 });
    });
  });

  // ══════════════════════════════════════════════════════════════════════
  // Entities — /entities ("Entity Registry")
  // ══════════════════════════════════════════════════════════════════════

  test.describe(`[${role.name}] Entities — Page Load`, () => {

    test('heading, search, type tabs, and the entity table are visible', async ({ page }) => {
      const entitiesPage = new EntitiesPage(page);
      await entitiesPage.goto();
      await entitiesPage.expectEntitiesPageVisible();
      await expect(entitiesPage.searchInput).toBeVisible();
      expect(await entitiesPage.typeTabs.count()).toBeGreaterThan(0);
      const count = await entitiesPage.getRowCount();
      if (count === 0) {
        await entitiesPage.expectNoResults();
      } else {
        expect(count).toBeGreaterThan(0);
      }
    });
  });

  test.describe(`[${role.name}] Entities — Search`, () => {

    test('search with no match shows the empty state', async ({ page }) => {
      const entitiesPage = new EntitiesPage(page);
      await entitiesPage.goto();
      await entitiesPage.search('__NO_MATCH_XYZ_99999__');
      await entitiesPage.expectNoResults();
    });

    test('search by known entity value narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_ENTITY_VALUE, 'Set PRAXIS_TEST_ENTITY_VALUE to run this test');
      const entitiesPage = new EntitiesPage(page);
      await entitiesPage.goto();
      const totalBefore = await entitiesPage.getRowCount();
      await entitiesPage.search(TEST_ENTITY_VALUE);
      await entitiesPage.expectRowVisible(TEST_ENTITY_VALUE);
      await entitiesPage.clearSearch();
      expect(await entitiesPage.getRowCount()).toBe(totalBefore);
    });
  });

  test.describe(`[${role.name}] Entities — Filter by Type`, () => {

    test('filtering by "IP Addresses" narrows or maintains row count', async ({ page }) => {
      const entitiesPage = new EntitiesPage(page);
      await entitiesPage.goto();
      const totalBefore = await entitiesPage.getRowCount();
      test.skip(totalBefore === 0, 'No entities in environment');
      await entitiesPage.filterByType('IP Addresses');
      expect(await entitiesPage.getRowCount()).toBeLessThanOrEqual(totalBefore);
      await entitiesPage.filterByType('All');
      expect(await entitiesPage.getRowCount()).toBe(totalBefore);
    });
  });

  test.describe(`[${role.name}] Entities — Detail Modal`, () => {

    test('opening a known entity\'s Detail button shows its stats and related detections', async ({ page }) => {
      test.skip(!TEST_ENTITY_VALUE, 'Set PRAXIS_TEST_ENTITY_VALUE to run this test');
      const entitiesPage = new EntitiesPage(page);
      await entitiesPage.goto();
      await entitiesPage.search(TEST_ENTITY_VALUE);
      await entitiesPage.openEntityDetail(TEST_ENTITY_VALUE);
      await expect(entitiesPage.relatedDetectionsHeading).toBeVisible();
      await entitiesPage.closeDetailModal();
    });
  });

  test.describe(`[${role.name}] Entities — Correlations`, () => {

    test('viewing an entity\'s correlations has no UI control on this page', async () => {
      test.skip(true, 'Confirmed against frontend/app/entities/page.tsx: the entity detail modal shows first/last seen, detection count, and a "Related Detections" list only — no correlation scoring or correlation-graph UI exists on the Entities page at all.');
    });
  });

  // ══════════════════════════════════════════════════════════════════════
  // Threat Intel — /threat-intel ("Threat Intelligence")
  // ══════════════════════════════════════════════════════════════════════

  test.describe(`[${role.name}] Threat Intel — Page Load`, () => {

    test('heading, search, type filter, and the IOC list are visible', async ({ page }) => {
      const threatIntelPage = new ThreatIntelPage(page);
      await threatIntelPage.goto();
      await threatIntelPage.expectThreatIntelPageVisible();
      await expect(threatIntelPage.searchInput).toBeVisible();
      await expect(threatIntelPage.typeFilter).toBeVisible();
      await expect(threatIntelPage.refreshButton).toBeVisible();
      const count = await threatIntelPage.getRowCount();
      if (count === 0) {
        await threatIntelPage.expectNoResults();
      } else {
        expect(count).toBeGreaterThan(0);
      }
    });
  });

  test.describe(`[${role.name}] Threat Intel — Configured Feeds (IOC list)`, () => {

    test('the IOC list is the UI-observable analog of "configured feeds" — no separate feed-source list exists', async () => {
      test.skip(true, 'Confirmed against frontend/app/threat-intel/page.tsx: there is no per-provider "feed" concept in this UI (no name/feed_type/ioc_count records, no VirusTotal/AbuseIPDB/Shodan/MISP feed cards) — every row is an individual auto-extracted IOC. The Page Load test above already covers this list\'s visible/empty states, which is the closest thing to this scenario that the real UI offers.');
    });
  });

  test.describe(`[${role.name}] Threat Intel — Search`, () => {

    test('search with no match shows the empty state', async ({ page }) => {
      const threatIntelPage = new ThreatIntelPage(page);
      await threatIntelPage.goto();
      await threatIntelPage.search('__NO_MATCH_XYZ_99999__');
      await threatIntelPage.expectNoResults();
    });

    test('search by known IOC value narrows results and clearing restores them', async ({ page }) => {
      test.skip(!TEST_INTEL_IOC_VALUE, 'Set PRAXIS_TEST_INTEL_IOC_VALUE to run this test');
      const threatIntelPage = new ThreatIntelPage(page);
      await threatIntelPage.goto();
      const totalBefore = await threatIntelPage.getRowCount();
      await threatIntelPage.search(TEST_INTEL_IOC_VALUE);
      await expect(threatIntelPage.page.getByText(TEST_INTEL_IOC_VALUE)).toBeVisible();
      await threatIntelPage.clearSearch();
      expect(await threatIntelPage.getRowCount()).toBe(totalBefore);
    });
  });

  test.describe(`[${role.name}] Threat Intel — Filter by Type`, () => {

    test('filtering by "IP Address" narrows or maintains row count', async ({ page }) => {
      const threatIntelPage = new ThreatIntelPage(page);
      await threatIntelPage.goto();
      const totalBefore = await threatIntelPage.getRowCount();
      test.skip(totalBefore === 0, 'No threat intel data in environment');
      await threatIntelPage.filterByType('IP Address');
      expect(await threatIntelPage.getRowCount()).toBeLessThanOrEqual(totalBefore);
      await threatIntelPage.filterByType('All types');
      expect(await threatIntelPage.getRowCount()).toBe(totalBefore);
    });
  });

  test.describe(`[${role.name}] Threat Intel — Refresh`, () => {

    test('refresh reloads the list', async ({ page }) => {
      const threatIntelPage = new ThreatIntelPage(page);
      await threatIntelPage.goto();
      await threatIntelPage.refresh();
      await threatIntelPage.expectThreatIntelPageVisible();
    });
  });

  test.describe(`[${role.name}] Threat Intel — Enrichment`, () => {

    test('enriching an observable with threat intel has no UI control on this page', async () => {
      test.skip(true, 'Confirmed against frontend/app/threat-intel/page.tsx and components/investigation/EntityDetailPanel.tsx: /threat-intel is a read-only, auto-populated IOC list with no lookup/enrich input anywhere. The only "Refresh TI" (POST /api/v1/entity-enrichment/refresh) control in the entire app lives in EntityDetailPanel.tsx, which is opened only from the EntityGraph inside Case Cinema\'s Graph tab (Respond group, case detail page) — a different, out-of-scope page for this Investigate-group spec.');
    });
  });

  test.describe(`[${role.name}] Threat Intel — Watchlist`, () => {

    test('adding to / listing the personal watchlist has no UI control reachable from Investigate', async () => {
      test.skip(true, 'Confirmed against the app: the only "Watch" (POST /api/v1/watchlist) button anywhere lives in components/investigation/EntityDetailPanel.tsx, reachable only via the EntityGraph inside Case Cinema\'s Graph tab (Respond group, out of scope here) — not from /entities or /threat-intel. There is also no dedicated /watchlist route or list view anywhere in the frontend (GET /api/v1/watchlist has no corresponding UI at all).');
    });
  });

  if (role.name === 'Vijilan') {
    test.describe(`[${role.name}] Threat Intel — Fleet-Wide View`, () => {

      test('fleet-wide threat intelligence has no dedicated page — only a Dashboard badge exists', async () => {
        test.skip(true, 'Confirmed against the app: there is no /fleet-intel page or fleet-wide view anywhere under Investigate. The only fleet-intel UI in the entire frontend is a small summary badge (data-testid="fleet-intel-badge") in components/dashboard/mission/TenantPulseZone.tsx on the Mission Control dashboard — a different, out-of-scope page (Respond group).');
      });
    });
  }
}

// ══════════════════════════════════════════════════════════════════════════
// AI Chat — /chat
// ══════════════════════════════════════════════════════════════════════════
//
// Sending a chat message is a real, billable LLM call
// (POST /api/v1/chat/send) — this suite NEVER fills the message box with
// intent to submit, and never presses Enter in it (Enter-without-Shift
// submits, per the component's onKeyDown handler) or clicks Send. Only
// static chrome is asserted.

for (const role of PRAXIS_ROLES) {
  const test = createAuthedTest(role);

  test.describe(`[${role.name}] AI Chat — Page Load (chrome only, never sends a message)`, () => {

    test('message input, send button, and new-chat control are visible', async ({ page }) => {
      const chatPage = new ChatPage(page);
      await chatPage.goto();
      await chatPage.expectChatPageVisible();
      await expect(chatPage.messageInput).toBeVisible();
      await expect(chatPage.messageInput).toBeEmpty();
      await expect(chatPage.sendButton).toBeVisible();
      await expect(chatPage.sendButton).toBeDisabled();
      await expect(chatPage.newChatButton).toBeVisible();
    });

    test('empty-state chrome (assistant intro, suggestion chips, disclaimer) is visible for a fresh conversation', async ({ page }) => {
      const chatPage = new ChatPage(page);
      await chatPage.goto();
      // Only present when no conversation is active/no messages loaded yet
      // — soft-checked rather than required, in case this account already
      // has conversation history that auto-loads differently in some future
      // build.
      const hasEmptyState = await chatPage.emptyStateHeading.isVisible().catch(() => false);
      if (hasEmptyState) {
        await expect(chatPage.suggestionChips).toBeVisible();
      }
      await expect(chatPage.disclaimerText).toBeVisible();
    });
  });
}
