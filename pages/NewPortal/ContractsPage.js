// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for /contracts (new-portal/src/routes/contracts.tsx) —
 * the "Legal Document Engine". Despite the Gherkin doc's naming
 * ("DocuSign integration"), contract generation/signing here actually runs
 * through **PandaDoc** — DocuSign is the archive for already-signed
 * documents, surfaced separately on /documents (see DocumentsPage.js). The
 * "Mutual NDA" gate from the Gherkin doc is this page's "NDA gate" tab
 * (`NdaGateTab`), not a separate interstitial component.
 */
export class ContractsPage extends BasePage {
  static URL = '/contracts';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.generateDocumentButton = page.getByRole('button', { name: 'Generate document' });

    // Tabs
    this.documentsTab = page.getByRole('tab', { name: 'Documents' });
    this.templatesTab = page.getByRole('tab', { name: 'Templates' });
    this.ndaGateTab = page.getByRole('tab', { name: 'NDA gate' });
    this.guardrailsTab = page.getByRole('tab', { name: 'Guardrails & SLA' });
    this.auditLogTab = page.getByRole('tab', { name: 'Audit log' });

    // Documents tab
    this.documentsTable = page.locator('table');

    // NDA gate tab
    this.ndaGateHeading = page.getByRole('heading', { name: 'NDA-gated engagements' });
    this.noNdaEngagementsMessage = page.getByText('No engagements under NDA yet');
    this.generateMndaButton = page.getByRole('button', { name: 'Generate mNDA' });

    // Generate dialog (PandaDoc)
    this.generateDialogHeading = page.getByRole('heading', { name: 'Generate via PandaDoc' });
    this.dialogClientSelect = page.getByRole('combobox').filter({ hasText: /Pick a client|Client/ });
    this.createAndSendButton = page.getByRole('button', { name: 'Create & send via PandaDoc' });

    // Summary tiles
    this.signedTile = page.getByText('Signed', { exact: true });
    this.inFlightTile = page.getByText(/In flight/);
    this.voidTile = page.getByText('Void', { exact: true });
  }

  async goto() {
    await this.page.goto(ContractsPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** @param {string} reference */
  documentRow(reference) {
    return this.documentsTable.locator('tr').filter({ hasText: reference });
  }

  async openGenerateDialog() {
    await this.generateDocumentButton.click();
    await this.waitForDialog();
  }

  /** @param {string} templateShortName @param {string} clientName */
  async generateDocument(templateShortName, clientName) {
    await this.openGenerateDialog();
    await this.page.getByRole('button', { name: templateShortName }).click();
    await this.dialogClientSelect.click();
    await this.page.getByRole('option', { name: clientName }).click();
    await this.createAndSendButton.click();
  }

  async openNdaGateTab() {
    await this.ndaGateTab.click();
  }

  async generateMnda(clientName) {
    await this.openNdaGateTab();
    await this.generateMndaButton.click();
    await this.waitForDialog();
    await this.dialogClientSelect.click();
    await this.page.getByRole('option', { name: clientName }).click();
    await this.createAndSendButton.click();
  }

  /** @param {string} reference */
  async sendForSignature(reference) {
    await this.documentRow(reference).getByRole('button', { name: 'Send' }).click();
  }

  /** @param {string} reference */
  async markSigned(reference) {
    await this.documentRow(reference).getByRole('button', { name: 'Mark signed' }).click();
  }
}
