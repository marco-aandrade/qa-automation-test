// @ts-check
import { BasePage } from './BasePage.js';

/**
 * AutonomyPage — /admin/autonomy
 *
 * Global autonomy level (L0 Advisory .. L4 Proactive) plus a risk-score
 * threshold above which actions require human approval. Scoped by the app's
 * global tenant context (same mechanism as SlaPage) — this page has NO
 * in-page tenant selector or policy table of its own.
 *
 * Cross-checked against frontend/app/admin/autonomy/page.tsx — differences
 * from what was speculatively assumed here previously:
 *   - Heading is <Typography.Title level={3}>, not an <h1>.
 *   - There is no autonomy Select and no "Fully Automated / Assisted /
 *     Manual" vocabulary anywhere — the level is chosen via an AntD
 *     <Slider min={0} max={4}> (marks "L0 Advisory".."L4 Proactive") or by
 *     clicking one of 5 small option Cards below it.
 *   - There is no Reset button and no policy table/rows.
 *   - There is a SECOND slider (risk threshold, min=1 max=10) on the same
 *     page — `.ant-slider` alone is ambiguous between the two.
 *   - The 5 level-option Cards are the only Cards on the page rendered with
 *     `size="small"` (the "Current Level" and "Risk Threshold" Cards above
 *     them are default-sized) — `.ant-card-small` is used to disambiguate.
 *   - Nothing here is gated behind a modal: "Save Policy" applies
 *     immediately on click, so a "cancel without saving" flow means never
 *     clicking Save at all, then reloading to confirm the change didn't
 *     persist.
 */
export class AutonomyPage extends BasePage {
  static URL = '/admin/autonomy';

  constructor(page) {
    super(page);
  }

  // ── Selectors ────────────────────────────────────────────────────────────

  get pageHeading()  { return this.page.getByRole('heading', { level: 3, name: 'Autonomy Level Configuration' }); }

  get currentLevelCard() { return this.page.locator('.ant-card').filter({ hasText: 'Current Level:' }); }
  get currentLevelTag()  { return this.currentLevelCard.locator('.ant-tag'); }

  get levelSlider()         { return this.page.locator('.ant-slider').first(); }
  get riskThresholdCard()   { return this.page.locator('.ant-card').filter({ hasText: 'Risk Threshold for Approval' }); }
  get riskThresholdSlider() { return this.riskThresholdCard.locator('.ant-slider'); }

  // The 5 clickable level-option cards (L0..L4), each showing a Tag + description.
  get levelOptionCards() { return this.page.locator('.ant-card-small'); }
  // Card text content is "L0Advisory Only — ..." with no whitespace between
  // the level tag and the description (the visual gap is CSS layout, not an
  // actual space/newline character), so a `\b` word-boundary regex right
  // after the digit never matches — "0" and the following letter are both
  // word characters. Use a negative lookahead for another digit instead
  // (rules out an "L0" match bleeding into a hypothetical "L01"/"L04").
  levelOptionCard(level) { return this.levelOptionCards.filter({ hasText: new RegExp(`^L${level}(?!\\d)`) }); }

  get saveButton() { return this.page.getByRole('button', { name: 'Save Policy' }); }

  // ── Actions ──────────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto(AutonomyPage.URL);
    await this.pageHeading.waitFor({ state: 'visible' });
  }

  async selectLevel(level) {
    await this.levelOptionCard(level).click();
  }

  async getCurrentLevelText() {
    return (await this.currentLevelTag.textContent())?.trim();
  }

  // ── Assertions ───────────────────────────────────────────────────────────

  async expectAutonomyPageVisible() {
    await this.pageHeading.waitFor({ state: 'visible' });
    await this.currentLevelTag.waitFor({ state: 'visible' });
  }
}
