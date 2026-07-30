# vijilan-jobs

## ⚠️ Security finding

`RevampProjectService`'s HTTP client (used for **all** write-back calls to the Revamp/devmsp-backend API) has SSL verification **explicitly disabled** (`verify: false`). This should be enabled with a valid cert chain in production — flag for hardening.

## 1. What It Is

A **stateless Laravel 12 queue-worker service**. No application database of its own — all state lives in **AWS SQS FIFO queues** and external systems (Revamp/Vijilan Portal, PSA vendor APIs, Microsoft/CarbonBlack security APIs). It sits purely between message queues and third-party APIs:

```
SQS input queue → Laravel Job → External API (Halo/Autotask/Azure/CarbonBlack/Office365) → Revamp API / SQS output queue
```

Two families of work:
- **Discovery jobs** — pull user/machine/endpoint asset inventory from security vendor platforms (Microsoft Defender via Azure AD app, CarbonBlack) and forward normalized results to the Revamp API.
- **PSA/vendor integrator sync jobs** — consume webhook events dispatched by `devmsp-backend` (Halo PSA, Autotask) and a log-connector job (Office 365 audit logs → LogScale), fetch full record data from the vendor, write results back to Revamp/Vijilan Portal over Basic-Auth HTTP.

No project-specific README (the shipped one is the generic Laravel skeleton, unmodified). Authoritative docs: `DOCUMENTATION.md`, `CLAUDE.md`, `AGENTS.md`.

**Documentation accuracy caveat:** `CLAUDE.md`/`AGENTS.md` describe a `QuickBooksProcessInvoiceJob`, `QuickBooksService`, `InvoiceCalculationService`, and a `CircuitBreaker` package for QuickBooks invoicing. **None of this exists in the codebase** (verified via file search and full `git log --all` on `main`/`develop` — zero hits for "QuickBooks"). Treat that section as stale/aspirational; flag to the team for cleanup.

## 2. Tech Stack

- **Language:** PHP 8.4
- **Framework:** Laravel 12
- **Queue/messaging:** AWS SQS **FIFO** queues via `aws/aws-sdk-php`, wrapped by a custom queue connector (`fifo-sqs`) for message ordering + deduplication. Locally emulated with **LocalStack**.
- **Cache/state:** Redis (phpredis) — access-token/cache storage.
- **HTTP client:** Laravel `Http` facade (Guzzle-backed) for all outbound vendor/Revamp calls.
- **Storage:** `league/flysystem-aws-s3-v3` — S3 disk (`s3_integrators`) for synced ticket/note attachments.
- **Logging:** Monolog via custom `MonologLogAdapter` (`ContextProcessor`/`DatetimeProcessor`), stdout/stderr in production (`LOG_CHANNEL=stderr`).
- **Dev tooling:** Laravel Pint, PHPUnit 11, Mockery, FakerPHP, Laravel Boost (MCP dev-assistant), Tinker.
- **Build/deploy:** Docker (multi-stage Alpine), AWS CodeBuild (`buildspec.yml`), ECR, SSM Parameter Store.

## 3. Directory Structure

```
app/
├── Adapters/
│   ├── CloudConnector/            # Log-collector connector framework (currently: Office 365)
│   │   ├── Connectors/Office365/  # Office365Adapter, DTOs, enums, normalizers
│   │   └── Abstracts|Interfaces|Traits/   # Shared connector contracts (auth, chunk logging, heartbeat, dedup)
│   ├── Command/Credentials/       # BasicCredential value object
│   └── Http/ClientAdapter.php     # Thin HTTP client wrapper + RequestFailureException
├── Core/
│   ├── Adapters/Logger/           # MonologLogAdapter + processors
│   ├── Interfaces/                # LogInterface
│   └── Packages/Discovery/        # Self-contained "Discovery" domain package
│       ├── Adapters/AzureApplication/   # Microsoft Defender discovery
│       ├── Adapters/CarbonBlack/        # CarbonBlack discovery
│       ├── Abstractions/, Enums/, Interfaces/, Exceptions/, Helpers/
├── Enums/                         # IntegratorType (halo/autotask/freshservice), IssueType
├── Helpers/                       # ConnectorConfigHelper
├── Jobs/                          # Queue jobs (see §7)
│   └── Webhooks/{Autotask,Halo}/  # Per-integrator webhook job entry points
├── Providers/AppServiceProvider.php   # Registers the `fifo-sqs` queue connector
└── Services/
    ├── AwsSqs/                    # SQSService + SQSQueueUrlNames enum (SSM-backed queue URL resolution)
    ├── CloudConnectorService.php  # Orchestrates a CloudConnector adapter (processLogs/sendLogs)
    ├── Integrators/Vendors/{Halo,Autotask}/   # Per-vendor API client + TicketSyncService
    ├── LogScale*/                 # LogScale (Falcon LogScale) ingestion DTOs/service
    ├── Queue/                     # FifoSqsConnector, FifoSqsQueue (custom SQS FIFO queue driver)
    ├── Revamp/                    # Legacy-ish Revamp DTO/enums/interfaces
    └── RevampProjectService/      # Main Revamp HTTP client: DTOs, Uris enum, RevampRequestException, RevampProjectService.php
config/                            # standard Laravel config + vijilan.php (Revamp base_url/username/password from env)
tests/                             # Only tests/TestCase.php exists — no Unit/Feature test files currently
.ai/                               # Claude Code skill packs (php-pro, laravel-specialist) + mcp/mcp.json (Laravel Boost)
.junie/                            # JetBrains Junie skill packs (laravel-best-practices with rule files) + mcp.json
```

The codebase favors a **per-integration/per-vendor folder pattern**: each PSA vendor gets its own `Services/Integrators/Vendors/<Vendor>/` folder; each discovery platform gets its own `Core/Packages/Discovery/Adapters/<Platform>/` folder; each log connector gets its own `Adapters/CloudConnector/Connectors/<Platform>/` folder. New integrations should follow the same shape.

## 4. Running Locally

**Prerequisites:** PHP 8.4, Composer, Docker (LocalStack/Redis), AWS SQS access (or LocalStack).

```bash
composer install
cp .env.example .env && php artisan key:generate
docker compose up -d          # LocalStack (SQS on http://localstack:4566) + Redis
composer dev                  # php artisan queue:work --verbose --tries=3 --timeout=90
# or target a specific queue:
php artisan queue:work --queue=discovery-microsoft-defender
php artisan pail              # tail logs
```

Docker standalone: `docker build -t vijilan-jobs .` — default container CMD is `php artisan queue:work --tries=3`.

**Env vars (names only):**
```
APP_NAME, APP_ENV, APP_KEY, APP_DEBUG, APP_URL, APP_LOCALE, APP_FALLBACK_LOCALE, APP_FAKER_LOCALE,
APP_MAINTENANCE_DRIVER, PHP_CLI_SERVER_WORKERS, BCRYPT_ROUNDS
LOG_CHANNEL, LOG_STACK, LOG_DEPRECATIONS_CHANNEL, LOG_LEVEL
DB_CONNECTION
SESSION_DRIVER, SESSION_LIFETIME, SESSION_ENCRYPT, SESSION_PATH, SESSION_DOMAIN
BROADCAST_CONNECTION
FILESYSTEM_DISK
QUEUE_CONNECTION
CACHE_STORE, CACHE_DRIVER
MEMCACHED_HOST
REDIS_CLIENT, REDIS_HOST, REDIS_PASSWORD, REDIS_PORT, REDIS_CLUSTER, REDIS_PREFIX, REDIS_MASTER, REDIS_QUEUE_RETRY_AFTER
MAIL_MAILER, MAIL_SCHEME, MAIL_HOST, MAIL_PORT, MAIL_USERNAME, MAIL_PASSWORD, MAIL_FROM_ADDRESS, MAIL_FROM_NAME
AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_DEFAULT_REGION, AWS_BUCKET, AWS_USE_PATH_STYLE_ENDPOINT
SQS_PREFIX, SQS_QUEUE, SQS_SUFFIX
S3_BUCKET, S3_KEY, S3_SECRET
VITE_APP_NAME
REVAMP_BASE_URL, REVAMP_USER, REVAMP_PASS   (required — code uses Env::getOrFail(), boot fails without them)
```
Note: the app's actual `.env` diverges somewhat from the generic `.env.example` (adds `SQS_*`/`S3_*`/extra `REDIS_*`, drops several Laravel-default vars) — `.env.example` isn't fully kept in sync with production needs.

Queue URLs are **not** individual env vars — resolved at runtime from **AWS SSM Parameter Store** via `SQSQueueUrlNames` (paths like `/JOBS/DISCOVERY_MICROSOFT_DEFENDER_QUEUE_URL`, `/JOBS/INTEGRATOR_HALO_SYNC_QUEUE_URL`) and `SQSService`.

## 5. Testing Setup

- PHPUnit 11 (`phpunit.xml`), two suites configured: `Unit` (`tests/Unit`), `Feature` (`tests/Feature`).
- **Neither directory exists** — the only file in `tests/` is `tests/TestCase.php`. **Effectively no test suite exists today.**
- Test env is isolated: `phpunit.xml` forces `QUEUE_CONNECTION=sync`, `DB_CONNECTION=sqlite`/`:memory:`, `CACHE_STORE=array` — no real AWS/DB creds needed once tests exist.
- Run (once tests exist): `composer test` or `php artisan test --filter=<name>`.
- Code style: `./vendor/bin/pint` — guidelines mandate running `pint --dirty --format agent` after any PHP edit.

## 6. Coding Conventions / Guidelines

- **`CLAUDE.md`** (root) — architecture summary, commands, env vars, deployment notes; `@`-imports `AGENTS.md`. Points at `.ai/skills/`. *(Contains the stale QuickBooks section — see §1.)*
- **`AGENTS.md`** — Laravel Boost auto-generated guidelines: use `php artisan make:*` for scaffolding; constructor property promotion; explicit return types/type hints everywhere; curly braces always; PHPDoc over inline comments; use `search-docs` (Boost MCP tool) before Laravel changes; run `vendor/bin/pint --dirty --format agent` before finishing; PHPUnit-only (no Pest); don't create docs unless requested; don't add new base folders without approval; don't change dependencies without approval.
- **`.ai/skills/`** (Claude Code) and **`.junie/skills/`** (JetBrains Junie) — parallel skill packs: `laravel-specialist`, `php-pro`, plus `.junie/skills/laravel-best-practices/rules/` covering caching, collections, config, db-performance, error-handling, eloquent, events-notifications, http-client, mail, migrations, queue-jobs, routing, scheduling, security, style, testing, validation, advanced-queries, architecture, blade-views.
- `boost.json` — Laravel Boost config.
- MCP config: `.ai/mcp/mcp.json` and `.junie/mcp/mcp.json` register a `laravel-boost` MCP server (`php artisan boost:mcp`).
- No `CONTRIBUTING.md` or `.cursorrules`.

## 7. Jobs / Integrations Implemented

| Job | Queue (SQS) | What it does |
|---|---|---|
| `Webhooks\Halo\HaloWebhookJob` | `integrator-halo-sync` | Consumes the `INTEGRATORS_HALO_SYNC` FIFO queue dispatched by devmsp-backend (grouped by `ticket_id`). Delegates to `HaloTicketSyncService::sync()`. |
| `Webhooks\Autotask\AutotaskWebhookJob` | `integrator-autotask-sync` | Same pattern for Autotask PSA webhooks; delegates to `AutotaskTicketSyncService::sync()`. |
| `DiscoveryMicrosoftDefenderJob` | `discovery-microsoft-defender` | Fetches user + machine/device assets from Microsoft Defender for Business via Azure AD app credentials, normalizes them, sends to Revamp `discover()` endpoint. |
| `DiscoveryCarbonBlackJob` | `discovery-carbon-black` | Fetches endpoint/device assets from CarbonBlack via `CarbonBlackAdapter`, sends to Revamp. |
| `DiscoveryCreationJob` | dynamic | Fan-out helper — dispatches new discovery-request SQS messages with FIFO `messageGroupId`/`messageDeduplicationId`; `handle()` is a no-op. |
| `Office365ConnectorJob` | Office 365 connector queue (`WithoutOverlapping` per credential UUID) | Pulls Office 365/Azure AD audit logs via `Office365Adapter`, normalizes, ships to **LogScale** via `CloudConnectorService`. Recently the subject of several OOM fixes (shrunk time window, content pool, raised `memory_limit`). |

### Halo PSA integration flow (matches devmsp-backend's `HALO_INTEGRATOR.md`)
1. devmsp-backend receives a Halo webhook, dispatches SQS FIFO message to `INTEGRATORS_HALO_SYNC` grouped by `ticket_id`.
2. `HaloWebhookJob` picks it up, calls `HaloTicketSyncService::sync($payload)`.
3. Service calls `RevampProjectService::resolve()` (Basic-Auth POST to Revamp) to look up existing issue/credentials/config; bails if unresolved.
4. Authenticates to Halo (OAuth2 client-credentials, cached bearer token).
5. New ticket → fetch full ticket via Halo API, create an issue in Revamp (`createIssueFromVendor`) with `IssueType` resolved from partner-specific config mapping.
6. Existing ticket → conditionally push status change to Revamp (`updateStatus`) when status matches configured "escalated"/"closed" IDs.
7. Fetches ticket actions (excluding system/private notes), syncs the first as a description update if newer than last known update, subsequent actions as Revamp notes.
8. Downloads note/ticket attachments from Halo, uploads to S3 (`s3_integrators` disk), registers them in Revamp, using a "pending attachments" check to avoid re-syncing.
9. Revamp resolve/create failures re-throw (triggers SQS retry); note/attachment sync failures are logged and swallowed per-item so one bad attachment doesn't block the rest.

### Autotask integration flow
Mirrors Halo: `AutotaskWebhookJob` → `AutotaskTicketSyncService::sync()` → resolves credentials/issue via Revamp, branches on Autotask `EntityType` (`Ticket` vs `TicketNote`), talks to Autotask via `AutotaskApiService`, writes issues/notes/attachments back to Revamp the same way.

**`IntegratorType` enum** defines `HALO`, `AUTOTASK`, `FRESHSERVICE` — Freshservice has no implementing job/service yet (not built).

### Discovery/log-connector queue names (SSM-backed, `SQSQueueUrlNames` enum)
`DISCOVERY_CARBON_BLACK`, `DISCOVERY_CORTEX_EDR`, `DISCOVERY_CROWDSTRIKE`, `DISCOVERY_INGEST`, `DISCOVERY_MICROSOFT_DEFENDER`, `DISCOVERY_MICROSOFT_OFFICE`, `DISCOVERY_SENTINELONE`, `DISCOVERY_SOPHOS_EDR`, `INTEGRATOR_HALO_WEBHOOK`, `INTEGRATOR_HALO_SYNC`, `CONNECTOR_OFFICE_365` — several (Cortex EDR, CrowdStrike, SentinelOne, Sophos EDR, Microsoft Office ingest) are enumerated but have **no corresponding Job/Adapter implementation** in this repo — likely planned or handled elsewhere; confirm with the team.

## 8. CI/CD

- **`Dockerfile`**: multi-stage Alpine build. Stage 1 installs PHP extensions (pdo, pdo_mysql, mbstring, bcmath, pcntl, gd, intl, xml, opcache, phpredis via PECL), `composer install --no-dev --optimize-autoloader --no-scripts`, Laravel config/route caching. Stage 2 is a minimal Alpine runtime, runs as `www-data`, `LOG_CHANNEL=stderr`, `APP_DEBUG=false`, `HOME=/tmp`, default `CMD ["php", "artisan", "queue:work", "--tries=3"]`. Sets `memory_limit=1024M` as a documented stopgap for Office365 connector OOM issues.
- **`buildspec.yml`** (AWS CodeBuild): pulls `ECR_REPOSITORY_URL`/`AWS_REGION` from SSM; logs into ECR; builds+tags Docker image (`latest` + commit SHA) with BuildKit; pushes both tags to ECR; writes resolved commit SHA to SSM param `/JOBS/IMAGE_TAG`.
- **`docker-compose.yml`**: local dev — `app`, `localstack` (SQS emulation), `redis`, optional `aws-cli` sidecar for manual SQS inspection.
- No GitHub Actions or Bitbucket pipelines found — CI/CD is CodeBuild-driven per `buildspec.yml`.

## 9. Integration with Other Vijilan Projects

- **devmsp-backend → vijilan-jobs (SQS FIFO):** devmsp-backend dispatches Halo/Autotask webhook events onto SQS FIFO queues (grouped by `ticket_id`) that `HaloWebhookJob`/`AutotaskWebhookJob` consume — matches devmsp-backend's `docs/HALO_INTEGRATOR.md` exactly.
- **vijilan-jobs → Revamp/Vijilan Portal (devmsp-backend) API:** all write-back via `RevampProjectService`, a Basic-Auth HTTP client (`config('vijilan.revamp.*')`, env `REVAMP_BASE_URL`/`REVAMP_USER`/`REVAMP_PASS`) hitting `discover`, `resolve`, `create-issue-from-vendor`, `update-status`, `update-description`, `upsert-note`, `upsert-note-attachment`, `pending-(note|issue)-attachments`, `upsert-issue-attachment`. **SSL verification is disabled** in this client (see security finding above).
- **vijilan-jobs → vendor security platforms:** Microsoft Graph/Defender API (Azure AD app auth), CarbonBlack API, Halo API (OAuth2 client-credentials), Autotask API, Office 365/Azure AD audit log API.
- **vijilan-jobs → LogScale:** `Office365ConnectorJob` ships normalized audit log entries to Falcon LogScale via `LogScaleService` — a shared **cloud-connectors**-style log pipeline (git history explicitly references "sync Office365 connector latest updates from cloud-connectors", indicating parity is maintained with the separate `cloud-connectors` project).
- **AWS SSM Parameter Store** is the shared source of truth for SQS queue URLs (`/JOBS/...`) and the deployed image tag (`/JOBS/IMAGE_TAG`, `/JOBS/ECR_REPOSITORY_URL`) — infra/Terraform-side and app-side queue naming must stay in sync.
- **S3** (`s3_integrators` disk) is shared attachment storage for synced Halo/Autotask ticket attachments before Revamp is told about them — worth checking bucket-naming/ACL conventions against other Vijilan projects that may also read these paths (e.g., partner-portal).
