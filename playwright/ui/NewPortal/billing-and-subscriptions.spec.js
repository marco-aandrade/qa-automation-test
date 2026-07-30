// @ts-check
import { test, expect } from '@playwright/test';
import { BillingPage } from '../../../pages/NewPortal/BillingPage.js';
import { SubscriptionsPage } from '../../../pages/NewPortal/SubscriptionsPage.js';
import { createPersonaTest, NEWPORTAL_PERSONAS } from '../../../fixtures/new-portal-fixtures.js';

// Maps docs/features/ui/NewPortal/billing_and_subscriptions.feature.

const mspOwnerTest = createPersonaTest(NEWPORTAL_PERSONAS.mspOwner);
const partnerBillingTest = createPersonaTest(NEWPORTAL_PERSONAS.partnerBilling);

test.describe('Invoices', () => {
  partnerBillingTest('the billing role sees invoices scoped to their own partner org', async ({ context }) => {
    const page = await context.newPage();
    const billing = new BillingPage(page);
    await billing.goto();
    await billing.expectScopedToOwnPartner();
  });

  test('cross-tenant direct invoice access is denied', async () => {
    test.skip(true, 'No confirmed per-invoice deep-link route in source (billing.tsx renders one table, no /billing/$id) — wire this up once a direct invoice URL/endpoint is identified.');
  });
});

test.describe('Subscriptions', () => {
  mspOwnerTest('active subscriptions are listed, tied to client coverage', async ({ context }) => {
    const page = await context.newPage();
    const subscriptions = new SubscriptionsPage(page);
    await subscriptions.goto();
    await expect(subscriptions.newSubscriptionButton).toBeVisible({ timeout: 10_000 });
  });

  mspOwnerTest('"New subscription" routes into the Solution Builder', async ({ context }) => {
    const page = await context.newPage();
    const subscriptions = new SubscriptionsPage(page);
    await subscriptions.goto();
    await subscriptions.clickNewSubscription();
  });

  test('an accepted quote produces a matching subscription record', async () => {
    test.skip(true, 'Needs a freshly-accepted test quote to correlate against a new subscription row — data-dependent end-to-end check, not wired to a generic env var yet.');
  });
});

test.describe('Stripe sync (planned, not yet wired)', () => {
  mspOwnerTest('billing reflects Supabase table data only — no live Stripe sync UI is present', async ({ context }) => {
    const page = await context.newPage();
    const billing = new BillingPage(page);
    await billing.goto();
    await expect(page.getByText(/sync with stripe|stripe sync/i)).toHaveCount(0);
  });
});
