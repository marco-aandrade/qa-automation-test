# Generic Portal Crawler

Logs into any portal (by URL + login + password) and harvests ready-to-use Playwright
locators from that page and every same-origin page it links to. Useful for quickly
scaffolding Page Object locators on a portal that doesn't have automated tests yet.

This is a convenience tool, not a replacement for review — always read the generated
`.txt` files and confirm the locators make sense before using them in a test.

---

## 1. Configure `.env`

Add these to your `.env` (see `.env.dist` for the placeholders):

```
CRAWLER_URL=https://example-portal.com/login
CRAWLER_LOGIN=someone@example.com
CRAWLER_PASSWORD=your-password
```

Optional, all have defaults:

```
CRAWLER_MAX_PAGES=25      # stop after visiting this many pages
CRAWLER_MAX_DEPTH=3       # stop following links this many hops from the start page
CRAWLER_HEADLESS=true     # set to false to watch the browser drive itself
CRAWLER_PAUSE=false       # set to true to open the Inspector right after login
```

## 2. Run it

```
npm run crawl
```

The script:
1. Opens `CRAWLER_URL` and tries to log in (see "How login detection works" below).
2. Crawls same-origin pages reachable via `<a href>` links, breadth-first, up to
   `CRAWLER_MAX_PAGES` / `CRAWLER_MAX_DEPTH`.
3. On every page, finds all interactive elements (links, buttons, inputs, selects,
   checkboxes, radios, anything with a `role` or `onclick`) and writes a locator for
   each to `playwright/crawler/output/<page-slug>.txt`.
4. Writes `playwright/crawler/output/_index.txt` summarizing every page it visited.

`output/` is gitignored — it's regenerated per target portal, not versioned.

## 3. Read the output

Each page gets one file, grouped by element kind:

```
# https://example-portal.com/tickets
# Generated 2026-07-23T21:01:04.328Z

## Buttons
page.getByTestId('create-ticket')  // "Create Ticket"

## Inputs
page.getByRole('textbox', { name: 'Search tickets' })  // "Search tickets"

## Links
page.getByRole('link', { name: 'Settings' })  // "Settings"
page.getByRole('link', { name: 'Logout' })  // "Logout"

## Selects
page.locator('[name="status"]')  // ""
```

Each line is a locator you can paste straight into a Page Object. The comment after
`//` is the visible text/label the crawler found, to help you tell elements apart.

Every locator is verified against the live page before being written:
- No suffix → resolves to exactly one element.
- `[NO MATCH]` → the computed locator didn't resolve to anything (rare — usually means
  the element's accessible name is dynamic or JS-generated after harvest). Drop it or
  rebuild the selector by hand.
- `[MATCHES N — add .first()/.nth()]` → several elements share this same locator
  (e.g. a repeated row action button). Disambiguate with `.first()`, `.nth(i)`, or by
  scoping it under a more specific parent locator.

## How login detection works

There's no universal login form, so the crawler uses generic heuristics:
- Finds the first visible `input[type="password"]`. If there isn't one, it assumes no
  login is needed and moves on.
- Finds a username/email field by trying, in order: `input[type="email"]`,
  `input[autocomplete="username"]`, `name`/`id` containing "email" or "user", then
  falls back to the first visible `input[type="text"]`.
- Finds a submit control by trying `button[type="submit"]`, `input[type="submit"]`,
  then buttons/`[role="button"]` elements with text like "Log in", "Sign in", or
  "Continue". If none match, it presses Enter in the password field.

If a portal's login form doesn't fit this shape (e.g. a multi-step login, CAPTCHA, or
SSO redirect), the crawler will log `Proceeding without login.` and crawl whatever is
publicly reachable. In that case, log in manually and use `CRAWLER_PAUSE=true` (below)
to get past the login step before the automated harvest takes over.

## Manually assisted mode (`CRAWLER_PAUSE=true`)

Set `CRAWLER_PAUSE=true` to have the script call `page.pause()` right after the login
attempt, which opens the Playwright Inspector. From there you can:
- Manually complete a login the heuristics couldn't handle (MFA, SSO, CAPTCHA, etc.).
- Use the Inspector's **"Pick locator"** tool to hover/click any element and see the
  exact locator Playwright would generate for it — the same tool `npx playwright
  codegen` uses internally.
- Click **Resume** in the Inspector toolbar once you're on the page you want the
  automated crawl to start from. The crawler then continues on its own.

This is the same tool the CLI's `npx playwright codegen <url>` uses, just invoked
mid-script instead of standalone — handy when you want the automated crawl for
everything else, but need to eyeball or hand-pick one specific element first.

## Notes / limitations

- Only same-origin pages are crawled; external links are ignored.
- Links to file downloads (`.pdf`, `.zip`, images, etc.) and anything containing
  "logout"/"signout" are skipped when deciding what to crawl next (so the crawl won't
  end its own session) — but such elements are still harvested if they appear on a
  page you do visit.
- This only follows `<a href>` links. Client-side routing triggered purely by
  JavaScript (no real `href`) on buttons/divs won't be discovered automatically —
  visit those pages by adding their URL manually, or navigate there under
  `CRAWLER_PAUSE=true` before resuming.
- Re-running against the same portal overwrites files for any page slug it revisits;
  it doesn't append.
