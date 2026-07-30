# aurora-report-builder

> **Caveat:** This repo's own `CLAUDE.md` is well-written but **partially stale** — the codebase underwent a framework migration (Lumen 5.5 → Laravel 11, `tymon/jwt-auth` → Laravel Sanctum) that wasn't fully cleaned up. Doc/config disagreements with the actual code are called out below; treat `CLAUDE.md` as a helpful map, not ground truth.

## ⚠️ Security finding

**`POST /api/v1/report/create` is currently unauthenticated.** `routes/api.php` applies no `auth`/`auth:sanctum` middleware, and `RouteServiceProvider` only wraps the `api` prefix with the default `api` middleware (rate limiting + model binding). `CLAUDE.md` documents this route as protected by `jwt.auth`, but that middleware/package no longer exists in the current codebase (Sanctum is now the configured guard but isn't applied to this route). **Any caller on the network path can currently enqueue arbitrary report-generation jobs without credentials.** Verify network-level controls (private VPC/security-group restriction) are in place, and if not, add application-level auth (Sanctum is already a dependency and the default guard).

## 1. What It Is

A **headless API + queue-worker microservice** that generates security reports on behalf of Aurora/Vijilan Partner Portal. No frontend.

Flow:
1. Aurora (partner portal) calls `POST /api/v1/report/create` with report parameters.
2. The service dedupes in-flight requests (same `job_id`+`report_id` within 5 minutes), persists a job row, and queues an async job.
3. A queue worker (`GenerateReportJob`) pulls data from the Aurora/Partner-Portal API and/or Humio/LogScale, renders a Blade view, converts it to PDF, bundles it with a CSV/NDJSON export into a zip, and uploads the bundle to S3.
4. Job status (`done`/`error`) is reported back to Aurora via callback.

`README.md`/`readme.md` are Bitbucket boilerplate with no real content; `CLAUDE.md` is the only substantive internal doc.

## 2. Tech Stack

- **Language:** PHP `^8.2` (Docker image pinned to `php:8.3-fpm`)
- **Framework:** **Laravel 11** — despite `composer.json`'s `name`/`description` still saying "laravel/lumen" (leftover metadata from before migration). `bootstrap/app.php` and `app/Http/Kernel.php` are full Laravel constructs.
- **Auth:** Laravel **Sanctum** (`config/auth.php` guard = `sanctum`), though not currently applied to the report-create route (see finding above). `firebase/php-jwt` is present only as a transitive dependency (used by the Google API client), not wired into app auth.
- **Queue:** Database-backed queue (`database` connection), table `rb_jobs`, queue name `generate_report`.
- **Database:** PostgreSQL (custom connection name `_pgsql`); SQLite in-memory for tests.
- **PDF rendering:** mPDF per `CLAUDE.md` — `barryvdh/laravel-dompdf` is registered as the `PDF` facade in bootstrap but not actually used by report code.
- **Charts:** `highcharts-export-server` CLI, shelled out to via `shell_exec()` to rasterize chart JSON to PNG for PDF embedding — a host-level dependency, not a PHP package.
- **Storage:** AWS S3 (`aws/aws-sdk-php`), Laravel `s3` filesystem disk.
- **Other libs:** Guzzle (HTTP client to Aurora/Humio), `google/apiclient` + `google/cloud-logging`, `azure/storage-blob`, `akamai-open/edgegrid-client`, `duosecurity/duo_api_php`, `laravel-notification-channels/microsoft-teams`, `predis/predis`, `ramsey/uuid`. Several (Duo, Akamai, Azure Blob, Teams) aren't used anywhere in `app/` — likely vestiges of a shared/boilerplate `composer.json`.
- **Testing:** PHPUnit 10, Mockery, FakerPHP.
- **Build/deploy:** Composer, Docker, AWS CodeDeploy, Bitbucket Pipelines → ArgoCD/Kustomize.

## 3. Directory Structure

```
app/
  Http/Controllers/Api/       ReportController.php (LIVE, used by routes/api.php)
  Http/Controllers/Api/v1/    ReportController.php (DEAD CODE — imports removed Tymon\JWTAuth package)
  Http/Requests/              CreateReportRequest.php (form validation)
  Http/Middleware/             standard Laravel middleware
  Jobs/GenerateReportJob.php   ~1450-line core report-generation job (all business logic)
  Jobs/Job.php
  Library/Aurora.php           LEGACY Aurora HTTP client (unused by current job, only by stale tests)
  Services/                    AuroraService, ReportService, HighChartService, RevampService — current-gen service layer
  Adapters/, Adapters/Http/    ConfigAdapter, ClientAdapter
  Traits/Report.php
  Helpers/Helper.php            misc helpers (incl. an orphaned Okta-credential JSON loader)
  Models/JobsGenerateReport.php Eloquent model for rb_jobs_report table
  Console/Commands/            OktaConnectorCommand (BROKEN — see below), RunUnitTestsCommand
  Providers/
core/                          Saas\Project\Dependencies — custom logging/HTTP/config interfaces & adapters
config/                        standard Laravel config
database/
  migrations/                  ONLY a users table + a test-only rb_jobs_report table (no real prod migrations)
resources/views/report/        Blade templates (only executiveSummary.blade.php present)
routes/api.php                 the one real route: POST v1/report/create (no auth middleware — see finding)
tests/                         PHPUnit tests — many target removed classes (see §5)
docker/, docker-compose*, Dockerfile*
yaml/worker-default.yaml       Kubernetes/Helm-style worker deployment template
```

## 4. Running Locally

```bash
composer install
php artisan queue:work --queue=generate_report --timeout=180 --sleep=3 --tries=10
php -S localhost:8000 -t public                   # or docker-compose up
```

Docker: `docker-compose.yml` spins up `app` (PHP-FPM), `nginx`, `db` (Postgres 14.2), `cache` (Redis) — `make up` / `make php`. Note: the compose file's container/network names (`cloudconnectorvijilan-*`, image `travellist`) look copy-pasted from another Vijilan repo and don't match this project — cosmetic, but worth a rename.

**Env vars (names only, from `.env.dist`):** `APP_ENV`, `APP_DEBUG`, `APP_KEY`, `APP_LOCALE`, `APP_FALLBACK_LOCALE`, `APP_TIMEZONE`, `PGSQL_CONNECTION`, `PGSQL_HOST`, `PGSQL_PORT`, `PGSQL_DATABASE`, `PGSQL_USERNAME`, `PGSQL_PASSWORD`, `CACHE_DRIVER`, `SESSION_DRIVER`, `QUEUE_DRIVER`, `QUEUE_CONNECTION`, `FILESYSTEM_CLOUD`, `S3_KEY`, `S3_SECRET`, `S3_REGION`, `S3_BUCKET`, `S3_HUMIO_BUCKET`, `JWT_SECRET`, `JWT_API_SECRET`, `APP_URL`, `APP_USER`, `APP_PASS`, `REVAMP_URL`, `REVAMP_USER`, `REVAMP_PASS`, `HUMIO_API_URL`, `HUMIO_API_TOKEN`, `HUMIO_SIEM`.

⚠️ **Gap:** `config/filesystems.php`'s actual `s3` disk reads `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_DEFAULT_REGION`, `AWS_BUCKET`, `AWS_URL`, `AWS_ENDPOINT` — **none of which exist in `.env.dist`**. The `S3_*` names in `.env.dist` aren't referenced anywhere in current app code. There's also no `s3_humio` disk defined despite `S3_HUMIO_BUCKET` existing in `.env.dist` and being mentioned in `CLAUDE.md`. To stand this up locally, use the standard `AWS_*` var names, not `S3_*`.

In production, `install_dependencies.sh` resolves `.env.dist` placeholders against **AWS SSM Parameter Store** under path `/QA-REPORT-BUILDER/` (note: `CLAUDE.md` says `/REPORT-BUILDER/` — the actual script says `/QA-REPORT-BUILDER/`), then copies to `.env`.

## 5. Testing Setup

- PHPUnit 10 (`phpunit.xml`: suite `./tests`, sqlite in-memory DB, sync queue).
- Run: `vendor/bin/phpunit` or `php artisan test:unit [phpunit args]`.
- A real, populated suite exists (`tests/Http`, `tests/Jobs`, `tests/Library`, `tests/Models`, root `HelpersTest.php`) — contradicting `CLAUDE.md`'s claim that "no real test cases exist yet."
- ⚠️ **However, much of the suite targets code that no longer exists**, left over from the Lumen→Laravel/JWT→Sanctum migration:
  - `tests/Http/Controllers/Api/AuthControllerTest.php` and `.../v1/ReportControllerTest.php` import `Tymon\JWTAuth\...`, which isn't in `composer.json` — these can't even autoload today.
  - `tests/Library/AuroraTest.php`, `ReportBuilderAuroraTest.php`, `ReportBuilderCreateJobTest.php`, `ReportBuilderPureTest.php` test a `ReportBuilder` class that no longer exists (replaced by `App\Services\AuroraService`).
  - `tests/Jobs/GenerateReportJobTest.php` and `tests/Models/JobsGenerateReportTest.php` import `App\Model\JobsGenerateReport` (singular) and `App\User` — actual namespace is `App\Models\JobsGenerateReport` (plural) and there's no `App\User` in the tree.
- **Net effect:** treat the test suite as partially trustworthy — expect to fix/rewrite the stale tests rather than assume green-suite = safe.

## 6. Coding Conventions / Guidelines

- `CLAUDE.md` (root) — the only real internal doc, but outdated on framework version, auth mechanism, `ReportBuilder` class existence, S3 disk names, and SSM path. Cross-check against code before trusting it.
- `.claude/settings.local.json` — only allows `Bash(grep *)` and `Bash(php artisan *)`; not a coding-standards doc.
- No `CONTRIBUTING.md`, `.cursorrules`, `.editorconfig`, or PHP-CS-Fixer/PHPStan/Psalm config found.

## 7. Major Features / Modules / API

- **API surface:** effectively one endpoint — `POST /api/v1/report/create` (`ReportController::createReport`), validated by `CreateReportRequest` (`repository_name`, `params`, `job_id`, `report_id`, `partner_id`, `location_id`, optional `siem_id`). Dedupes same `job_id`+`report_id` within 5 minutes, creates a `JobsGenerateReport` row, dispatches `GenerateReportJob` onto `generate_report` queue.
- **Core job (`GenerateReportJob`)** dispatches by a `{{TemplateTag}}` string to one of:
  - `buildReportExecutiveSummary` — chart-heavy executive summary PDF (funnel/pie/time-series via Highcharts export server + Postgres aggregation + Aurora API).
  - `buildReportBySourceAurora` — tabular reports: Exceptions, Policies, Detections, User Activity, **Asset List**, Billing (Summary/Consolidation), User Interactions, Decommissioning Questionnaire, Alert Resolution, Reports-Without-Results, Reports-With-Errors.
  - `buildReportDefault` — generic Humio/LogScale event-search report for any unrecognized tag.
- **`AuroraService`** — current HTTP client to Aurora/Partner-Portal API (`generateToken`, `handleRequest`, `runReport`, `updateReport`); replaces legacy `App\Library\Aurora` (26+ `get*ByFilter` methods, incl. asset-list/history methods), now dead code only exercised by stale tests.
- **`ReportService` / `Traits\Report` / `Helpers\Helper`** — write report output locally, push to `s3` disk, clean up temp files.
- **`HighChartService` / `RevampService`** — chart generation and Revamp system integration (`REVAMP_URL/USER/PASS` exist but usage wasn't traced beyond config).
- Output per job: `report.ndjson` / `report.csv` / `report.pdf`, zipped, uploaded to S3; status reported back to Aurora as `done`/`error`.

## 8. CI/CD Configuration

- **`Dockerfile`** — `php:8.3-fpm` + pdo_mysql/pdo_pgsql/mbstring/gd/`ssh2` extensions, Composer copy-in.
- **`Dockerfile-local`** — a second, more production-shaped Dockerfile; has a stray leading orphaned `throw new \Exception(...)` string pasted before `FROM`, and comments/paths reference `/financial-hub-entrypoint` — copied from another Vijilan service, not fully adapted.
- **`docker/`** — nginx/rabbitmq/php configs; RabbitMQ presence is odd since the app uses a database-backed queue — likely unused leftover.
- **`bitbucket-pipelines.yml`** — on branch `devops/pipeline`: builds Docker image → pushes to AWS ECR → deploys to ArgoCD (overlay `dev`).
- **`yaml/worker-default.yaml`** — K8s/Helm worker deployment values; liveness/readiness probes call `application:health-check`/`application:ready-check` Artisan commands that don't exist in `app/Console/Commands` — likely a partially-adapted template.
- **`appspec.yml`** — AWS CodeDeploy: deploys to `/opt/report-builder`; hooks restart/stop nginx (queue worker managed separately via supervisor).
- No GitHub Actions — CI/CD is Bitbucket + CodeDeploy/ArgoCD.

## 9. Integration with Other Vijilan Projects

- **Inbound trigger:** Aurora/Partner Portal calls `POST /api/v1/report/create` — this is almost certainly the flow `ai-soc-platform`'s docs reference when describing Praxis calling into Aurora for report-related actions. This repo is the consumer/worker side, not the "discover" action itself.
- **No "discover" implementation found here** (`grep -rniE "discover"` across all PHP files returned nothing). The closest related surface is the **Asset List report** (`{{AssetList}}` tag → `Aurora::getAssetListByFilter`/etc.), which reads asset data *from* Aurora to build a report — it does not perform discovery or "write many rows" itself. If Praxis's "writes many rows" behavior is attributed to Aurora, that write path likely lives in Aurora/devmsp-backend's own API, with this service only consuming resulting data for reporting.
- **Outbound calls:** back to Aurora/Partner Portal API (`APP_URL`/`APP_USER`/`APP_PASS` via `AuroraService`) for pulling source data and posting job-status callbacks; to Humio/LogScale (`HUMIO_API_URL`/`HUMIO_API_TOKEN`/`HUMIO_SIEM`) for event-search reports. A `REVAMP_URL`/`REVAMP_USER`/`REVAMP_PASS` integration also exists (`RevampService`) but its purpose wasn't traceable from config alone.
- **Shared infra pattern:** the `core/Saas\Project\Dependencies` namespace (logging/HTTP/config adapters) looks like a shared architecture pattern that may exist across other Vijilan PHP services — worth comparing against `devmsp-backend`/`cloud-connectors` to gauge whether it's a copied template or a genuinely shared package.

## Other Hygiene Items (worth a cleanup ticket)

- Dead code: `app/Library/Aurora.php`, `app/Http/Controllers/Api/v1/ReportController.php` (imports removed `Tymon\JWTAuth`, `App\Library\ReportBuilder`).
- Broken command: `OktaConnectorCommand` references `App\Jobs\OktaConnectorJob`, which doesn't exist — running `php artisan okta:connector` would fatal-error.
- `composer.json` metadata still says "laravel/lumen" despite being Laravel 11.
- Docker/compose naming (`travellist`, `cloudconnectorvijilan-*`) appears copied from another repo.
