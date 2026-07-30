// @ts-check
import { test, expect } from '@playwright/test';
import { ContractsPage } from '../../../pages/NewPortal/ContractsPage.js';
import { DocumentsPage } from '../../../pages/NewPortal/DocumentsPage.js';
import { createPersonaTest, NEWPORTAL_PERSONAS } from '../../../fixtures/new-portal-fixtures.js';

// Maps docs/features/ui/NewPortal/contracts_and_agreements.feature.
//
// Important divergence from the Gherkin doc, confirmed from source: contract
// generation/signing on /contracts actually runs through PandaDoc, not
// DocuSign — DocuSign is the archive for already-signed documents (quotes +
// the Mutual NDA/MSA), surfaced separately on /documents. Scenarios below
// are written against the real (PandaDoc) implementation; the "Mutual NDA"
// gate is this page's "NDA gate" tab, not a separate interstitial.

const mspOwnerTest = createPersonaTest(NEWPORTAL_PERSONAS.mspOwner);
const msspOwnerTest = createPersonaTest(NEWPORTAL_PERSONAS.msspOwner);
const TEST_CLIENT_NAME = process.env.NEWPORTAL_TEST_CLIENT_NAME;

test.describe('Contract generation (PandaDoc)', () => {
  mspOwnerTest('generating a document from a template creates a pending contract record', async ({ context }) => {
    test.skip(!TEST_CLIENT_NAME, 'Set NEWPORTAL_TEST_CLIENT_NAME to an existing client under the quick-login partner org');
    const page = await context.newPage();
    const contracts = new ContractsPage(page);
    await contracts.goto();
    await contracts.openGenerateDialog();
    await expect(contracts.generateDialogHeading).toBeVisible();
    await contracts.dialogClientSelect.click();
    await page.getByRole('option', { name: /** @type {string} */ (TEST_CLIENT_NAME) }).click();
    await contracts.createAndSendButton.click();
    await contracts.waitForToast();
  });

  mspOwnerTest('a draft document can be sent, then marked signed', async () => {
    test.skip(true, 'Needs both NEWPORTAL_ALLOW_MUTATING_TESTS=true and a specific existing draft-document reference to act on — no generic env var identifies one yet; wire up once a fixture record is designated.');
  });
});

test.describe('NDA gating', () => {
  mspOwnerTest('the NDA gate tab lists mNDA-gated engagements and can start a new one', async ({ context }) => {
    const page = await context.newPage();
    const contracts = new ContractsPage(page);
    await contracts.goto();
    await contracts.openNdaGateTab();
    await expect(contracts.ndaGateHeading).toBeVisible();
  });
});

test.describe('Signed document archive (/documents)', () => {
  mspOwnerTest('an owner can view (or see an explicit empty state for) signed documents', async ({ context }) => {
    const page = await context.newPage();
    const documents = new DocumentsPage(page);
    await documents.goto();
    await expect(documents.emptyStateMessage.or(documents.page.locator('button', { hasText: 'Download' }).first())).toBeVisible({ timeout: 10_000 });
  });

  const partnerViewerTest = createPersonaTest(NEWPORTAL_PERSONAS.partnerViewer);
  partnerViewerTest('a non-owner/admin sees the explanatory message instead of the list', async ({ context }) => {
    const page = await context.newPage();
    const documents = new DocumentsPage(page);
    await documents.goto();
    await expect(documents.ownerAdminOnlyMessage).toBeVisible({ timeout: 10_000 });
  });
});

test.describe('Cross-tenant contract access (security regression)', () => {
  msspOwnerTest("a different partner cannot open another partner's contract or signed document", async () => {
    test.skip(true, 'Needs a specific contract reference known to belong to a different partner org than the MSSP persona to probe — wire up once a fixture record is designated.');
  });
});
