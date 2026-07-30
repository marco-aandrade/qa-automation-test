/**
 * Generic portal crawler / locator harvester.
 *
 * Logs into any portal using CRAWLER_URL / CRAWLER_LOGIN / CRAWLER_PASSWORD (see .env.dist),
 * then crawls same-origin pages reachable from it and, for every interactive element found,
 * writes a ready-to-use Playwright locator to a .txt file under playwright/crawler/output/.
 *
 * This is a QA convenience tool for quickly scaffolding Page Object locators on portals that
 * don't have automated tests yet — it is not a replacement for reviewing/curating the output.
 *
 * Usage:
 *   npm run crawl
 *
 * Env vars (see .env.dist):
 *   CRAWLER_URL        - portal login URL to start from (required)
 *   CRAWLER_LOGIN      - username/email to fill into the login form (required)
 *   CRAWLER_PASSWORD   - password to fill into the login form (required)
 *   CRAWLER_MAX_PAGES  - max number of pages to visit (default 25)
 *   CRAWLER_MAX_DEPTH  - max link-following depth from the start page (default 3)
 *   CRAWLER_HEADLESS   - "false" to watch the browser run (default true)
 *   CRAWLER_PAUSE      - "true" to open the Playwright Inspector right after login, so you can
 *                        manually pick locators (Inspector's "Pick locator" tool) before the
 *                        automated harvest continues. Resume from the Inspector toolbar.
 */

require('dotenv').config();
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

function required(value, name) {
  if (!value) {
    throw new Error(`Environment variable ${name} is required. Set it in .env (see .env.dist).`);
  }
  return value;
}

const CONFIG = {
  url: required(process.env.CRAWLER_URL, 'CRAWLER_URL'),
  login: required(process.env.CRAWLER_LOGIN, 'CRAWLER_LOGIN'),
  password: required(process.env.CRAWLER_PASSWORD, 'CRAWLER_PASSWORD'),
  maxPages: parseInt(process.env.CRAWLER_MAX_PAGES || '25', 10),
  maxDepth: parseInt(process.env.CRAWLER_MAX_DEPTH || '3', 10),
  headless: (process.env.CRAWLER_HEADLESS ?? process.env.HEADLESS ?? 'true') === 'true',
  pauseAfterLogin: process.env.CRAWLER_PAUSE === 'true',
  outDir: path.join(__dirname, 'output'),
};

const SKIP_EXTENSIONS = ['.pdf', '.zip', '.exe', '.dmg', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.csv', '.xlsx', '.docx', '.mp4'];
const SKIP_LINK_KEYWORDS = ['logout', 'log-out', 'signout', 'sign-out'];

// ---------------------------------------------------------------------------
// Login (generic heuristics — works across most email/password login forms)
// ---------------------------------------------------------------------------
async function attemptLogin(page, login, password) {
  const passwordField = page.locator('input[type="password"]:visible').first();
  if (!(await passwordField.count())) {
    console.log('[crawler] No password field found on the start page — continuing without login.');
    return false;
  }

  const userFieldCandidates = [
    'input[type="email"]:visible',
    'input[autocomplete="username"]:visible',
    'input[name*="email" i]:visible',
    'input[name*="user" i]:visible',
    'input[id*="email" i]:visible',
    'input[id*="user" i]:visible',
    'input[type="text"]:visible',
  ];
  let userField = null;
  for (const selector of userFieldCandidates) {
    const candidate = page.locator(selector).first();
    if (await candidate.count()) {
      userField = candidate;
      break;
    }
  }
  if (!userField) {
    console.log('[crawler] Password field found but no username/email field detected — skipping auto-login.');
    return false;
  }

  await userField.fill(login);
  await passwordField.fill(password);

  const submitCandidates = [
    'button[type="submit"]:visible',
    'input[type="submit"]:visible',
    'button:has-text("Log in"):visible',
    'button:has-text("Login"):visible',
    'button:has-text("Sign in"):visible',
    'button:has-text("Sign In"):visible',
    'button:has-text("Continue"):visible',
    '[role="button"]:has-text("Log in"):visible',
    '[role="button"]:has-text("Sign in"):visible',
  ];
  let submitted = false;
  for (const selector of submitCandidates) {
    const candidate = page.locator(selector).first();
    if (await candidate.count()) {
      await Promise.all([
        page.waitForLoadState('networkidle').catch(() => {}),
        candidate.click(),
      ]);
      submitted = true;
      break;
    }
  }
  if (!submitted) {
    await passwordField.press('Enter');
    await page.waitForLoadState('networkidle').catch(() => {});
  }

  await page.waitForTimeout(1500); // let SPA redirects/post-login renders settle
  return true;
}

// ---------------------------------------------------------------------------
// Crawl scope helpers
// ---------------------------------------------------------------------------
function isCrawlable(href, pageUrl) {
  try {
    const resolved = new URL(href, pageUrl);
    if (!['http:', 'https:'].includes(resolved.protocol)) return null;
    if (resolved.origin !== new URL(pageUrl).origin) return null;
    const lowerHref = resolved.href.toLowerCase();
    if (SKIP_EXTENSIONS.some((ext) => resolved.pathname.toLowerCase().endsWith(ext))) return null;
    if (SKIP_LINK_KEYWORDS.some((keyword) => lowerHref.includes(keyword))) return null;
    resolved.hash = '';
    return resolved.toString();
  } catch {
    return null;
  }
}

function normalizeForDedupe(urlStr) {
  return urlStr.replace(/#.*$/, '').replace(/\/$/, '');
}

// ---------------------------------------------------------------------------
// Element extraction (runs in-browser)
// ---------------------------------------------------------------------------
async function extractElements(page) {
  return page.evaluate(() => {
    function accessibleName(el) {
      const ariaLabel = el.getAttribute('aria-label');
      if (ariaLabel) return ariaLabel.trim();

      const labelledBy = el.getAttribute('aria-labelledby');
      if (labelledBy) {
        const labelEl = document.getElementById(labelledBy);
        if (labelEl && labelEl.textContent.trim()) return labelEl.textContent.trim();
      }

      const title = el.getAttribute('title');
      const alt = el.getAttribute('alt');

      // Form controls: never fall back to textContent — for <select> that's every
      // <option> concatenated, which is not a real accessible name and never matches.
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) {
        if (el.labels && el.labels.length && el.labels[0].textContent.trim()) {
          return el.labels[0].textContent.trim();
        }
        if (el.placeholder) return el.placeholder.trim();
        if (title) return title.trim();
        if (alt) return alt.trim();
        return '';
      }

      if (title) return title.trim();
      if (alt) return alt.trim();

      const text = el.textContent && el.textContent.trim();
      if (text) return text.replace(/\s+/g, ' ').slice(0, 80);

      return '';
    }

    function implicitRole(el) {
      const explicit = el.getAttribute('role');
      if (explicit) return explicit;

      const tag = el.tagName.toLowerCase();
      if (tag === 'a' && el.hasAttribute('href')) return 'link';
      if (tag === 'button' || tag === 'summary') return 'button';
      if (tag === 'select') return 'combobox';
      if (tag === 'textarea') return 'textbox';
      if (tag === 'input') {
        const type = (el.getAttribute('type') || 'text').toLowerCase();
        if (['button', 'submit', 'reset'].includes(type)) return 'button';
        if (type === 'checkbox') return 'checkbox';
        if (type === 'radio') return 'radio';
        return 'textbox';
      }
      return null;
    }

    const SELECTOR = 'a[href], button, input, select, textarea, summary, [role], [onclick], [contenteditable="true"]';
    const nodes = Array.from(document.querySelectorAll(SELECTOR));
    const seen = new Set();
    const results = [];

    for (const el of nodes) {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || el.hasAttribute('disabled')) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;

      const tag = el.tagName.toLowerCase();
      const testId = el.getAttribute('data-testid') || el.getAttribute('data-test') || el.getAttribute('data-cy') || el.getAttribute('data-qa') || null;
      const role = implicitRole(el);
      const name = accessibleName(el);
      const id = el.id || null;
      const placeholder = el.getAttribute('placeholder') || null;
      const href = tag === 'a' ? el.getAttribute('href') : null;
      const inputName = el.getAttribute('name') || null;
      const type = el.getAttribute('type') || null;

      const dedupeKey = [tag, testId, role, name, id, href].join('|');
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      results.push({ tag, role, name, testId, id, placeholder, href, inputName, type });
    }

    return results;
  });
}

// ---------------------------------------------------------------------------
// Locator generation (mirrors the priority Playwright's own locator picker uses)
// ---------------------------------------------------------------------------
function escapeForCode(str) {
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function kindOf(desc) {
  if (desc.tag === 'a') return 'Links';
  if (desc.tag === 'select') return 'Selects';
  if (desc.type === 'checkbox' || desc.role === 'checkbox') return 'Checkboxes';
  if (desc.type === 'radio' || desc.role === 'radio') return 'Radios';
  if (desc.tag === 'button' || desc.role === 'button') return 'Buttons';
  if (desc.tag === 'textarea' || desc.tag === 'input') return 'Inputs';
  return 'Other Clickable';
}

async function buildLocatorRecord(page, desc) {
  let locator;
  let code;

  if (desc.testId) {
    locator = page.getByTestId(desc.testId);
    code = `page.getByTestId('${escapeForCode(desc.testId)}')`;
  } else if (desc.role && desc.name) {
    locator = page.getByRole(desc.role, { name: desc.name });
    code = `page.getByRole('${desc.role}', { name: '${escapeForCode(desc.name)}' })`;
  } else if (desc.placeholder) {
    locator = page.getByPlaceholder(desc.placeholder);
    code = `page.getByPlaceholder('${escapeForCode(desc.placeholder)}')`;
  } else if (desc.name) {
    locator = page.getByText(desc.name, { exact: true });
    code = `page.getByText('${escapeForCode(desc.name)}', { exact: true })`;
  } else if (desc.id) {
    locator = page.locator(`[id="${escapeForCode(desc.id)}"]`);
    code = `page.locator('[id="${escapeForCode(desc.id)}"]')`;
  } else if (desc.inputName) {
    locator = page.locator(`[name="${escapeForCode(desc.inputName)}"]`);
    code = `page.locator('[name="${escapeForCode(desc.inputName)}"]')`;
  } else {
    return null; // not enough stable information to build a locator worth keeping
  }

  let count;
  try {
    count = await locator.count();
  } catch {
    count = -1;
  }

  return { desc, code, count };
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------
function slugFor(urlStr) {
  const parsed = new URL(urlStr);
  let slug = parsed.pathname.replace(/^\/+|\/+$/g, '');
  if (!slug) slug = 'home';
  slug = slug.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
  return slug || 'page';
}

function writeLocatorFile(urlStr, records) {
  const fileName = `${slugFor(urlStr)}.txt`;
  const filePath = path.join(CONFIG.outDir, fileName);

  const groups = {};
  for (const record of records) {
    const kind = kindOf(record.desc);
    (groups[kind] ||= []).push(record);
  }

  const lines = [`# ${urlStr}`, `# Generated ${new Date().toISOString()}`, ''];
  for (const kind of Object.keys(groups).sort()) {
    lines.push(`## ${kind}`);
    for (const record of groups[kind]) {
      const label = (record.desc.name || record.desc.href || record.desc.placeholder || '').replace(/\s+/g, ' ').trim();
      let note = '';
      if (record.count === 0) note = '  [NO MATCH]';
      else if (record.count > 1) note = `  [MATCHES ${record.count} — add .first()/.nth()]`;
      lines.push(`${record.code}${note}  // "${label}"`);
    }
    lines.push('');
  }

  fs.writeFileSync(filePath, lines.join('\n'), 'utf8');
  return fileName;
}

function writeIndexFile(summary) {
  const lines = ['# Crawl summary', ''];
  for (const entry of summary) {
    if (entry.status === 'ok') {
      lines.push(`${entry.url}  ->  output/${entry.file}  (${entry.count} locators)`);
    } else {
      lines.push(`${entry.url}  ->  ERROR: ${entry.error}`);
    }
  }
  fs.writeFileSync(path.join(CONFIG.outDir, '_index.txt'), lines.join('\n'), 'utf8');
}

// ---------------------------------------------------------------------------
// Crawl driver
// ---------------------------------------------------------------------------
(async () => {
  fs.mkdirSync(CONFIG.outDir, { recursive: true });

  const browser = await chromium.launch({ headless: CONFIG.headless });
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log(`[crawler] Navigating to ${CONFIG.url}`);
  await page.goto(CONFIG.url, { waitUntil: 'networkidle' });

  const loggedIn = await attemptLogin(page, CONFIG.login, CONFIG.password);
  console.log(loggedIn ? '[crawler] Login form submitted.' : '[crawler] Proceeding without login.');

  if (CONFIG.pauseAfterLogin) {
    console.log('[crawler] CRAWLER_PAUSE=true — opening the Playwright Inspector. Use "Pick locator" to explore manually, then click Resume to continue the automated harvest.');
    await page.pause();
  }

  const visited = new Set();
  const queue = [{ url: page.url(), depth: 0 }];
  const summary = [];

  while (queue.length && visited.size < CONFIG.maxPages) {
    const { url, depth } = queue.shift();
    const key = normalizeForDedupe(url);
    if (visited.has(key)) continue;
    visited.add(key);

    try {
      if (normalizeForDedupe(page.url()) !== key) {
        await page.goto(url, { waitUntil: 'networkidle', timeout: 15000 });
      }
    } catch (err) {
      console.warn(`[crawler] Failed to load ${url}: ${err.message}`);
      summary.push({ url, status: 'error', error: err.message });
      continue;
    }

    console.log(`[crawler] (${visited.size}/${CONFIG.maxPages}) Harvesting ${page.url()}`);
    const elements = await extractElements(page);
    const records = [];
    for (const desc of elements) {
      const record = await buildLocatorRecord(page, desc);
      if (record) records.push(record);
    }
    const fileName = writeLocatorFile(page.url(), records);
    summary.push({ url: page.url(), status: 'ok', file: fileName, count: records.length });

    if (depth < CONFIG.maxDepth) {
      const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')));
      for (const href of hrefs) {
        if (!href) continue;
        const resolved = isCrawlable(href, page.url());
        if (!resolved) continue;
        if (!visited.has(normalizeForDedupe(resolved))) {
          queue.push({ url: resolved, depth: depth + 1 });
        }
      }
    }
  }

  writeIndexFile(summary);
  await browser.close();
  console.log(`[crawler] Done. ${summary.length} page(s) processed. See ${CONFIG.outDir}`);
})().catch((err) => {
  console.error(`[crawler] Fatal error: ${err.message}`);
  process.exit(1);
});
