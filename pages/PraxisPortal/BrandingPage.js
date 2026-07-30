// @ts-check
import { BasePage } from './BasePage.js';

/**
 * BrandingPage — /admin/branding
 * White-label branding customization with a live preview pane.
 *
 * Cross-checked against the live frontend (app/admin/branding/page.tsx,
 * components/branding/LivePreview.tsx). The original page object was
 * written speculatively and did NOT match the real DOM — corrected here:
 *   - There is no heading element at all on this page — not an `<h1>`,
 *     not even a lower-level one. The title is an AntD
 *     `<Typography.Text strong>Branding & White-Label</Typography.Text>`.
 *   - The live preview pane carries `data-testid="branding-live-preview"`
 *     (confirmed in LivePreview.tsx) — the old `[class*="LivePreview"]`
 *     guess never matched any real class name.
 *   - Fields are: Display Name (required), Logo URL (text) + a separate
 *     "Upload logo (SVG/PNG)" button (the only `input[type="file"]` on the
 *     page — there is no favicon *upload*, only a Favicon URL *text*
 *     field), Primary / Secondary / CTA accent colors (three
 *     `input[type="color"]`, labelled "Primary"/"Secondary"/"CTA accent" —
 *     NOT "Primary Color"), Login Copy, Support Email, Support URL, and
 *     Custom Domain.
 *   - There is NO reset-to-default button, NO theme Select, and NO
 *     Cancel/Discard control anywhere on this page — only "Save Branding".
 *     Verified as an actual gap below (asserted absent), not assumed.
 *   - A tenant-picker Select (only rendered once tenants have loaded)
 *     lets an admin choose which tenant's branding they're editing.
 */
export class BrandingPage extends BasePage {
  static URL = '/admin/branding';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()        { return this.page.getByText('Branding & White-Label', { exact: true }); }
  get livePreview()        { return this.page.locator('[data-testid="branding-live-preview"]'); }

  get displayNameInput()   { return this.page.getByLabel(/display name/i); }
  get logoUrlInput()       { return this.page.getByLabel(/^logo url$/i); }
  get uploadLogoButton()   { return this.page.getByRole('button', { name: /upload logo/i }); }
  get logoFileInput()      { return this.page.locator('input[type="file"]'); }
  get faviconUrlInput()    { return this.page.getByLabel(/favicon url/i); }
  get primaryColorInput()  { return this.page.getByLabel(/^primary$/i); }
  get secondaryColorInput(){ return this.page.getByLabel(/^secondary$/i); }
  get ctaColorInput()      { return this.page.getByLabel(/cta accent/i); }
  get loginCopyInput()     { return this.page.getByLabel(/login copy/i); }
  get supportEmailInput()  { return this.page.getByLabel(/support email/i); }
  get supportUrlInput()    { return this.page.getByLabel(/support url/i); }
  get customDomainInput()  { return this.page.getByLabel(/custom domain/i); }
  get saveButton()         { return this.page.getByRole('button', { name: /save branding/i }); }
  get tenantPickerSelect() { return this.page.locator('.ant-select'); }

  // Confirmed absent from this build — see file header. Kept as a locator
  // (rather than a bare assumption) so the spec can assert `count() === 0`.
  get resetToDefaultButton() { return this.page.getByRole('button', { name: /reset|restore.*default/i }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(BrandingPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async setDisplayName(name) {
    await this.displayNameInput.clear();
    await this.displayNameInput.fill(name);
  }

  async setPrimaryColor(hexColor) {
    await this.primaryColorInput.fill(hexColor);
  }

  async saveBranding() {
    await this.saveButton.click();
    await this.waitForSuccessToast();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectBrandingPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async expectLivePreviewVisible() {
    await this.livePreview.waitFor({ state: 'visible' });
  }
}
