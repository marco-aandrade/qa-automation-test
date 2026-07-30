// @ts-check
import { BasePage } from './BasePage.js';

/**
 * AiConfigPage — /admin/ai-config
 *
 * Confirmed live against frontend/app/admin/ai-config/page.tsx: this is NOT
 * a model-selection page (no model Select, no temperature slider/input, no
 * max-tokens/context-limit field, no system-prompt textarea, no Reset or
 * "Test model" button, no table — the speculative version of this file
 * assumed all of that). The real page is a secrets vault for the LLM/
 * observability provider credentials the AI agent pipeline reads at
 * runtime: one Card per provider (Vijilan AI, Anthropic Claude, OpenAI,
 * LangSmith), each with one or more masked fields (Input type="password"
 * with a show/hide eye toggle for secrets, plain text for URL fields), a
 * per-field "Save" button, and — only once a field is already configured —
 * a "Configured"/"Partial"/"Not configured" Badge and a destructive per-
 * field "Delete" button (clears the stored value, falling back to the
 * platform's environment variable).
 *
 * Values are write-only: per the page's own copy, "Values are never
 * returned after saving" — GET only returns a short `hint` (e.g. a `...`-
 * prefixed last-4 for secrets, the literal value for non-secret URL
 * fields). Save/Delete are real, platform-wide, and immediate (no
 * confirmation modal) — this is the single most consequential page in the
 * whole Platform nav group, since it controls which LLM/provider every AI
 * feature in the platform calls. NEVER click a per-field Save or Delete
 * button here.
 */
export class AiConfigPage extends BasePage {
  static URL = '/admin/ai-config';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  // Typography.Title level={3} — renders <h3>, not <h1>.
  get pageHeading() { return this.page.getByRole('heading', { level: 3, name: 'AI Configuration' }); }
  get infoAlert()   { return this.page.locator('.ant-alert-info'); }

  /**
   * Provider cards are titled with a fixed, known label from PROVIDER_META
   * in the live component — scoping on the card's own head title (exact
   * match) avoids false positives from cross-referencing prose (e.g. the
   * Vijilan AI card's description mentions "OpenAI" as a fallback).
   * @param {'Vijilan AI'|'Anthropic Claude'|'OpenAI'|'LangSmith'} providerLabel
   */
  providerCard(providerLabel) {
    return this.page
      .locator('.ant-card')
      .filter({ has: this.page.locator('.ant-card-head-title').getByText(providerLabel, { exact: true }) });
  }

  providerBadge(providerLabel) {
    return this.providerCard(providerLabel).locator('.ant-badge');
  }

  /** Each field row is wrapped in an antd Space.Compact (input + Save button). */
  fieldRows(providerLabel) {
    return this.providerCard(providerLabel).locator('.ant-space-compact');
  }

  fieldInput(providerLabel, index = 0) {
    return this.fieldRows(providerLabel).nth(index).locator('input');
  }

  fieldSaveButton(providerLabel, index = 0) {
    return this.fieldRows(providerLabel).nth(index).getByRole('button', { name: /save/i });
  }

  /**
   * Delete ("clear stored value") buttons, one per already-configured
   * field — not paired to a specific field index (the header row holding
   * this button has no distinguishing class, only inline styles), which is
   * fine since this suite never clicks it and only checks its count/
   * presence as a proxy for "this field is configured".
   */
  deleteButtons(providerLabel) {
    return this.providerCard(providerLabel).locator('button:has(.anticon-delete)');
  }

  get allProviderCards() { return this.page.locator('.ant-card'); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(AiConfigPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
    await this.infoAlert.waitFor({ state: 'visible' });
  }
}
