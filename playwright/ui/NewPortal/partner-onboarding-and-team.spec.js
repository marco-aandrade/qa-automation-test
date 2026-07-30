// @ts-check
import { test, expect } from '@playwright/test';
import { AppShellPage } from '../../../pages/NewPortal/AppShellPage.js';
import { TeamPage } from '../../../pages/NewPortal/TeamPage.js';
import { InviteAcceptPage } from '../../../pages/NewPortal/InviteAcceptPage.js';
import { AdminApprovalsPage } from '../../../pages/NewPortal/Admin/AdminApprovalsPage.js';
import {
  createPersonaTest,
  getPersonaStorageState,
  NEWPORTAL_PERSONAS,
  QUICK_LOGIN_ENABLED,
  BASE_URL,
} from '../../../fixtures/new-portal-fixtures.js';

// Plain (non-persona) tests below use the default `page` fixture, which
// needs a baseURL to resolve relative goto() calls.
test.use({ baseURL: BASE_URL });

// Maps docs/features/ui/NewPortal/partner_onboarding_and_team.feature.

const mspOwnerTest = createPersonaTest(NEWPORTAL_PERSONAS.mspOwner);
const partnerViewerTest = createPersonaTest(NEWPORTAL_PERSONAS.partnerViewer);
const platformAdminTest = createPersonaTest(NEWPORTAL_PERSONAS.platformAdmin);

test.describe('Partner approval workflow', () => {
  platformAdminTest(
    'Vijilan staff approves a pending partner',
    async ({ context }) => {
      test.skip(!process.env.NEWPORTAL_TEST_PENDING_PARTNER, 'Set NEWPORTAL_TEST_PENDING_PARTNER to a partner currently pending approval');
      test.skip(process.env.NEWPORTAL_ALLOW_MUTATING_TESTS !== 'true', 'Approving mutates a real partner record — opt in with NEWPORTAL_ALLOW_MUTATING_TESTS=true');
      const page = await context.newPage();
      const approvals = new AdminApprovalsPage(page);
      await approvals.goto();
      await approvals.approve(/** @type {string} */ (process.env.NEWPORTAL_TEST_PENDING_PARTNER));
      await expect(approvals.row(/** @type {string} */ (process.env.NEWPORTAL_TEST_PENDING_PARTNER))).toHaveCount(0);
    },
  );

  partnerViewerTest('a regular partner user cannot reach partner approvals', async ({ context }) => {
    const page = await context.newPage();
    const approvals = new AdminApprovalsPage(page);
    await approvals.goto();
    await expect(page).not.toHaveURL(/\/admin\/approvals$/);
  });
});

test.describe('Onboarding wizard', () => {
  mspOwnerTest('the onboarding wizard can be dismissed via "Skip setup"', async ({ context }) => {
    const page = await context.newPage();
    const shell = new AppShellPage(page);
    await shell.goto();
    const wizardShown = await shell.dialog.isVisible().catch(() => false);
    test.skip(!wizardShown, 'Wizard already dismissed for this cached persona session (wizardSeen persisted in localStorage)');
    await shell.skipOnboarding();
  });
});

test.describe('Team invites', () => {
  mspOwnerTest('owner invites a teammate and can revoke the invite', async ({ context }) => {
    const page = await context.newPage();
    const team = new TeamPage(page);
    await team.goto();
    const email = `qa-invite-${Date.now()}@partnerco.test`;
    await team.inviteTeammate(email, 'viewer');
    await expect(team.pendingInviteRow(email)).toBeVisible({ timeout: 10_000 });
    await team.revokeInvite(email);
    await expect(team.pendingInviteRow(email)).toHaveCount(0);
  });

  partnerViewerTest('a non-managing role does not see "Invite teammate"', async ({ context }) => {
    const page = await context.newPage();
    const team = new TeamPage(page);
    await team.goto();
    await expect(team.inviteTeammateButton).not.toBeVisible();
  });
});

test.describe('Invite acceptance', () => {
  test('an unrecognized invite token shows the invalid-link state', async ({ page }) => {
    const invite = new InviteAcceptPage(page);
    await invite.goto(`not-a-real-token-${Date.now()}`);
    await expect(invite.invalidLinkMessage.or(invite.notFoundMessage)).toBeVisible({ timeout: 10_000 });
    await expect(invite.backToSignInLink).toBeVisible();
  });
});

test.describe('Legal reacceptance gate', () => {
  test('a session missing a current legal acceptance record is blocked by the gate', async ({ browser }) => {
    test.skip(!QUICK_LOGIN_ENABLED, 'NEWPORTAL_QUICK_LOGIN_ENABLED is not "true"');
    const storageState = await getPersonaStorageState(NEWPORTAL_PERSONAS.mspOwner, browser);
    const stripped = {
      ...storageState,
      origins: (storageState.origins ?? []).map((origin) => ({
        ...origin,
        localStorage: (origin.localStorage ?? []).filter((item) => item.name !== 'vijilan_legal_acceptances_v1'),
      })),
    };
    const context = await browser.newContext({ baseURL: BASE_URL, storageState: stripped });
    const page = await context.newPage();
    const shell = new AppShellPage(page);
    await shell.goto();
    await shell.expectLegalGateVisible();
    await shell.acceptUpdatedTerms();
    await context.close();
  });
});
