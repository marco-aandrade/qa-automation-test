// @ts-check
import { expect } from '@playwright/test';
import { BasePage } from './BasePage.js';

/**
 * Nav hrefs from `__root.tsx` → `AppSidebar` (nav-config.ts), confirmed from
 * source. Keyed by href (not visible label) because a few labels repeat
 * between the partner nav and the staff nav (e.g. "Integrations", "Audit
 * log" both exist at two different hrefs) — `getByRole('link', {name})`
 * would be ambiguous for those.
 */
export const PARTNER_NAV = {
  dashboard: '/',
  solutions: '/solutions',
  subscriptions: '/subscriptions',
  clients: '/clients',
  integrations: '/integrations',
  quotes: '/quotes',
  threatAssess: '/threat-assess',
  guard: '/guard',
  enterprise: '/solutions/enterprise',
  academy: '/academy',
  salesHub: '/sales-hub',
  marketingHub: '/marketing-hub',
  devices: '/devices',
  reports: '/reports',
  documents: '/documents',
  contracts: '/contracts',
  billing: '/billing',
  team: '/team',
  auditLog: '/audit-log',
  settings: '/settings',
};

export const STAFF_NAV = {
  overview: '/admin',
  approvals: '/admin/approvals',
  partners: '/admin/partners',
  onboarding: '/admin/onboarding',
  activity: '/admin/activity',
  users: '/admin/users',
  catalog: '/admin/catalog',
  integrations: '/admin/integrations',
  audit: '/admin/audit',
};

/**
 * Page Object Model for the authenticated app shell — everything
 * `__root.tsx` renders around `<Outlet/>`: `AppSidebar`,
 * `PendingApprovalBanner`, `ImpersonationBanner`, `OnboardingWizard`, the
 * account-menu dropdown, and the legal-reacceptance interstitial. One POM
 * per concern would just duplicate `page` plumbing for pieces that appear
 * on every route, so they're grouped here.
 */
export class AppShellPage extends BasePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    super(page);

    // ── Sidebar nav ──────────────────────────────────────────────────────
    /** While `roleResolved` is false the sidebar renders 5 pulsing skeleton divs instead of links — wait for a known link before asserting nav state. */
    this.navSkeleton = page.locator('a[href="/"]');

    // ── Account menu ─────────────────────────────────────────────────────
    this.accountMenuButton = page.getByRole('button', { name: 'Account menu' });
    this.profileMenuItem = page.getByRole('menuitem', { name: 'Profile' });
    this.settingsMenuItem = page.getByRole('menuitem', { name: 'Settings' });
    this.logOutMenuItem = page.getByRole('menuitem', { name: 'Log out' });

    // ── Pending / suspended banner (components/portal/pending-banner.tsx) ─
    this.suspendedBanner = page.getByText('Account suspended.');
    this.notApprovedBanner = page.getByText('Account not approved.');
    this.pendingApprovalBanner = page.getByText('Account pending approval.');

    // ── Impersonation banner (role="status") ────────────────────────────
    this.impersonationBanner = page.getByRole('status');
    this.readWritePill = this.impersonationBanner.getByText('Read-write');
    this.readOnlyPill = this.impersonationBanner.getByText('Read-only');
    this.switchToReadOnlyButton = page.getByRole('button', { name: 'Switch to read-only' });
    this.switchToActButton = page.getByRole('button', { name: 'Switch to act-as' });
    this.exitImpersonationButton = page.getByRole('button', { name: 'Exit' });

    // ── Onboarding wizard (Radix Dialog) ─────────────────────────────────
    this.onboardingSkipButton = page.getByRole('button', { name: 'Skip setup' });
    this.onboardingBackButton = page.getByRole('button', { name: 'Back' });
    this.onboardingNextButton = page.getByRole('button', { name: 'Next' });
    this.onboardingGoToDashboardButton = page.getByRole('button', { name: 'Go to dashboard' });

    // ── Legal reacceptance interstitial (components/portal/legal-acceptance.tsx) ─
    this.legalGateHeading = page.getByRole('heading', { name: 'Our Terms have been updated' });
    this.declineAndSignOutButton = page.getByRole('button', { name: 'Decline & sign out' });
    this.acceptNewTermsButton = page.getByRole('button', { name: 'Accept new Terms' });
  }

  // ── Navigation ───────────────────────────────────────────────────────────

  async goto() {
    await this.page.goto('/');
    await this.waitForNavReady();
  }

  async waitForNavReady() {
    await expect(this.navSkeleton).toBeVisible({ timeout: 15_000 });
  }

  /** @param {keyof typeof PARTNER_NAV} key */
  navLink(key) {
    return this.page.locator(`a[href="${PARTNER_NAV[key]}"]`);
  }

  /** @param {keyof typeof STAFF_NAV} key */
  staffNavLink(key) {
    return this.page.locator(`a[href="${STAFF_NAV[key]}"]`);
  }

  /** @param {keyof typeof PARTNER_NAV} key */
  async gotoNav(key) {
    await this.navLink(key).click();
    await this.page.waitForURL(new RegExp(`${PARTNER_NAV[key].replace(/[/]/g, '\\/')}$`));
  }

  /** @param {keyof typeof STAFF_NAV} key */
  async gotoStaffNav(key) {
    await this.staffNavLink(key).click();
    await this.page.waitForURL(new RegExp(`${STAFF_NAV[key].replace(/[/]/g, '\\/')}$`));
  }

  // ── Account menu ─────────────────────────────────────────────────────────

  async openAccountMenu() {
    await this.accountMenuButton.click();
  }

  async logOut() {
    await this.openAccountMenu();
    await this.logOutMenuItem.click();
    await this.page.waitForURL(/\/login$/);
  }

  // ── Impersonation banner ─────────────────────────────────────────────────

  /** @param {string} partnerName */
  actingAsLabel(partnerName) {
    return this.impersonationBanner.getByText(`Acting as ${partnerName}`);
  }

  /** @param {string} partnerName */
  viewingAsLabel(partnerName) {
    return this.impersonationBanner.getByText(`Viewing as ${partnerName}`);
  }

  async switchToActMode() {
    await this.switchToActButton.click();
  }

  async exitImpersonation() {
    await this.exitImpersonationButton.click();
    await this.page.waitForURL(/\/admin$/);
  }

  async expectNoImpersonationBanner() {
    await expect(this.impersonationBanner).not.toBeVisible();
  }

  // ── Onboarding wizard ─────────────────────────────────────────────────────

  async expectOnboardingWizardVisible() {
    await expect(this.dialog).toBeVisible({ timeout: 10_000 });
  }

  async skipOnboarding() {
    await this.onboardingSkipButton.click();
    await expect(this.dialog).not.toBeVisible();
  }

  // ── Legal reacceptance gate ───────────────────────────────────────────────

  async expectLegalGateVisible() {
    await expect(this.legalGateHeading).toBeVisible({ timeout: 10_000 });
  }

  async acceptUpdatedTerms() {
    await this.acceptNewTermsButton.click();
    await expect(this.legalGateHeading).not.toBeVisible();
  }
}
