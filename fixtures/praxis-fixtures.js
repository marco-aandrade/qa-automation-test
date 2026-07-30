// @ts-check
import fs from 'fs';
import path from 'path';
import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/PraxisPortal/LoginPage.js';
import dotenv from 'dotenv';
dotenv.config();

export const BASE_URL = process.env.PRAXIS_BASE_URL;

/**
 * The two Praxis user roles every UI spec under playwright/ui/Praxis must
 * run against, per role-based coverage requirements (Vijilan admin vs.
 * Partner-tier tenant scoping). Credentials come from the environment —
 * PRAXIS_VIJILAN_USER(_PASSWORD) and PRAXIS_PARTNER_USER(_PASSWORD).
 */
export const PRAXIS_ROLES = [
  { name: 'Vijilan', email: process.env.PRAXIS_VIJILAN_USER, password: process.env.PRAXIS_VIJILAN_USER_PASSWORD },
  { name: 'Partner', email: process.env.PRAXIS_PARTNER_USER, password: process.env.PRAXIS_PARTNER_USER_PASSWORD },
];

const SESSION_TTL_MS = 3 * 60 * 1000;
/** In-memory cache, keyed by role name — avoids re-reading the session file from disk on every call within the same worker process. */
const inMemoryCache = new Map();

/** Shared session-cache filename for a role, reused across every Praxis spec file. */
function sessionFileForRole(role) {
  return `praxis-${role.name.toLowerCase()}-session.json`;
}

/**
 * Returns a valid storageState for the given role, logging in only if
 * nothing recent is cached — on disk (shared across worker processes and
 * spec files) or in memory (within this process). Exported directly so a
 * single test can hold sessions for *two* roles at once (e.g. a Vijilan vs.
 * Partner comparison) without going through the single-role `context`
 * fixture built by createAuthedTest().
 *
 * Logging in fresh per test (or caching only in a plain module-level
 * variable, which only dedupes *within* a single worker process) hits the
 * backend's login rate-limit after ~5 rapid attempts once Playwright
 * schedules tests across several parallel worker processes: each worker
 * ends up firing its own concurrent /login request, tripping the rate
 * limit from the other side and leaving the page stuck on /login until the
 * waitForURL below times out. The lock ensures only one worker performs the
 * actual login request at a time; every other worker (and every other spec
 * file using the same role) reads the resulting cached storageState instead.
 * @param {{name: string, email: string | undefined, password: string | undefined}} role
 * @param {import('@playwright/test').Browser} browser
 */
export async function getRoleStorageState(role, browser) {
  const cached = inMemoryCache.get(role.name);
  if (cached && Date.now() - cached.cachedAt <= SESSION_TTL_MS) {
    return cached.storageState;
  }

  const sessionFileName = sessionFileForRole(role);
  const SESSION_STATE_FILE = path.join(process.cwd(), 'playwright', '.auth', sessionFileName);
  const SESSION_LOCK_FILE  = `${SESSION_STATE_FILE}.lock`;

  function readSharedState() {
    if (!fs.existsSync(SESSION_STATE_FILE)) return null;
    if (Date.now() - fs.statSync(SESSION_STATE_FILE).mtimeMs > SESSION_TTL_MS) return null;
    return JSON.parse(fs.readFileSync(SESSION_STATE_FILE, 'utf-8'));
  }

  /** Exclusive-create spin lock so only one worker process logs in at a time. */
  async function withLock(fn) {
    fs.mkdirSync(path.dirname(SESSION_LOCK_FILE), { recursive: true });
    const deadline = Date.now() + 25_000;
    for (;;) {
      try {
        fs.writeFileSync(SESSION_LOCK_FILE, String(process.pid), { flag: 'wx' });
        break;
      } catch (err) {
        if (err.code !== 'EEXIST' || Date.now() > deadline) throw err;
        await new Promise((resolve) => setTimeout(resolve, 200 + Math.random() * 200));
      }
    }
    try {
      return await fn();
    } finally {
      fs.rmSync(SESSION_LOCK_FILE, { force: true });
    }
  }

  let sharedState = readSharedState();
  if (!sharedState) {
    sharedState = await withLock(async () => {
      // Another worker may have refreshed the session while we were
      // waiting for the lock — re-check before logging in again.
      const state = readSharedState();
      if (state) return state;

      const loginContext = await browser.newContext({ baseURL: BASE_URL });
      const loginPage = await loginContext.newPage();
      const login = new LoginPage(loginPage);
      await login.goto();
      await login.login(role.email, role.password);
      // The app polls dashboard APIs continuously, so 'networkidle' never
      // resolves — wait for the redirect away from /login instead.
      await loginPage.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20_000 });
      const freshState = await loginContext.storageState();
      fs.writeFileSync(SESSION_STATE_FILE, JSON.stringify(freshState));
      await loginContext.close();
      return freshState;
    });
  }

  inMemoryCache.set(role.name, { storageState: sharedState, cachedAt: Date.now() });
  return sharedState;
}

/**
 * Builds a `test` instance whose `context` fixture is authenticated as the
 * given role — see getRoleStorageState() for the session-caching rationale.
 * @param {{name: string, email: string | undefined, password: string | undefined}} role
 */
export function createAuthedTest(role) {
  return base.extend({
    context: async ({ browser }, use) => {
      const storageState = await getRoleStorageState(role, browser);
      const context = await browser.newContext({ baseURL: BASE_URL, storageState });
      await use(context);
      await context.close();
    },
  });
}
