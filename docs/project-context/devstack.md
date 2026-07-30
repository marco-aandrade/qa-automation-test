# devstack

## 1. What It Is

A **local dev-environment orchestration toolkit** (not a service itself). It spins up the full local stack needed to run **devmsp-backend** (Laravel) together with **ai-soc-platform** ("Praxis" — frontend + FastAPI proxy), plus their databases and supporting infra. It's shell-script based — no docker-compose file of its own; it drives the compose files that live inside `devmsp-backend` and `ai-soc-platform`, plus a few manually-run containers.

It also owns local **DB dump/restore** tooling so a new machine can bootstrap with realistic seeded data.

**Contains real dev secrets and DB dumps** — per its README, must never be committed to a repo or shared insecurely.

## 2. Tech Stack / Tooling

- Bash scripts (`bootstrap.sh`, `start-stack.sh`, `stop-stack.sh`, `dump-dbs.sh`) — no compose file at this level.
- Docker + Docker Compose v2 (required).
- Drives compose stacks defined in sibling repos:
  - `devmsp-backend` — Laravel app, Nginx, MySQL, Redis.
  - `ai-soc-platform` — three combined compose files (`docker-compose.yml` + `.override.yml` + `.local.override.yml`) for Postgres, Redis, FastAPI backend, worker/beat, Next.js frontend.
- Manually `docker run` containers (outside any compose project): two extra Postgres instances and LocalStack.
- **LocalStack** (S3 + SQS emulation, `localstack/localstack:3.5`).
- **Mailpit** (local SMTP/mail testing).
- MySQL and multiple Postgres versions (16/17/18).

## 3. Directory Structure

```
devstack/
├── .gitignore              # ignores env/, dumps/, *.sql, *.sql.gz
├── README.md
├── bootstrap.sh             # first-time full setup (creates containers, restores dumps)
├── start-stack.sh           # day-to-day idempotent start (docker start, not compose up)
├── stop-stack.sh            # stop stack ([--all] also stops shared DBs)
├── dump-dbs.sh              # re-dumps all DBs to dumps/
├── dumps/                   # DB snapshots (gitignored)
│   ├── mysql_partner_portal_local_<timestamp>.sql.gz
│   ├── pg_aurora_local_<timestamp>.sql.gz
│   ├── pg_portal_commercial_<timestamp>.sql.gz
│   └── pg_praxis_<timestamp>.sql.gz
└── env/                     # .env templates (gitignored)
    ├── devmsp.env            # copied to devmsp-backend/.env by bootstrap
    └── aisoc.env              # copied to ai-soc-platform/.env by bootstrap
```

## 4. How to Use It

**Fresh-machine setup:**
1. Ensure Docker + Docker Compose v2 installed.
2. Clone `ai-soc-platform` and `devmsp-backend` alongside `devstack`. Expected default layout is `vijilan/ai-soc-platform`, `vijilan/backendrevamp/devmsp-backend`, `vijilan/devstack` — override with `DEVMSP_DIR=...` / `AISOC_DIR=...` if the layout differs. **On this machine**, `devmsp-backend` sits directly at `/home/marcoaandrade/projetos/devmsp-backend` (not under a `backendrevamp/` subfolder), so `DEVMSP_DIR` must be set explicitly here.
3. `cd devstack && ./bootstrap.sh` — copies `.env` files into the two repos (skips if already present), brings up devmsp-backend via compose, manually runs the two extra Postgres containers + LocalStack, waits for DBs, restores all four DB dumps, brings up ai-soc-platform (DB first, then app), seeds the LocalStack bucket/queue, reloads nginx, runs health checks.

**Day to day:**
- `./start-stack.sh` — starts existing containers in dependency order (`docker start`, deliberately not `compose up`, to avoid network-recreation conflicts on a shared docker network used by multiple projects).
- `./stop-stack.sh` — stops app containers; shared DBs stay running unless `--all` is passed.
- `./dump-dbs.sh` — re-dumps all four DBs into `dumps/` with restore command examples printed at the end.

**Resulting URLs:**

| Service | URL |
|---|---|
| devmsp-backend API | http://localhost:8000 |
| Praxis proxy (FastAPI) | http://localhost:18000 (`/docs`) |
| Praxis frontend | http://localhost:13000 |
| Mailpit | http://localhost:8025 |

**Env vars (names only — templates in `env/devmsp.env` and `env/aisoc.env`; real values are gitignored dev secrets, not reproduced here):**

*devmsp.env (Laravel/devmsp-backend):* `APP_ENV`, `APP_DEBUG`, `APP_KEY`, `APP_NAME`, `APP_URL`, `APP_FRONTEND_URL`, `FRONTEND_URL`, `DB_CONNECTION`/`DB_HOST`/`DB_PORT`/`DB_DATABASE`/`DB_USERNAME`/`DB_PASSWORD`, `DB_AURORA_*`, `DB_PORTAL_*`, `AURORA_URL`/`AURORA_USER`/`AURORA_PASS`, `PP_URL`, `REDIS_HOST`/`PORT`/`PASSWORD`, `CACHE_DRIVER`, `SESSION_DRIVER`/`SESSION_LIFETIME`, `QUEUE_CONNECTION`, `BROADCAST_DRIVER`, `LOG_CHANNEL`/`LOG_LEVEL`/`LOG_DEPRECATIONS_CHANNEL`, `JWT_SECRET`, `SALT`, `SALT_SIEM`, `WEBHOOK_SECRET`, `KEYCLOAK_*` (ADMIN, ADMIN_PASSWORD, BASE_URL, CLIENT_ID, CLIENT_SECRET, CREATE_MISSING_USERS, DB_PASSWORD, ENABLE_SSO, HOSTNAME, INTERNAL_URL, MFA_ENABLED, MFA_REQUIRED_ACTIONS, PUBLIC_URL, REALM, REALM_PUBLIC_KEY, REDIRECT_URI, SYNC_ROLES_ON_LOGIN, TOKEN_CACHE_TTL, VERIFY_TOKEN_SIGNATURE), `MAIL_*`, `PUSHER_*`/`MIX_PUSHER_*`, `AWS_*`, `S3_*`, `FILESYSTEM_CLOUD`/`FILESYSTEM_DRIVER`, `PRAXIS_SQS_*`, `PRAXIS_EVENT_SOURCE`, `CRIBL_*`, `LOGSCALE_*`, `OTEL_*`/`OPENTELEMETRY_ENABLED`, `STRIPE_*`, `SHAREFILE_ID`/`SECRET`/`REDIRECT`, `BASIC_AUTH_USERNAME`/`PASSWORD`, `SWAGGER_VERSION`, `THREAT_SENSOR_URL_DOWNLOAD`, `TEST_CONTAINMENT_O365_*`.

*aisoc.env (ai-soc-platform/Praxis):* `APP_ENV`, `DATABASE_URL`, `REDIS_URL`, `CELERY_BROKER_URL`/`CELERY_RESULT_BACKEND`, `JWT_SECRET`/`JWT_ALGORITHM`/`ACCESS_TOKEN_EXPIRE_MINUTES`, `WEBHOOK_SECRET`, `CORS_ORIGINS`, `FRONTEND_ORIGIN`, `DEFAULT_ADMIN_EMAIL`/`DEFAULT_ADMIN_PASSWORD`, `INTEGRATION_ENCRYPTION_KEY`, `OIDC_*`, `PORTAL_*` (BASE_URL/CLIENT_ID/CLIENT_SECRET/TOKEN_TTL_SECONDS), `ENTRA_*`, `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY`/`AWS_REGION`, `LOG_LEVEL`, `SMTP_*`, `CLAUDE_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `LANGSMITH_*`, `AGENT_*`, `WORKFLOW_*`, `SLA_CHECK_INTERVAL_MINUTES`, plus third-party integration keys (`ABUSEIPDB_API_KEY`, `VIRUSTOTAL_API_KEY`, `SHODAN_API_KEY`, `MISP_API_KEY`/`MISP_URL`, `SENTINELONE_API_TOKEN`/`SENTINELONE_URL`, `SERVICENOW_URL`/`USERNAME`/`PASSWORD`, `JIRA_URL`/`EMAIL`/`API_TOKEN`/`PROJECT_KEY`, `OPSGENIE_API_KEY`, `PAGERDUTY_API_KEY`/`ROUTING_KEY`, `SLACK_BOT_TOKEN`/`SLACK_WEBHOOK_URL`, `TEAMS_WEBHOOK_URL`, `ELASTIC_URL`/`USERNAME`/`PASSWORD`/`API_KEY`).

## 5. Other Vijilan Projects/Services Referenced

- **devmsp-backend** (Laravel, "devmsp core") — expected at `backendrevamp/devmsp-backend` relative to a `vijilan/` parent (differs from this machine's flat layout). Runs on branch `feature/portal-integration` per README note. API on `:8000` via `msp-cloud-nginx`, backed by `msp-mysql` and `msp-redis` on shared network `devmsp-backend_msp-project-network`.
- **ai-soc-platform** ("Praxis") — frontend (Next.js, `:13000`) + FastAPI proxy (`:18000`, `/docs`), worker, beat, own Postgres (`:15432`) and Redis, network `ai-soc-platform_default`. Frontend is a baked production build (`next start`) with `NEXT_PUBLIC_API_BASE_URL` set at build time via `docker-compose.local.override.yml`.
- **partner-portal** — referenced via the `portal_commercial` Postgres DB (commercial portal invoices/subscriptions, `portal-pg-local`, `:5432`) and `DB_PORTAL_*`/`PORTAL_*` env vars (`PP_URL`, `PORTAL_BASE_URL`, `PORTAL_CLIENT_ID/SECRET`) used from both devmsp-backend and ai-soc-platform.
- **aurora-report-builder** — implied by the `aurora_local` DB (tickets/issues/notes/scope/team) on `praxis-pg-local` (`:5434`), referenced via `AURORA_URL/AURORA_USER/AURORA_PASS` and `DB_AURORA_*` vars.
- **Keycloak** — confirmed shared SSO: `KEYCLOAK_REALM=myapp` in `devmsp.env`, along with the full `KEYCLOAK_*` var set — confirms the shared realm `myapp` used for cross-project SSO between devmsp-backend/ai-soc-platform/partner-portal.
- **Third-party/adjacent integrations** referenced only via env vars (not orchestrated containers): Cribl, LogScale/Humio, Stripe, ShareFile, AbuseIPDB, VirusTotal, Shodan, MISP, SentinelOne, ServiceNow, Jira, Opsgenie, PagerDuty, Slack, Teams, Elastic, Entra ID, Anthropic/OpenAI/Gemini/LangSmith (agent/LLM tooling in ai-soc-platform).

## 6. Documented Conventions / Rules

- **Never commit `env/` or `dumps/`** — contains real secrets and full DB copies; hand off "securely" only.
- **`SALT` must match** the value used when the dumps were encrypted (JWE credential storage) — swapping `devmsp.env`'s `SALT` breaks existing stored credentials (manifests as a "clean" 422 on validate, not an obvious error).
- **Frontend has no hot reload** — `ai-soc-platform/frontend` runs `next start` on a baked build; after editing frontend code you must rebuild with **all three** compose files or `NEXT_PUBLIC_API_BASE_URL` falls back to `:8000` and pages 404.
- **Backend (PHP) is live** — OPcache `validate_timestamps=On`, code edits apply immediately; only `.env` changes require `docker restart msp-cloud-app`.
- **Proxy (FastAPI)** needs a container restart (`ai-soc-platform-backend-1`) for new routes to take effect.
- **Use `docker start`, not `docker compose up`, for day-to-day** — the shared network `devmsp-backend_msp-project-network` is used by multiple local projects on this machine, and `compose up` fails to recreate it ("active endpoints"); machine-specific caveat, not an issue on a clean machine.
- **LocalStack is ephemeral** — no persistence; its S3 bucket (`partner-portal-dev--issue-attachments`) and SQS queue (`praxis-ticket-events`) are re-seeded on every `bootstrap.sh`/`start-stack.sh` run.
- **DB restore ordering matters** — the Praxis Postgres app DB dump is restored before the backend runs migrations/Alembic (dump is already at head, so migration is a no-op).
- **`stop-stack.sh` leaves shared DBs running by default** (other projects may depend on them); pass `--all` to stop them too.
