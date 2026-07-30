# devmsp-backend

## 1. What It Is

The **Laravel-based backend for the Vijilan DevMSP platform** ("Revamp" / "the Vijilan Portal"), internally called **"Core"**. It's the **system of record** for tickets, assets, credentials, users, companies/tenants, contracts, billing, detections, and MSP integrations.

Key architectural fact (from `AGENTS.md`): Vijilan Core and **Praxis** (`ai-soc-platform`) are treated as **two separate systems/companies** joined only by an HTTP API contract. Praxis never touches this backend's database directly — every Vijilan-side read/write from Praxis goes through a dedicated `/api/v1/praxis/*` endpoint here.

It also acts as an integration hub for MSP/PSA tools (Autotask, Halo PSA, ConnectWise, Freshservice, Zendesk), security vendor APIs (Office365, Okta, CrowdStrike, SentinelOne, Cisco Duo/Umbrella, Mimecast, Proofpoint, etc.), Cribl pipeline management, QuickBooks billing, and HubSpot.

## 2. Tech Stack

- **Language/Framework:** PHP ^8.4, Laravel 12
- **Auth:** JWT via `tymon/jwt-auth`, plus Keycloak OIDC integration
- **Authorization:** `spatie/laravel-permission` (role/permission based)
- **Multi-tenancy:** `stancl/tenancy` (legacy Portal tenancy layer, `PortalTenant`/`InitializePortalTenancy`)
- **Databases:** MySQL (primary, legacy Drupal DB `partner_portal_local`), PostgreSQL/Aurora (secondary relational), MongoDB/DocumentDB (`mongodb/laravel-mongodb`, unstructured/log data), Redis (cache/session)
- **Queues:** AWS SQS (FIFO) — cross-service jobs, e.g. Halo PSA sync consumed by `vijilan-jobs`
- **Storage:** AWS S3 (`league/flysystem-aws-s3-v3`)
- **Observability:** OpenTelemetry, custom `OpenTelemetryMiddleware`/`OpenTelemetryHelper`, exported to LogScale/Jaeger via an OTEL Collector
- **API Docs:** Swagger/OpenAPI via `zircote/swagger-php` + `darkaonline/l5-swagger` (spec at root `swager.yaml`)
- **Notable integration libs:** `google/apiclient`, `google/cloud-logging`, `duosecurity/duo_api_php`, `hubspot/api-client`, `quickbooks/v3-php-sdk`, `akamai-open/edgegrid-client`, `aws/aws-sdk-php`, `maatwebsite/excel`, `mpdf/mpdf`, `league/csv`, `pusher/pusher-php-server`, `torann/geoip`, `phpseclib/phpseclib`
- **Dev tooling:** Laravel Pint (PSR-12, `laravel` preset), PHPUnit 11, Laravel Sail, `fakerphp/faker`, `mockery`, `laravel/boost`
- **JS side:** Node.js only used for Newman/Postman contract tests (`api-newman/`) — not a JS backend
- **ORM/Migrations:** Eloquent; migrations under `database/migrations/` (45 files) plus `database/migrations-portal/` and `database/migrations-backup/`

## 3. Directory Structure

```
app/
  Http/Controllers/      v1/ (versioned API), v1/Praxis/ (Praxis bridge), v1/Integrators/, v1/Siem/, v1/LogScale/, v1/Bitbucket/, Auth/, Revamp/
  Http/Middleware/       JwtMiddleware, TwoFactor, KeycloakAuthMiddleware, EnsureServiceAccount, BasicAuthMiddleware, InitializePortalTenancy, AuroraReportTokenMiddleware, OpenTelemetryMiddleware, CorsMiddleware
  Models/, Services/, Repositories/, Jobs/, Listeners/, Events/, Observers/, Notifications/, Mail/, Exports/, Rules/, Traits/, Contracts/, Enums/, Helpers/, Factories/, Adapters/, Providers/, Console/, Config/
core/                   Saas\Project\ namespace — custom domain layer
  Modules/               Assets, Tickets, Companies, Connectors, Credentials, CommunicationPlans, Cribl (+ CriblUpdate/PreProdToProd/WorkerStatus/DataCollectionHealth), Detections, Discovery, Onboarding, Policies, PriceCalculator, Products, Psas (Autotask), Rules, TodoLists, User, Humios, Exceptions, Generics
  Packages/              Apis/ (Akamai, AwsCloudTrail, AzureAuditLogs, CarbonBlack, CiscoDuo, CiscoUmbrella, CortexXdr, CrowdStrike, GoogleAuditLog, GoogleWorkspace, Mimecast, NetDocuments, Office365, Okta, Proofpoint, SentinelOne, Sharefile, SophosEdr), Aurora, Cribl, Email
  Dependencies/          Shared infra (adapters/interfaces)
routes/
  api.php, web.php, console.php, tenant.php, integrators.php, logscale.php, siem.php
  api/v1/                auth, users, companies, tickets, assets, connectors, admin, billing, quickbooks, quotes, todolists, reports, report_builder, onboarding, monitoring, misc, siem, praxis
database/               migrations, migrations-portal, migrations-backup, seeders, factories
docs/                   HALO_INTEGRATOR.md, legacy-parity.md (feature-parity tracker vs. legacy Drupal partner-portal)
tests/                  unit/ (per-module: Assets, Companies, Connectors, Integrators, User, CommunicationPlan, ReportBuilder, TodoList, Generics, Infra), postman/, fixtures/
api-newman/              Postman/Newman API contract test suite + mock servers (Node.js)
api-http/               HTTP request files (manual/REST-client testing)
```

Namespacing: `App\` → `app/`, `Saas\Project\` → `core/`, `Database\Factories\`/`Database\Seeders\` → `database/`.

## 4. Running It Locally

**Option A — Dev Container (recommended):** VS Code → "Reopen in Container" (`.devcontainer/`), which brings up PHP 8.4, PostgreSQL 16, MySQL 8, Redis automatically.
```bash
cp .env.devcontainer .env   # auto-run by postCreateCommand
php artisan key:generate
php artisan migrate
php artisan serve            # http://localhost:8000
```

**Option B — docker-compose (root):**
```bash
docker-compose build
docker-compose up
make php                # enter PHP container
composer install
php artisan migrate:fresh
php artisan db:seed
php artisan permission:create-role vijilan_admin
php artisan permission:create-role enterprise_admin
```
Root services: `msp-cloud-app` (PHP), `msp-cloud-nginx` (8000→80), `msp-mysql` (3306), `msp-redis` (6379), plus an OTel collector + Jaeger (16686). Root `.env.dist` is the template; production/staging pulls secrets from AWS SSM Parameter Store via `install_dependencies.sh`.

**Useful commands:**
```bash
php artisan route:list --path=api
php artisan migrate:status
./vendor/bin/pint          # PSR-12 style fix
```

**Env vars (names only):**
- **App/core:** `APP_NAME`, `APP_ENV`, `APP_KEY`, `APP_DEBUG`, `APP_URL`, `LOG_CHANNEL`, `LOG_LEVEL`, `LOG_DEPRECATIONS_CHANNEL`, `CACHE_DRIVER`, `SESSION_DRIVER`, `SESSION_LIFETIME`, `QUEUE_CONNECTION`, `BROADCAST_DRIVER`, `FILESYSTEM_DRIVER`, `FILESYSTEM_CLOUD`
- **Databases:** `DB_CONNECTION`/`DB_HOST`/`DB_PORT`/`DB_DATABASE`/`DB_USERNAME`/`DB_PASSWORD`; Aurora: `DB_AURORA_*`, `AURORA_URL`, `AURORA_USER`, `AURORA_PASS`; DocumentDB/Mongo: `DOCUMENTDB_*`; Redis: `REDIS_HOST`/`PORT`/`PASSWORD`/`DATABASE`
- **Auth/Identity:** `JWT_SECRET`, `SALT`, `SALT_SIEM`, `KEYCLOAK_ADMIN`, `KEYCLOAK_ADMIN_PASSWORD`, `KEYCLOAK_BASE_URL`, `KEYCLOAK_INTERNAL_URL`, `KEYCLOAK_PUBLIC_URL`, `KEYCLOAK_CLIENT_ID`, `KEYCLOAK_CLIENT_SECRET`, `KEYCLOAK_REALM`, `KEYCLOAK_DRUPAL_WEBHOOK_URL`, `WEBHOOK_SECRET`, `BASIC_AUTH_USERNAME`, `BASIC_AUTH_PASSWORD`
- **AWS/S3:** `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `AWS_BUCKET`, `AWS_USE_PATH_STYLE_ENDPOINT`, `AWS_SNS_ORIGINATION_NUMBER`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_BUCKET`, `S3_BUCKET_LIBRARY`, `S3_BUCKET_REPORT`, `S3_HUMIO_BUCKET`, `S3_WEF_CERTIFICATES_BUCKET`, `S3_NEWMAN_ENV_BUCKET`, `S3_NEWMAN_ENV_KEY`, `SQS_PREFIX`
- **Integrations:** `AUTOTASK_INTEGRATION_CODE`, `AUTOTASK_WEBHOOK_*`, `CONNECTWISE_CLIENT_ID`, `HALO_WEBHOOK_SECRET`, `HALO_WEBHOOK_URL`, `HUBSPOT_ACCESS_TOKEN`, `QUICKBOOKS_*`, `SHAREFILE_ID`, `SHAREFILE_SECRET`, `SHAREFILE_REDIRECT`, `BITBUCKET_EMAIL`, `BITBUCKET_TOKEN`, `PP_LEGACY_*_SALT`, `PP_URL`, `BASE_FRONT_API`
- **Cribl:** `CRIBL_BASE_URL`, `CRIBL_LOGIN_URL`, `CRIBL_CLIENT_ID`, `CRIBL_CLIENT_SECRET`, `CRIBL_CLIENT_ID_DEV`, `CRIBL_CLIENT_SECRET_DEV`
- **LogScale/OTel:** `LOGSCALE_URL`, `LOGSCALE_TOKEN`, `LOGSCALE_INGEST_TOKEN`, `LOGSCALE_OTLP_ENDPOINT`, `OTEL_*`
- **Mail:** `MAIL_MAILER`, `MAIL_DRIVER`, `MAIL_PORT`, `MAIL_ENCRYPTION`, `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME`, `MAIL_ONBOARDING`, `MAIL_ONBOARDING_ALTERNATIVE`, `SES_KEY`, `SES_KEY_SECRET`
- **Pusher:** `PUSHER_APP_ID`, `PUSHER_APP_KEY`, `PUSHER_APP_SECRET`, `PUSHER_APP_CLUSTER`, `MIX_PUSHER_APP_KEY`, `MIX_PUSHER_APP_CLUSTER`
- **Misc:** `SWAGGER_VERSION`, `THREAT_SENSOR_URL_DOWNLOAD`, `API_GATEWAY_*` (test/Newman fixtures)

## 5. Testing Setup

- PHPUnit 11 (`phpunit.xml`) plus **Newman/Postman** contract tests in `api-newman/` (Node-based).
- Test suites: default "Application Test Suite" (excludes `Infra`), plus named suites `CommunicationPlan`, `Generics`, `Integrators`, `Companies`, `Connectors`, `Assets`, `User`, `Infra` (needs AWS creds for SSM), `ReportBuilder`, `TodoList`.
- Run:
  ```bash
  ./vendor/bin/phpunit
  ./vendor/bin/phpunit --testsuite=Assets
  ./vendor/bin/phpunit --filter=SomeTestName
  ./vendor/bin/phpunit --coverage-html coverage/
  SSM_ENV_PATH=/REVAMP/DEV-BACKEND/ ./vendor/bin/phpunit --testsuite=Infra
  ```
- **API contract tests** (`api-newman/`): Postman collections per resource (Credentials, Integrators [Halo/Autotask/Freshservice/Revamp/Settings], Connectors, Tickets, Companies, Assets) run via Newman against a local mock server or the real API Gateway (secrets from S3). Scripts: `npm run test:api-newman`, `test:api-newman:mock`, `test:api-newman:all:mock`, `test:api-newman:real`.
- CI runs unit tests + Newman contract tests on every branch/PR.

## 6. Coding Conventions / Guidelines

- **`CLAUDE.md`** (root) — tech stack summary, dev container/Laradock setup, common commands, test running, notes on `.ai/skills/` (`laravel-specialist`, `php-pro`) and `laravel/boost` (config `config/boost.php`, disable via `BOOST_ENABLED=false`).
- **`AGENTS.md`** (root) — authoritative doc on the **Praxis ↔ Core relationship** (see §10); explicitly must stay in sync with `ai-soc-platform/AGENTS.md`.
- **`.junie/guidelines.md`** — JetBrains Junie guidelines, largely mirroring `CLAUDE.md` (build/config, module architecture, DB architecture, security/middleware, testing conventions).
- **`.styleci.yml`** — `laravel` preset, `unused_use` rule disabled; JS/CSS linting enabled.
- **`.editorconfig`** — UTF-8, LF, 4-space indent (2 for YAML), trim trailing whitespace.
- Laravel Pint (`./vendor/bin/pint`) for PSR-12 (default preset, no custom `pint.json`).
- No ESLint/Prettier config (not a JS frontend project).
- No PHPStan config found despite `CLAUDE.md`/`.junie` referencing `./vendor/bin/phpstan analyse` — may not be currently wired up.
- **`docs/legacy-parity.md`** — Portuguese-language, feature-by-feature parity tracker: legacy Drupal 7 `partner-portal` vs. Laravel + Next.js stack.
- **`docs/HALO_INTEGRATOR.md`** — architecture doc (with Mermaid diagram) for the Halo PSA ↔ Revamp ↔ `vijilan-jobs` integration pipeline (SQS FIFO + Basic Auth HTTP).
- `.claude/skills/jira-task/` — project-level Claude Code skill for Jira task workflows.

## 7. API Endpoints / Major Modules

Routes are versioned under `routes/api/v1/*.php`, matching `core/Modules/*`:

| Route file | Resource / feature area |
|---|---|
| `auth.php` | Login, refresh token, email verification, password save/reset, MFA verify/resend |
| `users.php` | User CRUD, roles, filters, create/disable, reset-email |
| `companies.php` | Companies (CRUD, filters, export, billing, partners, products, contract terms), Products, Communication Plans |
| `tickets.php` | Ticket lifecycle: list/filter/export, create, assign, convert-to-incident, investigation, notes (single + bulk), resync, reopen, bookmark, containment (block/unblock user, revoke session) |
| `assets.php` | Assets (list/detail/edit/remove/filters), SKUs, Library, Locations |
| `connectors.php` | Integration connectors (list/filters/enable/disable/CRUD) |
| `admin.php` | Admin user management, impersonation |
| `billing.php` | Price calculator |
| `quickbooks.php` | QuickBooks OAuth callback/integration |
| `quotes.php` | Quotes CRUD, send, convert, PDF export |
| `todolists.php` | To-do lists CRUD, done/reopen, notes |
| `reports.php` | Report definitions/results, run-now/run-again |
| `report_builder.php` | Aurora Report Builder callback API — gated by `auroraReportToken` middleware |
| `onboarding.php` | Company/service onboarding: create, upgrade, terms, add-product |
| `monitoring.php` | Dashboard templates, log parser sync |
| `misc.php` | Templates list/render |
| `siem.php` | SIEM resource CRUD |
| `praxis.php` | The Praxis bridge — 21 controllers (see §10) |
| `routes/integrators.php` | PSA/vendor integrator webhooks (Halo, Autotask, etc.) |
| `routes/logscale.php` | LogScale integration endpoints |
| `routes/tenant.php` | `stancl/tenancy`-driven Portal tenant routes |

Swagger/OpenAPI spec at root `swager.yaml`, served via `darkaonline/l5-swagger`.

## 8. Authentication / Authorization

- **Primary auth:** JWT (`tymon/jwt-auth`) issued by this backend ("devmsp JWT"), enforced via `JwtMiddleware` + `auth:api` guard; `verified` + `twofactor` middleware gate MFA-required flows.
- **MFA/TFA:** `TwoFactorController` (`verify-mfa`, `verify-mfa/resend`, `mfa-enabled`, `mfa-disabled`) + `TwoFactor` middleware.
- **Password auth:** `AuthController::login`, `RequestPasswordController`.
- **Keycloak SSO** (shared with partner-portal, realm `myapp`): `KeycloakController` + `KeycloakService` + `KeycloakAuthMiddleware` (`config/keycloak.php`). Three converging auth paths, all resolving to the same canonical `users` row (`uid`, `email`, `partner_id`, `customer_id`, `keycloak_id`) + Spatie roles:
  1. **Hybrid password login** — `POST /api/v1/auth/keycloak/login-direct`: validates legacy Drupal `$S$` hash with bcrypt fallback, syncs Keycloak, returns devmsp JWT + MFA status.
  2. **Keycloak SSO exchange** — `POST /api/v1/auth/keycloak/exchange`: Praxis completes OIDC code flow against Keycloak directly, hands the Keycloak access token to Core; Core validates via JWKS, calls `findOrCreateUser()` (email match only — **does not auto-create users**, requires existing `users` row with `status=1`), mints a devmsp JWT. Lets a partner-portal-authenticated user open Praxis pre-authenticated.
  3. **Service-account token** — `POST /v1/praxis/auth/token`: exchanges `client_id`/`client_secret` (validated against `ServiceAccountCredential`) for a 15-minute JWT with `is_service_account=true`, role `vijilan_master`. Used exclusively by the Praxis backend for cross-tenant calls, always scoped to an acting user.
  - **Identity forwarding:** Praxis sends both the user's cached devmsp JWT and an `X-Praxis-Acting-Vijilan-User-Id` header. `app/Traits/ResolvesPraxisScope.php` resolves this into `{is_admin, partner_id, customer_id, user}` — **only honors the header when the caller is the service account**; a normal user token cannot impersonate via this header. Fails closed: no acting user ⇒ `is_admin=false, partner_id=null` ⇒ scoped queries return nothing.
  - Security note from `AGENTS.md`: `KEYCLOAK_VERIFY_TOKEN_SIGNATURE` must remain `true` on the exchange endpoint, since the token is the credential — a forged JWT in the request body would otherwise be trusted.
- **Authorization/RBAC:** `spatie/laravel-permission`. Role prefix → tier mapping:

  | Role prefix | Tier | Scope |
  |---|---|---|
  | `vijilan_*`, `msp_*`, `admin` | Vijilan admin | cross-tenant, sees everything |
  | `partner_*`, `organization_*` | Partner | `WHERE partner_id = actor.partner_id` |
  | `customer_*`, `subscriber_*` | Customer | partner filter + `company_id = actor.customer_id` |
  | anything else | none | denied (`WHERE 1=0`) |

- **Basic Auth:** `BasicAuthMiddleware` for some webhook/integrator endpoints (e.g., Halo's `IntegratorResolveController`).
- **Legacy multi-tenancy:** `stancl/tenancy` + `InitializePortalTenancy` middleware + `PortalTenant` model for the older Portal-tenant subsystem — per `AGENTS.md`, must be preserved alongside the newer partner/customer scoping model, not removed while wiring Praxis.
- **Email verification:** `EnsureEmailIsVerified` middleware.

## 9. CI/CD

- **Bitbucket Pipelines** (`bitbucket-pipelines.yml`):
  - `unit-tests` step: PHP 8.4-cli, `composer install`, in-memory SQLite `.env`, `php artisan test:run --report`, JUnit report.
  - Three Newman/API-contract steps (Node 18): all-mock (every collection, no secrets, runs on every branch/PR), other-mock (develop only), real-API-gateway Credentials tests (develop only, needs `S3_NEWMAN_ENV_BUCKET`/`S3_NEWMAN_ENV_KEY` + AWS creds).
  - Pipelines for `master`, `develop`, `homolog` and PRs targeting `master` — unit + mock Newman run in parallel on all; `develop` additionally runs the real-gateway Credentials suite.
- **AWS CodeBuild** (`buildspec.yml`): PHP 8.4 + Composer, `composer install`, `.env.example` copy, `php artisan tests:run`, then a `--no-dev` artifact build for CodeDeploy (excludes `.git`, `node_modules`, `tests/`, markdown). Secrets injected from SSM Parameter Store at build time.
- **`appspec.yml`** — implies AWS CodeDeploy is the deployment target.
- **Dockerfile:** `php:8.4-cli-bookworm`, system libs + PECL extensions (`ssh2`, `opentelemetry`, `mongodb`) via `mlocati/docker-php-extension-installer`, Node 22, Composer copy-in, non-root user.
- **docker-compose.yml** (root): `msp-cloud-app`, `msp-cloud-nginx` (8000→80), `msp-mysql` (3306), `msp-redis` (6379), OTel Collector (4317/4318) + Jaeger (16686).
- **`.devcontainer/`**: PHP 8.4 + Postgres 16 + MySQL 8 + Redis, ports 8000/5432/3306/6379, auto-runs `composer install` + `.env` copy + `key:generate`.

## 10. Integration with Other Vijilan Projects

This backend is the **hub** other Vijilan repos integrate against:

- **Praxis (`ai-soc-platform`)** — most tightly coupled, fully documented in root `AGENTS.md`:
  - Praxis is a separate system; reaches Core **only via HTTP**, never direct DB access.
  - 21 dedicated bridge controllers under `app/Http/Controllers/v1/Praxis/`: Assets, AssetItems, Devices, TicketNotes, ApiSettings, SocTemplates, Detections, CatalogDetections, Connectors, Auth, Cribl, TodoLists, DetectionUseCases, Companies, Credentials, Integrators, Billing, Tickets, Attachments, Reports, Exceptions, CommunicationPlans — all under `routes/api/v1/praxis.php`.
  - Auth bridge: shared Keycloak SSO (`exchange` endpoint) + service-account token flow (`/v1/praxis/auth/token`) + identity-forwarding header (`X-Praxis-Acting-Vijilan-User-Id`), resolved by `app/Traits/ResolvesPraxisScope.php`.
  - Convention for new Praxis endpoints: route under `/api/v1/praxis/*` with literal segments before `{id}` params; controllers reuse a `legacy()` delegation pattern to call existing legacy controllers while injecting `partner_id`/`company_id` from `actingScope()`.
  - `AGENTS.md` here must stay in sync with `ai-soc-platform/AGENTS.md` — treat both as one document when either seam changes.
- **partner-portal** — shares Keycloak realm `myapp` for SSO (Home IdP Discovery: `@vijilan.com` → Microsoft Entra ID, test domains → a `fake-company-idp` broker, others → direct password). `KEYCLOAK_DRUPAL_WEBHOOK_URL` suggests a webhook relationship with the Drupal-based legacy partner-portal. The primary MySQL DB (`partner_portal_local`) is itself the legacy Drupal partner-portal schema that this Laravel app now reads/writes directly — devmsp-backend is effectively the modernization layer on top of partner-portal's data model (see `docs/legacy-parity.md`).
- **aurora-report-builder** — `routes/api/v1/report_builder.php` exposes a dedicated API (queue, report definitions, asset/user-activity/policy reports) gated by `AuroraReportTokenMiddleware`, and connects to a separate Aurora (PostgreSQL) database via `DB_AURORA_*`/`AURORA_URL` and `core/Packages/Aurora`.
- **vijilan-jobs** — consumes SQS FIFO jobs dispatched by this backend for PSA/vendor sync work. Per `docs/HALO_INTEGRATOR.md`: devmsp-backend receives Halo webhooks → resolves integration context → dispatches to SQS FIFO (`INTEGRATORS_HALO_SYNC`, grouped by ticket_id) → `vijilan-jobs` consumes, fetches full data from Halo, writes back to Revamp via Basic-Auth HTTP calls (`IntegratorResolveController`, `basicAuth` middleware).
- **cloud-connectors** — this backend owns the `Credentials`/`Connectors` domain modules (`core/Modules/Credentials`, `core/Modules/Connectors`), exposed both as regular `/api/v1/connectors` REST endpoints and Praxis-scoped equivalents (`PraxisConnectorController`, `PraxisCredentialController`); it's the authoritative credential store `cloud-connectors` reads from, and integrates directly with vendor APIs (Office365, Okta, Mimecast, CrowdStrike, SentinelOne, etc.) under `core/Packages/Apis/*`.
- **qa-use-case / api_test_crew** — this repo is the target under test for the Newman/Postman contract-test suite (`api-newman/`) and presumably for higher-level E2E/QA automation in the sibling repos; `tests/postman/` also exists locally.
- **Cribl** — dedicated modules (`core/Modules/Cribl`, `CriblUpdate`, `CriblPreProdToProd`, `CriblWorkerStatus`, `CriblDataCollectionHealth`) and a Praxis-facing `PraxisCriblController`, config via `CRIBL_*` env vars, for managing Cribl pipeline/worker state used by the SOC data-collection layer.
