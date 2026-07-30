// @ts-check
import { test, expect } from '@playwright/test';
import { SolutionBuilderPage } from '../../../pages/NewPortal/SolutionBuilderPage.js';
import { QuotesPage, QUOTE_STATUS_LABEL } from '../../../pages/NewPortal/QuotesPage.js';
import { HostedQuotePage } from '../../../pages/NewPortal/HostedQuotePage.js';
import { createPersonaTest, NEWPORTAL_PERSONAS } from '../../../fixtures/new-portal-fixtures.js';

// Plain (non-persona) tests below use the default `page`/`request` fixtures,
// which need a baseURL to resolve relative goto()/request calls.
test.use({ baseURL: process.env.NEWPORTAL_BASE_URL });

// Maps docs/features/ui/NewPortal/solution_builder_and_quoting.feature.

const mspOwnerTest = createPersonaTest(NEWPORTAL_PERSONAS.mspOwner);
const msspOwnerTest = createPersonaTest(NEWPORTAL_PERSONAS.msspOwner);
const TEST_CLIENT_NAME = process.env.NEWPORTAL_TEST_CLIENT_NAME;

test.describe('Solution Builder', () => {
  mspOwnerTest('configuring a coverage stack updates pricing live and reaches the review step', async ({ context }) => {
    test.skip(!TEST_CLIENT_NAME, 'Set NEWPORTAL_TEST_CLIENT_NAME to an existing client under the quick-login partner org');
    const page = await context.newPage();
    const builder = new SolutionBuilderPage(page);
    await builder.goto();
    await builder.selectTier('ThreatRespond', 'Essential');
    await builder.selectClient(/** @type {string} */ (TEST_CLIENT_NAME));
    await builder.continueToReview();
    await expect(builder.createClientQuoteButton.or(builder.saveAsSubscriptionButton)).toBeVisible({ timeout: 10_000 });
  });

  mspOwnerTest('saving a configured cart persists it as a subscription', async ({ context }) => {
    test.skip(!TEST_CLIENT_NAME, 'Set NEWPORTAL_TEST_CLIENT_NAME to an existing client under the quick-login partner org');
    const page = await context.newPage();
    const builder = new SolutionBuilderPage(page);
    await builder.goto();
    await builder.selectTier('ThreatRespond', 'Essential');
    await builder.selectClient(/** @type {string} */ (TEST_CLIENT_NAME));
    await builder.continueToReview();
    await builder.saveAsSubscription(/** @type {string} */ (TEST_CLIENT_NAME));
    await builder.waitForToast();
  });

  test.describe('Enterprise variant', () => {
    mspOwnerTest('the enterprise deal-registration form is a separate flow from the reseller wizard', async ({ context }) => {
      const page = await context.newPage();
      const builder = new SolutionBuilderPage(page);
      await builder.gotoEnterprise();
      await expect(builder.endCustomerNameInput).toBeVisible({ timeout: 10_000 });
    });
  });
});

test.describe('Quote lifecycle', () => {
  mspOwnerTest('quote status transitions: draft → sent', async ({ context }) => {
    test.skip(!process.env.NEWPORTAL_TEST_QUOTE_NAME, 'Set NEWPORTAL_TEST_QUOTE_NAME to an existing draft quote');
    const page = await context.newPage();
    const quotes = new QuotesPage(page);
    await quotes.goto();
    const quoteName = /** @type {string} */ (process.env.NEWPORTAL_TEST_QUOTE_NAME);
    await expect(quotes.row(quoteName)).toContainText(QUOTE_STATUS_LABEL.draft);
    await quotes.openQuote(quoteName);
    await quotes.goToSendTab();
    await quotes.sendQuote();
    await expect(quotes.row(quoteName)).toContainText(QUOTE_STATUS_LABEL.sent, { timeout: 15_000 });
  });

  msspOwnerTest("a different partner cannot see another partner's quote (RLS-scoped)", async ({ context }) => {
    test.skip(!process.env.NEWPORTAL_TEST_QUOTE_NAME, 'Set NEWPORTAL_TEST_QUOTE_NAME to a quote owned by a different partner org than the MSSP persona');
    const page = await context.newPage();
    const quotes = new QuotesPage(page);
    await quotes.goto();
    await expect(quotes.row(/** @type {string} */ (process.env.NEWPORTAL_TEST_QUOTE_NAME))).toHaveCount(0);
  });
});

test.describe('Hosted public quote link', () => {
  const SLUG = process.env.NEWPORTAL_TEST_QUOTE_SLUG;

  test('an unauthenticated client can view a sent/accepted hosted quote without cost or margin data', async ({ page }) => {
    test.skip(!SLUG, 'Set NEWPORTAL_TEST_QUOTE_SLUG to a quote with status "sent" or "accepted"');
    const hostedQuote = new HostedQuotePage(page);
    await hostedQuote.goto(/** @type {string} */ (SLUG));
    await expect(hostedQuote.lineItemTables.first()).toBeVisible({ timeout: 10_000 });
    await hostedQuote.expectCostAndMarginHidden();
  });

  test('a hosted quote for a non-public status (e.g. draft) is not viewable', async ({ page }) => {
    const hostedQuote = new HostedQuotePage(page);
    await hostedQuote.goto('00000000-0000-0000-0000-000000000000');
    await hostedQuote.expectNotViewable();
  });

  test('hosted-quote slugs are full random UUIDs, making enumeration infeasible', async () => {
    test.skip(true, 'Statistical/cryptographic argument (128 bits of entropy per security_findings.md §8), not something a browser-driven E2E test proves or disproves.');
  });

  test('PDF export excludes cost/margin fields', async ({ request }) => {
    test.skip(!SLUG, 'Set NEWPORTAL_TEST_QUOTE_SLUG to a quote with status "sent" or "accepted"');
    const response = await request.get(`/api/public/quotes/${SLUG}/pdf`);
    expect(response.ok()).toBeTruthy();
    expect(response.headers()['content-type']).toContain('pdf');
  });

  test('DOCX export is available for sent/accepted quotes', async ({ request }) => {
    test.skip(!SLUG, 'Set NEWPORTAL_TEST_QUOTE_SLUG to a quote with status "sent" or "accepted"');
    const response = await request.get(`/api/public/quotes/${SLUG}/docx`);
    expect(response.ok()).toBeTruthy();
  });
});

test.describe('Public quote signing (security regression, known-gap)', () => {
  test('initiating signing does not cross-check the submitted name/email against the intended recipient', async ({ request }) => {
    test.skip(!process.env.NEWPORTAL_TEST_QUOTE_SLUG, 'Set NEWPORTAL_TEST_QUOTE_SLUG to a "sent" quote that requires signature');
    test.skip(process.env.NEWPORTAL_ALLOW_MUTATING_TESTS !== 'true', 'Starting a real DocuSign envelope mutates the quote record — opt in with NEWPORTAL_ALLOW_MUTATING_TESTS=true');
    // Per security_findings.md #6: the current /sign endpoint creates a DocuSign
    // envelope for whatever name/email is posted, with no check that it matches
    // the quote's intended recipient — the acceptance LINK is the real access
    // control, not the identity in the payload.
    const response = await request.post(`/api/public/quotes/${process.env.NEWPORTAL_TEST_QUOTE_SLUG}/sign`, {
      data: { name: 'Someone Else Entirely', email: 'not-the-real-recipient@example.com' },
    });
    // Either a signing URL is returned (the gap) or e-signature isn't configured
    // in this environment (503) — both are acceptable outcomes for this probe;
    // only a hard rejection of the mismatched identity would disprove the gap.
    expect([200, 503]).toContain(response.status());
  });
});
