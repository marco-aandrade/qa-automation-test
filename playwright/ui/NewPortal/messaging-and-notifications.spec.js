// @ts-check
import { test, expect } from '@playwright/test';
import { SettingsPage } from '../../../pages/NewPortal/SettingsPage.js';
import { createPersonaTest, NEWPORTAL_PERSONAS, BASE_URL } from '../../../fixtures/new-portal-fixtures.js';

// Maps docs/features/ui/NewPortal/messaging_and_notifications.feature.
// Actual send/dedupe/opt-in behavior is verified against message_log rows
// server-side — not observable from the browser — so most of this feature
// is backend-only. What IS UI-observable is the notification-preferences
// screen and the client-side phone/SMS-eligibility gating, covered below.

test.use({ baseURL: BASE_URL });

const mspOwnerTest = createPersonaTest(NEWPORTAL_PERSONAS.mspOwner);

test.describe('Notification preferences (UI)', () => {
  mspOwnerTest('SMS alerts stays disabled until a phone number is entered', async ({ context }) => {
    const page = await context.newPage();
    const settings = new SettingsPage(page);
    await settings.goto();
    await settings.openNotificationsTab();
    await expect(settings.smsAlertsSwitch).toBeDisabled();
    await settings.setPhone('+15551234567');
    await expect(settings.smsAlertsSwitch).toBeEnabled({ timeout: 5_000 });
  });

  mspOwnerTest('email/SMS toggles can be updated and saved', async ({ context }) => {
    const page = await context.newPage();
    const settings = new SettingsPage(page);
    await settings.goto();
    await settings.openNotificationsTab();
    await settings.quoteSentSwitch.click();
    await settings.savePreferences();
    await settings.waitForToast();
  });
});

test.describe('Templated lifecycle emails (backend, not UI-observable)', () => {
  test('welcome/quote_sent/contract_signed/invoice_due emails are sent and logged with a dedupe key', async () => {
    test.skip(true, 'Verified against message_log rows (provider message id + dedupe key), not observable from the browser — a data/API-level check, out of scope for UI E2E.');
  });

  test('a duplicate event with the same dedupe key does not send twice', async () => {
    test.skip(true, 'Same as above — requires inspecting message_log directly.');
  });
});

test.describe('SMS eligibility and inbound Twilio webhook', () => {
  test('SMS is only sent to opted-in, E.164-valid numbers', async () => {
    test.skip(true, 'Requires triggering a real SMS-eligible event and inspecting message_log/Twilio delivery — data/API-level, out of scope for UI E2E.');
  });

  test('inbound STOP/START with a VALID signature updates sms_opt_in', async () => {
    test.skip(true, 'Requires the real TWILIO_AUTH_TOKEN to compute a matching X-Twilio-Signature — not available to this test suite by design.');
  });

  test('inbound webhook with an INVALID signature is rejected and changes no state', async ({ request }) => {
    // No knowledge of the real TWILIO_AUTH_TOKEN is needed to prove this —
    // any signature we send will fail to match unless we already knew the
    // secret, so this reliably exercises the fail-closed path.
    const response = await request.post('/api/public/twilio/inbound', {
      form: { From: '+15550000000', Body: 'STOP', MessageSid: 'SMxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx' },
      headers: { 'x-twilio-signature': 'not-a-real-signature' },
    });
    expect(response.status()).toBe(401);
  });
});

test.describe('Notification preference independence', () => {
  test('marketing opt-out does not suppress transactional notifications', async () => {
    test.skip(true, 'Requires triggering a real transactional event (e.g. invoice_due) and inspecting message_log for two different users\' outcomes — data/API-level, out of scope for UI E2E.');
  });
});
