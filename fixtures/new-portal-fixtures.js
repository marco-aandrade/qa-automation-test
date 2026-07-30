// @ts-check
import fs from 'fs';
import path from 'path';
import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/NewPortal/LoginPage.js';
import dotenv from 'dotenv';
dotenv.config();

export const BASE_URL = process.env.NEWPORTAL_BASE_URL;

/**
 * Gate for every persona-authenticated NewPortal spec. The quick-login panel
 * (new-portal/src/components/auth/dev-login-panel.tsx) only renders when the
 * target build was built with VITE_DEV_LOGIN or VITE_DEMO_LOGIN — a plain
 * production build never exposes it, so there's no email/password + MFA
 * path we can drive headlessly without real TOTP secrets. Set
 * NEWPORTAL_QUICK_LOGIN_ENABLED=true only when pointing at such a build.
 */
export const QUICK_LOGIN_ENABLED = process.env.NEWPORTAL_QUICK_LOGIN_ENABLED === 'true';

/**
 * Mirrors new-portal/src/lib/dev-logins.ts DEV_PERSONAS exactly — one-click
 * seeded test accounts (scripts/seed-test-accounts.mjs in that repo). Each
 * `audience` persona owns its own partner org (for audience-type coverage);
 * the `role` personas all belong to the same "Meridian IT Group" MSP (for
 * permission/RBAC coverage); the `platform` personas are Vijilan internal
 * staff.
 */
export const NEWPORTAL_PERSONAS = {
  mspOwner: { email: 'partner.owner@test.vijilan.io', label: 'MSP', audience: 'msp' },
  msspOwner: { email: 'mssp.owner@test.vijilan.io', label: 'MSSP', audience: 'mssp' },
  varOwner: { email: 'var.owner@test.vijilan.io', label: 'VAR', audience: 'var' },
  distributorOwner: { email: 'distributor.owner@test.vijilan.io', label: 'Distributor', audience: 'distributor' },
  vcisoOwner: { email: 'vciso.owner@test.vijilan.io', label: 'vCISO', audience: 'vciso' },
  enterpriseOwner: { email: 'enterprise.owner@test.vijilan.io', label: 'Enterprise', audience: 'enterprise' },
  partnerAdmin: { email: 'partner.admin@test.vijilan.io', label: 'Admin', role: 'admin' },
  partnerTech: { email: 'partner.tech@test.vijilan.io', label: 'Technician', role: 'technician' },
  partnerBilling: { email: 'partner.billing@test.vijilan.io', label: 'Billing', role: 'billing' },
  partnerViewer: { email: 'partner.viewer@test.vijilan.io', label: 'Viewer', role: 'viewer' },
  platformOwner: { email: 'platform.owner@test.vijilan.io', label: 'Platform Owner', role: 'platform_owner' },
  platformAdmin: { email: 'platform.admin@test.vijilan.io', label: 'Platform Admin', role: 'platform_admin' },
  platformUser: { email: 'platform.user@test.vijilan.io', label: 'Platform User', role: 'platform_user' },
};

const SESSION_TTL_MS = 3 * 60 * 1000;
/** In-memory cache, keyed by persona email — avoids re-reading the session file from disk on every call within the same worker process. */
const inMemoryCache = new Map();

/** Shared session-cache filename for a persona, reused across every NewPortal spec file. */
function sessionFileForPersona(persona) {
  return `newportal-${persona.email.split('@')[0]}-session.json`;
}

/**
 * Returns a valid storageState for the given persona, quick-logging in only
 * if nothing recent is cached — on disk (shared across worker processes and
 * spec files) or in memory (within this process). Same session-caching
 * rationale and cross-worker file lock as fixtures/praxis-fixtures.js
 * getRoleStorageState(): logging in fresh per test trips Supabase's own
 * auth rate limit once several workers fire concurrent sign-ins.
 * @param {{email: string}} persona
 * @param {import('@playwright/test').Browser} browser
 */
export async function getPersonaStorageState(persona, browser) {
  const cached = inMemoryCache.get(persona.email);
  if (cached && Date.now() - cached.cachedAt <= SESSION_TTL_MS) {
    return cached.storageState;
  }

  const sessionFileName = sessionFileForPersona(persona);
  const SESSION_STATE_FILE = path.join(process.cwd(), 'playwright', '.auth', sessionFileName);
  const SESSION_LOCK_FILE = `${SESSION_STATE_FILE}.lock`;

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
      const state = readSharedState();
      if (state) return state;

      const loginContext = await browser.newContext({ baseURL: BASE_URL });
      const loginPage = await loginContext.newPage();
      const login = new LoginPage(loginPage);
      await login.goto();
      await login.quickLoginAs(persona);
      const freshState = await loginContext.storageState();
      fs.writeFileSync(SESSION_STATE_FILE, JSON.stringify(freshState));
      await loginContext.close();
      return freshState;
    });
  }

  inMemoryCache.set(persona.email, { storageState: sharedState, cachedAt: Date.now() });
  return sharedState;
}

/**
 * Builds a `test` instance whose `context` fixture is authenticated as the
 * given persona. Every test built from it skips itself when
 * QUICK_LOGIN_ENABLED is false, since there is no other headless path past
 * the MFA gate for a seeded account.
 * @param {{email: string}} persona
 */
export function createPersonaTest(persona) {
  return base.extend({
    context: async ({ browser }, use, testInfo) => {
      testInfo.skip(!QUICK_LOGIN_ENABLED, 'NEWPORTAL_QUICK_LOGIN_ENABLED is not "true" — quick-login panel is unavailable on this build');
      const storageState = await getPersonaStorageState(persona, browser);
      const context = await browser.newContext({ baseURL: BASE_URL, storageState });
      await use(context);
      await context.close();
    },
  });
}
