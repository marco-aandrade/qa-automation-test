// @ts-check
import { BasePage } from './BasePage.js';

/**
 * CustomerHealthPage — /admin/customer-health
 *
 * NOT confirmed live as a real page: frontend/app/admin/customer-health/page.tsx
 * is currently a redirect stub —
 *   useEffect(() => { router.replace("/admin/iam"); }, [router]);
 *   return null;
 * — it renders nothing and immediately bounces to /admin/iam. The backend
 * scenarios in docs/features/ui/Praxis/dashboard.feature ("Platform admin
 * views customer health scores" / "Customer health score degrades when SLA
 * is breached") only exercise the API today; there is no customer-health UI
 * to assert against. This page object intentionally only models that
 * redirect so the gap stays visible in test coverage rather than being
 * silently skipped.
 */
export class CustomerHealthPage extends BasePage {
  static URL = '/admin/customer-health';

  constructor(page) {
    super(page);
  }

  async goto() {
    await this.page.goto(CustomerHealthPage.URL);
  }

  /** Asserts the current stub behavior: an immediate client-side redirect to /admin/iam. */
  async expectRedirectedToIam() {
    await this.page.waitForURL(/\/admin\/iam/, { timeout: 10_000 });
  }
}
