# API Gateway (Credentials) — Newman suite

Postman collection: `api-gateway-redentials.postman_collection.json`.
Covers the Aurora Core API Gateway `authentication` and `credentials` endpoints.

## Auth flow

`authentication` requests run in this order and chain state through **collection
variables** (not environment variables, so the flow works identically whether or
not a Postman environment is attached):

1. **Login with ACME** — `POST /users/login`, stores `access_token` and `two_factor_code`.
2. **Verify a user's multi-factor authentication code** — `POST /users/verify-mfa`, uses
   the `access_token`/`two_factor_code` from step 1, stores the final `access_token`,
   `refresh_token` and `bearer_token`.
3. **Login with Admin** — `POST /users/login` (separate account), stores `bearer_token`
   directly (this account is not MFA-verified through step 2).
4. **Refresh Token** — re-authenticates the admin account, refreshes `bearer_token`.

Requests under `credentials/**` authenticate with `{{access_token}}` (the ACME/MFA
session) or `{{bearer_token}}` (the admin session), depending on the scenario.

No credentials are hardcoded in the collection. Supply them as variables:

| Variable | Purpose |
|---|---|
| `baseUrl` | API Gateway base URL |
| `acme_email` / `acme_password` | Primary (MFA-enabled) test account |
| `admin_email` / `admin_password` | Admin/no-MFA test account |
| `credential_id`, `credential_id_validate`, `credential_id_other`, `credential_id_invalid`, `credential_id_wef` | Fixture credential IDs that must already exist in the target tenant's DB — these are **not** created by the collection |
| `credential_id_wef_other_account` | A WEF credential ID belonging to a *different* partner account than `bearer_token`'s (default `4`, placeholder). Used by `Another account cred` — must be distinct from `credential_id_wef`, or that test and `Download credential` become byte-for-byte identical requests expecting different outcomes |
| `credential_id_not_exist` | A credential ID guaranteed not to exist (default `10000`), used by the PATCH/DELETE "not exist" error-scenario tests. Do **not** point this at a real fixture ID — every run against a real environment corrupts whatever record it targets (see `reports/KNOWN_ISSUES.md`) |
| `office365_test_organization_id` / `office365_test_client_id` / `office365_test_client_secret`, `okta_test_subdomain` / `okta_test_client_secret`, `mimecast_test_client_id` / `mimecast_test_client_secret` | Real vendor app credentials for the vendor-specific requests under `credentials > Create credentials`. Blank by default — those requests fail validation against the real API Gateway until filled in |

## Running against the real API Gateway

`npm run test:api-newman` runs `api-newman/run-collection.js`, which loads the
repo-root `.env` (via `dotenv`) and maps these variables onto the collection's
variables — fill them in in `.env` (see `.env.dist` for the full list):

| `.env` variable | Collection variable |
|---|---|
| `API_GATEWAY_BASE_URL` | `baseUrl` |
| `API_GATEWAY_ACME_EMAIL` / `API_GATEWAY_ACME_PASSWORD` | `acme_email` / `acme_password` |
| `API_GATEWAY_ADMIN_EMAIL` / `API_GATEWAY_ADMIN_PASSWORD` | `admin_email` / `admin_password` |
| `API_GATEWAY_CREDENTIAL_ID*` (optional) | `credential_id*` fixture IDs |
| `API_GATEWAY_OFFICE365_*` / `API_GATEWAY_OKTA_*` / `API_GATEWAY_MIMECAST_*` (optional) | vendor test secrets for `Create credentials` |

`API_GATEWAY_BASE_URL`/`_ACME_*`/`_ADMIN_*` are required — the run fails fast with a
clear error if any are missing. Once `.env` is filled in:

```bash
npm run test:api-newman
```

In CI, the same variable names are read from the environment directly (no `.env`
file) — see `bitbucket-pipelines.yml`, which expects them as Bitbucket repository
variables.

Reports are written to `api-newman/reports/` (`report.html`, `report.json`) — this
directory is gitignored, treat it as a run artifact.

## Running against the local mock (no network required)

`mock-server/server.js` is a dependency-free Node mock of the login/verify-mfa/
refresh-token/credentials endpoints. Unlike a generic stub, its responses are
shaped directly off devmsp-backend source — the two real response envelopes
(`ApiResponser`'s `{status,message,data}` vs the Create/Edit presenters'
`{status:{code,message},data,meta}`), `CredentialFormatter`'s field shapes, and
`CredentialsController`'s actual Laravel validation rules for `POST /credentials`.
It does **not** simulate real vendor validation (okta/mimecast/office365/etc. call
out to the real vendor API in devmsp-backend) — those responses are pinned to
literal values the collection's own assertions expect. See `reports/KNOWN_ISSUES.md`
for exactly what's derived from source vs. hardcoded, and which one request is
intentionally excluded from the pass/fail gate (real, ticketed bug evidence).

```bash
npm run test:api-newman:mock
```

This boots the mock on `localhost:4010`, runs the full collection against it, and
exits non-zero on any *unexpected* assertion failure.

This is what `bitbucket-pipelines.yml` runs on every push to `master`/`main` — no
VPN or repository secrets required, so it's safe to run on every merge. `develop`
still runs against the real API Gateway (`npm run test:api-newman`), which does
need those secrets and does touch real fixture data.

---

# Other endpoints (Integrators / Tickets / Companies / Assets / Connectors)

Nine more self-contained collections, one per `Route::group` in devmsp-backend's
`routes/web.php` and `routes/integrators.php` (not yet wired into
`bitbucket-pipelines.yml` — ready to, on request):

| Collection file | devmsp-backend route group |
|---|---|
| `api-gateway-integrators-settings.postman_collection.json` | `api/v1/integrators/settings` (`IntegratorSettingsController`) |
| `api-gateway-integrators-halo.postman_collection.json` | `api/v1/integrators/halo` |
| `api-gateway-integrators-freshservice.postman_collection.json` | `api/v1/integrators/freshservice` |
| `api-gateway-integrators-autotask.postman_collection.json` | `api/v1/integrators/autotask` |
| `api-gateway-integrators-revamp.postman_collection.json` | `api/v1/revamp` (internal, `basicAuth` only — see below) |
| `api-gateway-tickets.postman_collection.json` | `api/v1/tickets` (`TicketController` + `TicketNoteController` + `ContainmentController` + `AttachmentController` + `DetectionController`) |
| `api-gateway-companies.postman_collection.json` | `api/v1/companies` (`CompanyController` + `CommunicationPlanController` + `PolicyController`) |
| `api-gateway-assets.postman_collection.json` | `api/v1/assets` (`AssetController`) |
| `api-gateway-connectors.postman_collection.json` | `api/v1/vijilan/connectors` (`ConnectorController`) |

Each one is **self-contained** — it has its own `Authentication` folder (Login →
Verify MFA → Refresh Token → Logout) and its own collection variables, so any one
of them can be opened in Postman and run on its own, against either the mock or a
real environment. The one exception is **Revamp**: that route group's middleware is
`basicAuth` only (env vars `BASIC_AUTH_USERNAME`/`BASIC_AUTH_PASSWORD`, checked with
a loose `!=` and falling back to literal defaults if unset — a real fail-open risk),
not JWT, so that collection has no Authentication folder and just sets HTTP Basic
Auth directly on every request.

## Grounded in source, not guessed — including real bugs

Every request's expected shape and status code was read directly from the
controller (and its Request/UseCase/Presenter/Resource classes where relevant), the
same way the Credentials collection was built. Where devmsp-backend has an actual
bug, the collection asserts the **real** (buggy) behavior deliberately, with an
explanation in the test name/collection description — these are regression
checks, not smoothed-over mock convenience. The big ones:

- **Tickets double-nesting bug**: most `TicketController`/`ContainmentController`
  action endpoints pass a plain array (not a `ResponseInterface`) into
  `successResponse()`/`errorResponse()`, so success bodies are double-nested
  (`{status:'Success',data:{status:{code,message},data,meta}}`) and error bodies
  collapse the *entire* nested array into `message` while forcing HTTP 500
  regardless of the real inner code. Several intended 404/403/400 branches are
  also just uncaught PHP exceptions that Laravel renders as a raw 500 with no
  envelope at all. `updateResolutionClassification` is the one action endpoint
  that's coded correctly.
- **`PolicyController` is currently entirely broken** — all 5 routes call methods
  that don't exist on `PolicyService` (a regression from commit `c83cd599`), so
  every one 500s raw. The collection asserts exactly that; see
  `reports/KNOWN_ISSUES_OTHER_ENDPOINTS.md` for the pre-regression contract in
  case it's restored.
- **`CompanyController::updateTerm`** contains a live `dd($partner)` — the request
  never returns JSON, just a halted `var_dump`. Asserted as such, not modeled as
  working.
- **`AssetController::getFieldsByType`** returns a raw array with no
  `{status,message,data}` envelope at all, and 500s with no `default` arm for an
  unmatched type.
- **`ConnectorController::createConnector`**'s response `data.uuid` is actually the
  integer row id, not a UUID string (real field-naming bug, not a mock mistake).

Vendor/external-service calls (Halo/Freshservice/Autotask PSA APIs, MS Graph via
O365Adapter, Aurora, Humio/LogScale) aren't reproducible from this repo — those
responses are hardcoded to plausible values the collection's own assertions
already expect, same caveat as the Credentials collection's vendor `validate`
responses.

## Running against the mock

```bash
npm run test:api-newman:other:mock
```

Boots `mock-server/other-endpoints-server.js` (one mock server, all nine
collections — it implements the shared auth routes plus every domain above) and
runs each collection against it in sequence via `mock-server/run-other-against-mock.js`,
printing a pass/fail summary. Exits non-zero if any collection has an unexpected
failure. To poke at it manually in Postman instead:

```bash
npm run mock:other-endpoints
```

then point any of the nine collections' `baseUrl` at `http://localhost:4011`.
