# Known Issues — Praxis Connectors & Credentials Suites

Issues found while validating `connectors.spec.js` and `credentials.spec.js`
against the local docker stack that were **not** fixed because the root
cause needs a product/environment decision rather than a page-object fix.

## Credentials — Export CSV never fires a `download` event

**Test:** `credentials.spec.js` → `Credentials — Export CSV › Export CSV
triggers a file download with .csv extension`

Clicking the "Export CSV" button does not raise Playwright's `download`
event within 10s; the test times out on `page.waitForEvent('download')`.

Two plausible causes, not yet distinguished:
- The local environment has **zero credentials** (`No data` in the table).
  The export may legitimately no-op (or silently skip the network call) with
  an empty result set — in which case the test needs seed data
  (`PRAXIS_TEST_CREDENTIAL_TITLE` alone doesn't guarantee non-empty listing)
  or should skip when the table is empty, same as the other data-dependent
  tests in this suite.
- The export could be implemented as an async job / opens in a new tab /
  requires a longer timeout than 10s, rather than a direct browser download.

**Action needed:** confirm expected behavior with an empty credentials list
against a real backend, then either (a) add a `test.skip` guard for empty
tables, or (b) fix the underlying trigger/timeout once the real mechanism
is known. Left as-is for now rather than guessing.
