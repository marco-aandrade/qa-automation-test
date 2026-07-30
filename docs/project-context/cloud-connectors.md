# cloud-connectors

## 1. What It Is

A Laravel-based, scheduled **log-ingestion system**. It pulls security event logs from 19+ third-party cloud/security vendor APIs (SentinelOne, CrowdStrike, Microsoft Defender, Office 365, Okta, Entra ID, AWS CloudTrail, Azure, Google Workspace, etc.) on behalf of Vijilan's MSSP partners' end-customers, normalizes those logs into a standard schema, and ships them into a centralized **Logscale** instance for the SOC to consume.

Real documentation lives in `docs/en/` and `CLAUDE.md` (the root `README.md` is a Laravel/Bitbucket placeholder).

**Execution model** (per `CLAUDE.md` / `docs/en/Overview.md`):
1. **Scheduler** (`app/Console/Kernel.php`) triggers one Artisan command per vendor every 5 minutes (staging/production only).
2. **Command** fetches active-organization credentials from the **Revamp** API (Vijilan's partner/credential-management backend, aka "RevampPortal"), then dispatches a `CloudConnectorJob` per org onto a vendor-specific Redis queue.
3. **CloudConnectorJob** takes a Redis distributed lock per `connectorId` (240s TTL, `WithoutOverlapping` + `dontRelease()` — an overlapping run is silently dropped, not re-queued) and delegates to `CloudConnectorService`.
4. **CloudConnectorService** orchestrates `authenticate()` → `processLogs()` → `sendLogs()`.
5. The vendor **Adapter** fetches/normalizes logs, buffers, then flushes via `LogScaleService` in 25 MB chunks to Logscale's OTLP/humio-unstructured ingest endpoint, followed by a heartbeat (log count + collection-window timestamps).
6. On success, the adapter persists the new `start_date` filter back to Revamp so the next run doesn't re-fetch already-ingested logs.

## 2. Tech Stack

- **Language:** PHP 8.4 (`declare(strict_types=1)` on new files, PSR-12)
- **Framework:** Laravel 12
- **Queue/Cache:** Redis (`predis/predis`, Sentinel/cluster support); SQS also used for at least one connector (Office365, via `SQSService` + AWS SSM for queue-URL resolution)
- **Database:** PostgreSQL 14 (docker-compose `db`) in dev; MySQL supported (commented out); SQLite (`:memory:`) for tests
- **Log destination:** CrowdStrike Falcon LogScale (Humio) — OTLP ingest endpoint, Bearer-token auth
- **Observability:** OpenTelemetry PHP extension + SDK/OTLP exporter, auto-instrumentation for curl/PDO/PSR-18, exported to an `otel-collector`, viewable via Jaeger locally
- **HTTP clients:** Laravel `Http` facade (most connectors) and raw `GuzzleHttp\Client` (Okta, CiscoDuo — bypasses the facade)
- **Vendor SDKs:** `aws/aws-sdk-php`, `google/apiclient`, `google/cloud-logging`, `akamai-open/edgegrid-client`, `duosecurity/duo_api_php`
- **Notifications:** `laravel-notification-channels/microsoft-teams`
- **Testing:** PHPUnit 11, Mockery, FakerPHP
- **Dev tooling:** Laravel Boost (MCP server for Laravel introspection), Laravel Sail, `barryvdh/laravel-ide-helper`
- **Build/containers:** Docker (`php:8.4-fpm`), Docker Compose, Laradock support, Nginx

## 3. Directory Structure

```
app/
  Adapters/CloudConnector/
    Abstracts/CloudConnector.php          # base class all adapters extend
    Traits/                               # HeartBeatHandler, ChunkLogsHandler, ErrorHandler,
                                           #   ConnectorConfig, HandleAccessToken, HandleTimeWindows, Helpers
    Interfaces/                           # CloudConnectorInterface, WithToken, ConnectorConfiguration
    Connectors/{VendorName}/              # one folder per vendor (see §7)
      {Vendor}Adapter.php                 # fetch + normalize logic
      DTO/{Vendor}Credentials.php
      Normalizers/{Vendor}LogNormalizer.php
      Enums/{Vendor}Uri.php
    Command/                              # CommandAdapter — shared fetch-creds-via-Revamp logic
  Console/
    Commands/                             # one Artisan command per vendor + utility commands
    Kernel.php                            # schedules every connector command (everyFiveMinutes, staging/production)
  Jobs/CloudConnectorJob.php               # queue worker entry point, WithoutOverlapping lock
  Services/
    CloudConnectorService.php             # orchestration: authenticate → processLogs → sendLogs
    LogScaleService.php                   # chunked log delivery + heartbeat
    Revamp/
      RevampProjectService.php            # fetch credentials / update connector status
      Enums/ConnectorTypes.php            # central registry of every connector
      Enums/ConnectorStatus.php           # deploying, enabled, error, expired_credentials, offline, online, removed
      Status/ConnectorStatusState.php     # status state machine + HTTP-error-to-status mapping
      DTO/RevampCredentials.php
  Exceptions/                             # ApiResponseException, FailedToAuthenticateException, ApplicationException, TokenNotFoundException, FailedToUpdateConfigException
  Helpers/OpenTelemetryHelper.php          # wraps connector operations in OTel spans
  Facades/                                # RevampProjectFacade, LogScaleFacade

core/                                     # Saas\Project\ namespace — shared logic NOT tied to connectors
  Modules/{Sap, Invoices, User, Generics}/ # legacy/other business modules
  Packages/SapIntegration/

docs/en/                                  # Overview.md, Commands.md, Connectors.md, ErrorHandling.md, HeartbeatAndLogscale.md
docs/LogScaleQueries.md, CloudConnectorStatusDiagram.md

tests/
  Unit/, Feature/, Environment/ (requires live AWS creds, excluded from CI)
  reports/                                # junit.xml / testdox.txt (gitignored contents)

conf/, docker/, docker-compose/, laradock/  # deployment/container configs
```

**Per-connector pattern** (all 19 vendors): `Adapter` + `DTO/{Vendor}Credentials` + `Normalizers/{Vendor}LogNormalizer` + `Enums/{Vendor}Uri`, registered centrally in `ConnectorTypes` enum and scheduled in `Kernel.php`.

## 4. Running Locally

**Docker Compose (recommended):**
```bash
make up       # app (php-fpm), nginx, postgres, redis, otel-collector, jaeger
make php      # shell into app container
make composer # composer install --ignore-platform-reqs --no-scripts
make stop
```
Services: app :9000, nginx :8000, postgres :5435, redis :6379, otel-collector :4317/4318, jaeger UI :16686.

**Bare-metal:**
```bash
composer install
php artisan migrate
php artisan queue:work
php artisan schedule:run
```

Run a connector manually, e.g.: `php artisan sentinelone:connector`, `php artisan office365:connector`.

**Env vars (names only, copy `.env.dist` → `.env`)** — beyond standard Laravel `APP_*`/`DB_*`/`CACHE_*`/`SESSION_*`/`QUEUE_*`/`BROADCAST_DRIVER`/`LOG_CHANNEL`:

| Category | Variable names |
|---|---|
| AWS | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`, `AWS_PARAMETER_STORE_PATH` |
| Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_PROJECT_ID`, `GOOGLE_REDIRECT_URI` |
| Revamp (credential/status API) | `REVAMP_BASE_URL`, `REVAMP_USER`, `REVAMP_PASSWORD` |
| Logscale | `LOGSCALE_OTLP_ENDPOINT`, `LOGSCALE_INGEST_TOKEN` |
| OpenTelemetry | `OTEL_EXPORTER_OTLP_ENDPOINT`, `OTEL_EXPORTER_OTLP_PROTOCOL`, `OTEL_LOGS_EXPORTER`, `OTEL_METRICS_EXPORTER`, `OTEL_TRACES_EXPORTER`, `OTEL_PHP_AUTOLOAD_ENABLED`, `OTEL_PROPAGATORS`, `OTEL_RESOURCE_ATTRIBUTES`, `OTEL_SERVICE_NAME`, `OTEL_USE_SIMPLE_PROCESSOR` |
| Redis | `REDIS_CLIENT`, `REDIS_CLUSTER`, `REDIS_MASTER`, `REDIS_MASTER_1`, `REDIS_MASTER_2`, `REDIS_PASSWORD`, `REDIS_PORT`, `REDIS_PREFIX`, `REDIS_QUEUE_RETRY_AFTER` |
| SQS | `SQS_PREFIX`, `SQS_QUEUE` |
| Auth | `JWT_SECRET`, `JWT_TOKEN_LIFETIME` |
| Alerting | `LOG_SLACK_WEBHOOK_URL`, `TEAMS_WEBHOOK_URL` |

## 5. Testing Setup

- **PHPUnit 11** (`phpunit.xml`), three suites: `Unit`, `Feature`, `Environment` (Environment needs live AWS creds — excluded from CI).
- Unit/Feature run with **zero external services**: `phpunit.xml` injects `APP_KEY`, `DB_CONNECTION=sqlite` (`:memory:`), `CACHE_DRIVER=array`, `QUEUE_CONNECTION=sync`, OTel autoload disabled.
- Run commands:
  ```bash
  php artisan test                       # all suites
  php artisan test --testsuite=Unit
  composer run test / test:unit
  ./vendor/bin/phpunit --filter "testName" tests/Feature/Office365ConnectorCommandTest.php
  ```
- Mocking: `Http::fake()` for Laravel `Http`-facade adapters; `GuzzleHttp\Handler\MockHandler` (via `Testable{Vendor}Adapter` subclass) for Guzzle-direct adapters (Okta, CiscoDuo); Mockery for `LogScale`/`RevampProject` facades.
- Coverage: each connector typically has an Adapter test, Command test, and Normalizer test — details in `tests/README.md` (~1300 lines) and summarized in `CLAUDE.md`.
- Known limitation: 5 `SentinelOneLogNormalizerTest` tests skipped (`Arr::get()` dot-notation can't traverse `stdClass` from a shallow array cast).
- CI artifacts: `tests/reports/junit.xml`, `tests/reports/testdox.txt`.

## 6. Coding Conventions / Guidelines

- **`CLAUDE.md`** (root) is the primary guidance doc: architecture, execution flow, exception hierarchy, non-obvious patterns (filter persistence, time-window chunking, overlapping-job "skip" behavior, `Arr::get()`/stdClass gotcha, Office365 24h dedup cache, URL-cleaning inconsistency between connectors), code style, env vars, doc index.
- Code style: PSR-12, `declare(strict_types=1);` on new files, camelCase methods/vars, PascalCase classes.
- `.claude/settings.json` (permission allowlist) + two custom slash commands: `laravel-specialist.md`, `php-pro.md`.
- `.ai/skills/` — `php-pro` and `laravel-specialist` skill packages, mirrored for Claude Code.
- `.mcp.json` / `.junie/mcp/mcp.json` configure the `laravel-boost` MCP server (`php artisan boost:mcp`).
- `boost.json` — Laravel Boost config enabling `junie` and `claude_code` agents.
- No `CONTRIBUTING.md` or `.cursorrules`.
- **Adding a new connector must follow the existing pattern** (Adapter/Credentials/Normalizer/Uri enum) and register in `ConnectorTypes` + `Kernel.php` — explicitly documented in `CLAUDE.md`.

## 7. Connectors Implemented

19 connectors, registered in `ConnectorTypes` enum, all scheduled `everyFiveMinutes()` in staging/production only:

| Connector | Purpose |
|---|---|
| Akamai | Edge/WAF security event logs |
| AWS CloudTrail | AWS account activity/API-call audit logs |
| Azure Audit Logs | Azure tenant audit events (schedule currently disabled per docs) |
| CarbonBlack | VMware Carbon Black EDR alerts |
| Cisco Duo | Duo MFA authentication logs |
| Cisco Umbrella | DNS/web security logs (API + S3 ingestion paths) |
| CrowdStrike | Falcon EDR events (OAuth2 + live event-stream socket) |
| Google Workspace | Workspace admin/activity logs |
| Google Audit Log | GCP audit logging |
| Microsoft Defender | Defender security alerts & incidents (Graph API) |
| Microsoft Entra ID | Entra ID directory audits, provisioning, sign-ins |
| Mimecast | Email security gateway logs |
| NetDocuments | Document management activity logs |
| Office 365 | O365 subscription/activity logs (SQS dispatch, 24h dedup cache) |
| Okta | Identity provider system logs |
| Proofpoint | Email security/threat logs |
| SentinelOne | EDR agents/activities/threats |
| ShareFile | File-sharing activity logs |
| Sophos (EDR) | Sophos Central EDR events |

## 8. CI/CD Configuration

- **`buildspec.yml`** (AWS CodeBuild): builds `php:8.4-fpm` image, `composer install`, runs `phpunit --testsuite=Unit`, publishes `junit.xml`, fails pipeline (blocks Deploy) on test failure.
- **`bitbucket-pipelines.yml`**: runs on push to `master` and PRs to any branch — `php:8.4-cli` image, installs `pdo_sqlite`/`zip`, Composer, runs Unit+Feature (Environment excluded), publishes junit/testdox artifacts.
- **`Dockerfile`**: production image, `php:8.4-fpm` + `ssh2`, `opentelemetry` (pecl), `pdo_mysql`, `mbstring`, `exif`, `pcntl`, `bcmath`, `gd`, `pdo_pgsql`.
- **`Dockerfile-local`**: local dev variant.
- **`appspec.yml`**: AWS CodeDeploy spec — deploys to `/opt/cloud-connector`, `www-data` ownership, runs install/start/stop hook scripts. Production deploy target is **AWS CodeDeploy/CodePipeline**, not containers (docker-compose is dev-only).
- No GitHub Actions.

## 9. Integration with Other Vijilan Projects

- **Revamp** (the credential-management / partner-portal API) is the concrete, code-confirmed dependency: this project fetches per-organization connector credentials (`RevampProject::getCredentials()`) and pushes connector status/filter updates back (`updateConnectorStatus()`, `updateConfigFilter()`). Cross-referencing `qa-use-case`'s test suite (`playwright/ui/RevampPortal/...`, `docs/features/backend/credentialsEndpoint.feature`) confirms "Revamp"/"RevampPortal" is the legacy/partner portal backend, aligned with `devmsp-backend`/`partner-portal` in the broader stack.
- **Logscale** (Falcon LogScale/Humio) is the external log destination — not a sibling repo, but the pipeline endpoint that `ai-soc-platform`/Praxis presumably reads detections from downstream. **No direct code reference** to `ai-soc-platform`, `vijilan-jobs`, `devmsp-backend`, or `partner-portal` package/namespace names exists in this repo — the relationship is architectural/inferred (independently confirmed by `ai-soc-platform`'s own docs, which state the same thing from their side).
- **qa-use-case** (this QA repo) has feature files explicitly covering cloud-connectors behavior: `docs/features/backend/CloudConnectors/{Generic,SpecificConnectors,LogScaleAustralia-CloudConnector,Azure-Application-Connector}.feature`, `docs/features/backend/Credentials/Microsoft365Defender-Backend.feature`, `credentialsEndpoint.feature` — QA validates this project indirectly through the Revamp/RevampPortal API and Logscale outcomes, not by testing `cloud-connectors` directly (it's a headless scheduled worker with no HTTP endpoints of its own).
- **`core/Packages/SapIntegration`** and **`core/Modules/{Sap,Invoices,User}`** are unrelated legacy business modules (SAP purchase orders/invoicing, user management) bundled in the same shared `core/` codebase — leftover/shared infrastructure from a prior monolith, not part of the security-log-ingestion domain.
