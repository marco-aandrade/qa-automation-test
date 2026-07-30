// @ts-check
const { expect } = require('@playwright/test');

/**
 * Page Object Model for the "Pay" card modal
 * (components/billing/PayCardModal.tsx).
 *
 * Title: `Pay invoice {number}`. Fields: Cardholder name, Card number,
 * Expiry (MM/YYYY), CVC, ZIP. OK button text: `Pay $X.XX`.
 *
 * NEVER submit this modal in a test — it processes a real card payment
 * against a real invoice via QuickBooks. Only structural checks and the
 * cancel path are safe to exercise, same convention as every other
 * mutating action in this suite.
 */
class PayCardModal {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;

    this.modal = page.locator('.ant-modal').filter({ hasText: /Pay invoice/i });
    this.title = this.modal.locator('.ant-modal-title');
    this.okBtn = this.modal.locator('.ant-modal-footer .ant-btn-primary');
    this.cancelBtn = this.modal.locator('.ant-modal-footer .ant-btn:not(.ant-btn-primary)');

    this.cardholderNameInput = this._field('Cardholder name').locator('input');
    this.cardNumberInput     = this._field('Card number').locator('input');
    this.expiryInput         = this._field('Expiry').locator('input');
    this.cvcInput            = this._field('CVC').locator('input');
    this.zipInput            = this._field('ZIP').locator('input');
  }

  /** @param {string} label */
  _field(label) {
    return this.modal
      .locator('.ant-form-item')
      .filter({ has: this.page.locator('label', { hasText: label }) });
  }

  /** @param {string} [invoiceNumber] */
  async waitForOpen(invoiceNumber) {
    await expect(this.modal).toBeVisible();
    if (invoiceNumber) {
      await expect(this.title).toContainText(`Pay invoice ${invoiceNumber}`);
    }
  }

  async waitForClose() {
    await expect(this.modal).not.toBeVisible({ timeout: 10_000 });
  }

  async cancel() {
    await this.cancelBtn.click();
  }
}

module.exports = { PayCardModal };
