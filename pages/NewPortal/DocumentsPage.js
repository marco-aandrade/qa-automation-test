// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Page Object Model for /documents (new-portal/src/routes/documents.tsx) —
 * the real DocuSign-sourced signed-document archive (Mutual NDA & MSA,
 * e-signed quotes), archived automatically on DocuSign completion.
 * Owner/admin-only (`canManageTeam`); other roles see an explanatory
 * message instead of the list.
 */
export class DocumentsPage extends BasePage {
  static URL = '/documents';

  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);
    this.ownerAdminOnlyMessage = page.getByText("An owner or admin can view your organization's signed documents.");
    this.emptyStateMessage = page.getByText('No signed documents yet');
    this.docRows = page.locator('li, [class*="row"]').filter({ has: page.getByRole('button', { name: 'Download' }) });
  }

  async goto() {
    await this.page.goto(DocumentsPage.URL);
    await this.page.waitForLoadState('domcontentloaded');
  }

  /** @param {string} title */
  docRow(title) {
    return this.page.getByText(title).locator('xpath=ancestor::*[self::li or contains(@class, "row")][1]');
  }

  /** @param {string} title */
  async download(title) {
    const [download] = await Promise.all([
      this.page.waitForEvent('download'),
      this.docRow(title).getByRole('button', { name: 'Download' }).click(),
    ]);
    return download;
  }
}
