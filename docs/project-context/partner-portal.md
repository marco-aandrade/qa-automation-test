# partner-portal

## 1. What It Is

Vijilan's legacy **Drupal 7** web application — the original Partner/MSP portal where MSP partners and Vijilan (internal SOC/ops) staff manage tickets, assets, billing, users, connectors, and PSA/vendor integrations. Git history (4,370+ commits, most recent June 2026) shows it's still actively maintained, not frozen — bug fixes and small features continue to land even as `devmsp-backend` (Laravel "Revamp") is built as its modernization/replacement. No project-specific `README.md` — only Drupal's stock `README.txt`/`INSTALL*.txt`/`CHANGELOG.txt` (Drupal core changelog) and `MAINTAINERS.txt`.

Git remote: `git@bitbucket.org:vijilan_nt/partner-portal.git` — hosted on Bitbucket.

## 2. Tech Stack

- **CMS/Framework:** Drupal **7.94** core, standard install profile (`profiles/standard`) — not a custom distribution, just core Drupal 7 + a large `sites/all/modules/custom` tree.
- **Language:** PHP. Docker image is `php:7.4-fpm` (Debian Bullseye, archived apt repo since Bullseye is EOL).
- **Dependency management:** Composer (no `composer.lock` committed, gitignored). Key libs: `drush/drush` 8.x, `firebase/php-jwt`, `gree/jose` (JOSE/JWT), `guzzlehttp/guzzle`, `aws/aws-sdk-php`, `mpdf/mpdf`, `phpseclib`, `hubspot/api-client`, `zendesk/zendesk_api_client_php`, `tcdent/php-restclient`, `swaggest/json-diff`, `phpunit/phpunit` 4.6.x (old, PHP5-era Drupal 7 core testing).
- **Database:** MySQL (`pdo_mysql`). Prod/dev DB name `partner_portal` (local: `partner_portal_local`) — **the same MySQL schema that `devmsp-backend` reads/writes directly** as its "legacy Drupal DB." No separate DB per app; they share one MySQL instance/schema.
- **Frontend:** jQuery-era Drupal theming — custom theme **Aurum** (Bootstrap-based, PHPTemplate engine) plus stock Drupal themes (Bartik, Garland, Seven, Stark) and an admin theme (`adminimal_theme`). A standalone **Node.js/Express + Socket.IO** app (`nodejs/app.js`) provides a live dashboard broadcast feature (push-reload over websockets), separate from the main PHP app.
- **Build/deploy:** No JS bundler — assets managed the classic Drupal way (theme `.info` `stylesheets[]`/`scripts[]`). Docker + Docker Compose for local dev; AWS CodeDeploy (`appspec.yml`) + shell hooks for deployment; AWS SSM Parameter Store for secrets/config at deploy time.

## 3. Directory Structure

```
partner-portal/
├── includes/, misc/, modules/          # Drupal 7 core
├── profiles/{minimal,standard,testing} # Stock Drupal install profiles (standard is used)
├── themes/{bartik,garland,seven,stark} # Drupal core themes
├── sites/
│   ├── default/
│   │   ├── settings.php                # Main site config (DB, $conf overrides, {DB_HOST}-style placeholders)
│   │   ├── database.php                # DB credential template ({DATABASE}/{DB_USERNAME}/{DB_PASSWORD}/{DB_HOST} — filled by deploy script from SSM)
│   │   └── files/                      # Public file uploads (gitignored)
│   └── all/
│       ├── modules/
│       │   ├── contrib/                # ~67 community contrib modules
│       │   ├── custom/                 # ~73 CUSTOM Vijilan modules — the actual application (see §7)
│       │   ├── ckeditor, date, media, webform, tb_megamenu, oauth, pathauto, etc.
│       │   └── aurum_cms/, nikadevs_cms/  # Vendor-delivered CMS/theme-builder modules bundled with Aurum
│       └── themes/
│           ├── aurum/                   # Main custom front-end theme (Bootstrap-based)
│           └── adminimal_theme/         # Admin UI theme
├── nodejs/                              # Standalone Express + Socket.IO dashboard push service
├── docker/
│   ├── drupal/Dockerfile, entrypoint.sh # PHP-FPM app container (composer install on boot)
│   └── nginx/default.conf
├── docker-compose.yml                   # portal-app (PHP-FPM) + portal-nginx, joins external `vijilan-shared` network
├── scripts/                              # Drupal core dev/ops scripts (run-tests.sh, DB dump scripts, cron helpers, drupal.sh CLI wrapper)
├── appspec.yml, install_dependencies.sh, start_server.sh, stop_server.sh   # AWS CodeDeploy lifecycle
├── authorize.php, cron.php, index.php, update.php, xmlrpc.php, install.php  # Drupal core entry points
└── composer.json
```

Most business logic lives under **`sites/all/modules/custom/pp_*`** — each feature area is its own Drupal module following the naming convention `pp_<feature>` (Partner Portal).

## 4. Running It Locally

1. Requires an external Docker network named `vijilan-shared` to already exist (shared with other local Vijilan stacks — `aurora.dev.msp.vijilantest.com` is an `extra_hosts` entry, implying integration with `aurora-report-builder`/`devstack` tooling).
2. `docker compose up` builds two containers:
   - `portal-app` — PHP 7.4-FPM (`docker/drupal/Dockerfile`); entrypoint runs `composer install` automatically if `vendor/` is missing, fixes permissions on `sites/default/files`.
   - `portal-nginx` — `nginx:alpine`, serves on host port **8088**, proxies to `portal-app`.
3. Copy `docker/settings.local.php.example` → `sites/default/settings.local.php` and adjust local values (DB connection override, `$base_url`, `$drupal_hash_salt`, env flags). The example wires the DB to a shared dev RDS MySQL instance and points `$conf['viji_url']` at a local `devmsp-backend` instance — confirming this app runs alongside devmsp-backend locally (per the `devstack` tooling).
4. No `.env` convention (unlike the Laravel repos) — configuration is via `settings.php`/`settings.local.php` PHP variables and Drupal's DB-stored `variable_get()` values (set through the admin UI, e.g. `/admin/config/people/keycloak`).

**Config variable NAMES referenced in code/settings (values not shown):**
- Database placeholders (`sites/default/database.php`): `DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_HOST`
- Drupal `$conf` overrides in `settings.php`: `viji_env`, `viji_url`, `is_vijilan`, `partner_id`, `site_mail`, `error_level`, plus Drupal's built-in fast-404 settings
- Keycloak SSO settings (DB-stored `variable_get()`, configurable at `/admin/config/people/keycloak`): `keycloak_auth_enabled`, `keycloak_auth_base_url`, `keycloak_auth_internal_url`, `keycloak_auth_realm`, `keycloak_auth_client_id`, `keycloak_auth_client_secret`, `keycloak_auth_button_text`, `keycloak_auth_backend_url`, `keycloak_auth_site_url`, `keycloak_auth_verify_ssl`, `keycloak_auth_webhook_secret`, `keycloak_urls`
- Other modules pull integration config via similarly-named `variable_get()` keys per third-party service (e.g. `google_workspace_base_url` inside `pp_ticket`'s "revamp" helpers).
- Production deploy (`install_dependencies.sh`) pulls all secrets from **AWS SSM Parameter Store** under path `/PORTAL/` and template-substitutes them into `settings.php`/`database.php` placeholder tokens (`{NAME}` syntax) at deploy time — no secrets committed to the repo.

## 5. Testing Setup

**No dedicated custom test suite** for the `pp_*` custom modules (no `.test` files, no PHPUnit test classes under `sites/all/modules/custom`, no root `phpunit.xml`). Testing infra present is entirely inherited from Drupal core:
- **SimpleTest** (`modules/simpletest`) — Drupal 7's built-in framework (extends `DrupalWebTestCase`), runnable via `scripts/run-tests.sh` or `drush test-run`, but only core/contrib test cases ship — no custom tests written against it.
- `phpunit/phpunit` 4.6.x is a Composer dependency needed by Drupal core's own test bootstrapping for that era — not evidence of an app-level PHPUnit suite.
- `test-soap.php` at repo root is an ad-hoc manual script for testing a ConnectWise SOAP web service, not part of an automated suite.
- Automated functional/API test coverage for this app lives externally — in `qa-use-case` and `api_test_crew` — and devmsp-backend's own `docs/legacy-parity.md` tracks feature parity against this Drupal app.

## 6. Coding Conventions / Guidelines

No `CONTRIBUTING.md`, `CLAUDE.md`, `.cursorrules`, or `AGENTS.md` (unlike `devmsp-backend`/`ai-soc-platform`). Documented conventions:
- Standard Drupal 7 module conventions: every custom feature is its own module under `sites/all/modules/custom/<name>`, named with a `pp_` prefix, each with `.info`, `.module`, typically an `inc/` subfolder holding one file per page-callback/business function (e.g. `pp_ticket_create_ticket__v2.inc`).
- A recurring **versioned function-file suffix convention**: many `.inc` files are split by consumer/version, e.g. `_functions__vijilan.inc` vs `_functions__partner.inc` (separate code paths for internal Vijilan/SOC staff views vs. MSP partner-facing views), and `__v2` suffixes marking newer implementations alongside older ones still in place.
- `scripts/code-clean.sh` exists (small cleanup script) but isn't a linter/formatter config.
- `.gitignore` excludes IDE artifacts (`.buildpath`, `.idea`, `.phpintel`), `vendor/`, `composer.lock`, `sftp.json`, `sites/default/files`.
- `.settings`/`.buildpath`/`.phpintel` files indicate the team historically used **Eclipse PDT** for PHP development.

## 7. Major Features / Modules (`sites/all/modules/custom/pp_*`)

- **Core partner/customer/user management:** `partner`, `pp_customer`, `pp_contact`, `pp_msp_user_manager`, `pp_partnership`, `sign_in`/`sign_out`, `subscription`, `pp_sign_up`, `pp_trial_restrictions`.
- **Tickets / SOC operations:** `pp_ticket` (core ticketing — by far the largest module, dozens of `.inc` files for list/view/bulk actions/escalation/attachments/notes/history split by `__vijilan`/`__partner`/`__v2` variants), `pp_soc_note`, `pp_soc_template`, `pp_communication_plan`, `pp_kickoff_meeting`, `pp_todolist`, `pp_issue`.
- **Assets / devices / monitoring:** `pp_asset`, `pp_asset_family`, `pp_asset_type`, `pp_asset_vendor`, `pp_asset_technology`, `pp_device`, `pp_endpoint`, `pp_contract_location`, `pp_monitoring_events`, `pp_collector`/`pp_cribl`.
- **Billing/commercial:** `pp_billing`, `pp_product`, `pp_opportunity`, `pp_referral_program`, `pp_quickbooks`.
- **Connectors/credentials/integrations:** `pp_connector`, `pp_credential`, `pp_api_settings`, `pp_vijilan_api`, `pp_vijilan_app`, `pp_o365`, `pp_hubspot`, `pp_zendesk`, `pp_autotask`, `pp_connectwise`, `pp_freshservice`, `pp_halo`, `pp_humio`/`pp_humio_beta`, `pp_siem_integrator` (FortiSIEM), `pp_accelops`, `pp_azure_beta`, `pp_mindmatrix`.
- **Reporting/dashboards:** `pp_dashboard`, `pp_report`, `pp_report_builder`, `pp_analytics`.
- **Security/auth:** `keycloak_auth` (see §8), `pp_mfa`.
- **Comms/branding/misc:** `pp_email_gateway`, `pp_white_labeling`, `pp_formal_announcement`, `pp_announce`, `pp_feedback`, `pp_library`, `pp_policy`.
- **Shared plumbing:** `pp_common` (incl. `pp_common_revamp_functions.inc` — helpers built to talk to the "revamp"/devmsp-backend side), `vijilan_services`, `vijilan_team`, `prospect`.

## 8. Authentication / SSO Approach

- Native Drupal user/password auth remains available (`user/login`), plus a custom **`keycloak_auth`** module adding **Keycloak SSO via OIDC (Authorization Code flow)** — the shared **Keycloak realm `myapp`** used across devmsp-backend/ai-soc-platform.
- Flow: `keycloak/login` redirects to Keycloak; `keycloak/callback` handles the OIDC callback and logs the user into their **existing** Drupal account (no auto-provisioning — consistent with devmsp-backend's `findOrCreateUser` requiring an existing user row).
- A "Login with SSO" button is injected onto the standard `user_login` form (`hook_form_alter`) only when SSO is enabled and `$base_url` is allow-listed in `keycloak_urls`.
- Exposes a webhook at **`api/v1/webhook/keycloak-logout`**, explicitly documented in code as called *by devmsp-backend* to clear Drupal sessions remotely — direct evidence of cross-app session/logout integration.
- Admin session-management UI at `admin/keycloak/sessions` lets admins view/force-logout active Keycloak sessions per user (JWT decoding via `firebase/php-jwt`).
- Config fields (admin form): Keycloak base URL, realm (code default placeholder `msp`; actual configured value is the shared `myapp` realm), client ID (example: `partner-portal`), client secret, verify-SSL flag, webhook secret — all stored as Drupal `variable_get()`/`variable_set()` (DB-backed), not a committed config file.
- Access control elsewhere uses a custom permission helper, `_pp_common_permission_user_has_role()`, gating admin-only pages by Drupal role rather than framework-level RBAC.

## 9. CI/CD Configuration

No GitHub Actions, GitLab CI, or Bitbucket Pipelines config found (only third-party vendored CI files buried inside bundled front-end libraries under `themes/aurum/*` — not this project's own CI).

**Deployment is AWS CodeDeploy-based:**
- `appspec.yml` — deploys to `/opt/portal`, ownership `nginx:nginx`, three lifecycle hooks: `AfterInstall` → `install_dependencies.sh`, `ApplicationStart` → `start_server.sh`, `ApplicationStop` → `stop_server.sh`.
- `install_dependencies.sh` — runs `composer update && composer install`, fixes permissions, pulls **all runtime secrets/config from AWS SSM Parameter Store** (`aws ssm get-parameters-by-path --path "/PORTAL/"`) and does in-place token substitution (`{PARAM_NAME}` → value) into `settings.php`/`database.php`.
- `start_server.sh`/`stop_server.sh` — restart/stop `nginx`.
- `deployment.xml`/`deployment.properties` — legacy Eclipse PDT deploy config, not active CI/CD.
- Local/dev containerization via `docker-compose.yml` + `docker/drupal/Dockerfile` (PHP 7.4-FPM) + `docker/nginx` — dev-only, distinct from the production CodeDeploy path.

## 10. Integration with Other Vijilan Projects

- **devmsp-backend (Laravel "Revamp"):**
  - **Shares the same MySQL database/schema** (`partner_portal`/`partner_portal_local`) — devmsp-backend reads/writes this Drupal app's tables directly as its "legacy Drupal DB," making it the modernization layer on top of partner-portal's existing data model (tracked feature-by-feature in devmsp-backend's `docs/legacy-parity.md`).
  - **Shared Keycloak SSO realm `myapp`** — partner-portal's `keycloak_auth` and devmsp-backend's `KeycloakController`/`KeycloakService` authenticate against the same realm; devmsp-backend calls partner-portal's `api/v1/webhook/keycloak-logout` to propagate logout.
  - `settings.local.php.example`'s `$conf['viji_url']` points at a local devmsp-backend instance, and helpers like `_pp_ticket_revamp_get_token_access()` / `pp_common_revamp_functions.inc` exist specifically to call devmsp-backend ("revamp") endpoints from within Drupal — partner-portal already partially calls into devmsp-backend for select functionality (e.g., Google Workspace actions), not purely a one-way migration.
- **ai-soc-platform (Praxis):** Same shared Keycloak realm allows a partner-portal-authenticated user to open Praxis pre-authenticated via devmsp-backend's Keycloak token exchange — partner-portal itself doesn't call Praxis directly; the bridge is via devmsp-backend.
- **aurora-report-builder:** `docker-compose.yml`'s `extra_hosts` entry for `aurora.dev.msp.vijilantest.com` and code files like `pp_analytics_aurora_page.inc`/`pp_analytics_aurora_functions.inc`/`pp_report_functions_aurora.inc` show partner-portal's reporting/analytics modules calling the Aurora reporting service directly.
- **cloud-connectors:** partner-portal's `pp_connector`/`pp_credential` modules manage connector/credential config on the partner-portal side; devmsp-backend is the authoritative credential store that `cloud-connectors` reads from — partner-portal is the legacy UI/data source being superseded in this domain too.
- **`vijilan_services`/`vijilan_team`** custom modules suggest internal service-layer glue specific to Vijilan's own SOC operations (distinct from partner-facing modules).
- **qa-use-case / api_test_crew:** per devmsp-backend's docs, this Drupal app (along with devmsp-backend) is a target under test for the QA/Newman/Postman automation suites living in those sibling repos.
- **Shared local dev network:** `docker-compose.yml` joins an external `vijilan-shared` Docker network, confirming this app runs alongside the other Vijilan stacks (devmsp-backend, aurora-report-builder, etc.) in a shared local devstack, consistent with `devstack.md`.
