# ai-soc-platform (Praxis)

## 1. What It Is

**Praxis** is Vijilan's next-generation **Agentic Security Operations Platform** — a multi-tenant SOC portal for MSSP/MDR/partner-managed and direct-customer operating models. It is positioned to **replace the legacy `devmsp-frontend`** (Next.js) and the Drupal-based `partner-portal`.

Tagline: **"Action, not alerts."**

Core capabilities:
- **No-code Agent Studio** — build/configure custom AI agents (system prompt, abilities, model config), run and version them.
- **DAG-based Workflow Engine** with an AI copilot that turns natural language into workflow graphs.
- **Autonomous incident-response pipeline** (LangGraph + Claude): triage → enrichment → investigation → decision → response (with human approval gate) → reporting.
- **Unified Case Management** with AI-generated summaries and timelines.
- **Governance/Abilities** — governed, per-tenant-overridable actions with impact levels.
- **Alert/detection ingestion pipeline (`ingestion_v2`)** — deterministic hot-path parsing to OCSF 1.4.0; cold-path LLM agents used only to generate/maintain parsers, never on live events.
- 24 integration adapters across EDR, Identity, ITSM, on-call, SIEM, threat intel, and communication tools.
- Report Builder (PDF/PPTX), compliance packs (SOC2/ISO27001/NIS2/DORA), persona-based dashboards (analyst/manager/CISO/partner/client/platform).

The top-level README's feature counts (17 adapters, ~32 frontend routes) reflect an earlier milestone; the codebase has grown well beyond that — treat README numbers as approximate/point-in-time.

## 2. Tech Stack

**Backend**
- Python 3.11 (container uses 3.13.4-slim; CI tests against 3.13)
- FastAPI + Pydantic v2 (`pydantic-settings`) + SQLAlchemy 2.0 + Alembic (migrations)
- PostgreSQL (psycopg 3), Redis (cache/session/queue), Celery + Beat (async/scheduled tasks)
- AI/agents: LangChain, LangChain-Anthropic, LangChain-OpenAI, LangGraph, LangSmith, `anthropic`/`openai` SDKs (provider configurable: Claude/OpenAI/Gemini)
- Reporting: WeasyPrint (HTML→PDF), python-pptx
- Auth: PyJWT, bcrypt, Authlib (OIDC), pyotp (MFA/TOTP)
- Storage: boto3/S3 (`moto` mock for tests), local filesystem fallback
- Testing: pytest, pytest-asyncio, pytest-xdist, pytest-cov, freezegun

**Frontend**
- Next.js 14 (App Router), React 18, TypeScript
- Ant Design 5, custom "Praxis OS" design system (Operator Dark / Briefing Light themes)
- `@xyflow/react` (workflow canvas), Cytoscape + `cytoscape-fcose`, `dagre`, `recharts`, `react-globe.gl`, `three`
- Monaco editor for code/prompt editing
- State: Zustand
- Testing: Vitest + Testing Library (unit), Playwright + axe-core (e2e/accessibility), Lighthouse CI

**Infra / Build**
- Docker Compose (base/override/local-override/prod/aws/k8s-parity variants)
- Helm chart skeleton under `deploy/k8s/` (non-functional today, for a future k8s migration)
- AWS CodeDeploy (`appspec.yml` + `scripts/*.sh`) for EC2 deploys; images pushed to ECR
- Nginx reverse proxy
- Pre-commit: Ruff (lint/format), detect-private-key, large-file check, custom Bitbucket-pipelines linter

## 3. Directory Structure

```
ai-soc-platform/
├── backend/app/
│   ├── api/routes/        # ~100 route modules
│   ├── agents/            # LangGraph pipeline: graph.py, nodes/, tools/, state.py, micro_agent.py, workflow_executor.py
│   ├── ingestion/         # legacy normalizer/dedup/registry
│   ├── ingestion_v2/      # hot/cold-path pipeline, OCSF mapping, connectors, parser DSL, poller, DLQ
│   ├── integrations/      # base.py, registry.py, adapters/ (one per provider)
│   ├── core/              # config.py (env vars), security.py (JWT/bcrypt)
│   ├── models/            # SQLAlchemy ORM
│   ├── schemas/           # Pydantic request/response models
│   ├── services/          # auth, rbac, audit, notification, portal_client.py / portal_auth_client.py
│   ├── workers/           # Celery tasks
│   └── main.py
├── backend/tests/          # 176 pytest files
├── frontend/
│   ├── app/                # Next.js routes: login, incidents, cases, agent-studio, workflows, dashboard/*, admin/*, ...
│   ├── components/         # AppShell, AuthGuard, agents/, cases/, workflow/, dashboard/, portal-bridge widgets
│   ├── lib/                # api.ts, ThemeContext.tsx, userTier.ts, auth.ts
│   ├── __tests__/          # Vitest unit tests (36 files)
│   └── e2e/                # Playwright specs (5 files) + auth storage states
├── docs/                   # architecture, RBAC, ingestion, security, deployment, dashboards, bug risk register
├── deploy/k8s/             # Helm chart skeleton (future)
├── docker-compose*.yml
├── appspec.yml             # AWS CodeDeploy hooks
├── bitbucket-pipelines.yml # CI/CD
├── nginx/
├── scripts/
├── AGENTS.md               # authoritative Portal-integration guide (this repo's "CLAUDE.md")
└── .claude/                # repo-specific Claude Code agents/skills (pm-gate, dev-remediator, qa-tester)
```

Key docs worth reading: `architecture.md`, `backend_architecture.md`, `frontend_architecture.md`, `database_design.md`, `rbac_and_tenant_hierarchy.md`, `login_sso.md`, `security_architecture.md`, `INGESTION_PIPELINE.md`, `api_reference.md`, `deployment_runbook.md`, `observability.md`, `bug_risk_register.md`, `dashboard_personas.md`.

## 4. Running It Locally

```bash
cp .env.example .env          # edit with secrets
docker compose up --build
docker compose exec backend alembic upgrade head
docker compose exec backend python -m app.scripts.seed_demo   # optional demo data
```
- Frontend: `http://localhost:3000` · Backend: `http://localhost:8000` (Swagger `/docs`) · Health: `/health/live`, `/health/ready`.
- An optional **k8s-parity** compose overlay splits services (api/worker/beat/migrate-job) to mirror a future k8s topology.
- Per `AGENTS.md`, actual local dev commonly runs frontend on `:13000` / backend on `:18000` via `docker-compose.yml` + `docker-compose.override.yml` + `docker-compose.local.override.yml`, with Postgres on host port `5434` and a LocalStack SQS mirror on `4566` — check which compose files are in play before assuming ports 3000/8000.

**Env vars (names only):**
- Core: `APP_ENV`, `DATABASE_URL`, `REDIS_URL`, `CELERY_BROKER_URL`, `CELERY_RESULT_BACKEND`, `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`
- Auth/security: `JWT_SECRET`, `JWT_ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `DEFAULT_ADMIN_EMAIL`, `DEFAULT_ADMIN_PASSWORD`, `INTEGRATION_ENCRYPTION_KEY`, `WEBHOOK_SECRET`
- CORS: `CORS_ORIGINS`, `FRONTEND_ORIGIN`
- OIDC/SSO: `OIDC_ENABLED`, `OIDC_CLIENT_ID`, `OIDC_CLIENT_SECRET`, `OIDC_DISCOVERY_URL`, `OIDC_REDIRECT_URI`, `OIDC_INTERNAL_BASE`, `NEXT_PUBLIC_OIDC_ENABLED`
- LLM: `LLM_PROVIDER`, `CLAUDE_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`, `LANGSMITH_API_KEY`, `LANGSMITH_PROJECT`, `LANGSMITH_ENDPOINT`
- Agent/workflow tuning: `AGENT_DRY_RUN`, `AGENT_AUTO_EXECUTE_THRESHOLD`, `AGENT_MAX_CONCURRENT_RUNS`, `AGENT_DEFAULT_TIMEOUT_SECONDS`, `AGENT_TOKEN_BUDGET_PER_RUN`, `WORKFLOW_MAX_CONCURRENT_RUNS`, `WORKFLOW_DEFAULT_TIMEOUT_SECONDS`, `WORKFLOW_APPROVAL_TIMEOUT_HOURS`, `SLA_CHECK_INTERVAL_MINUTES`
- Vijilan Portal bridge: `PORTAL_BASE_URL`, `PORTAL_CLIENT_ID`, `PORTAL_CLIENT_SECRET`, `PORTAL_TOKEN_TTL_SECONDS`, `PORTAL_HTTP_TIMEOUT`, `VIJILAN_AI_URL`, `VIJILAN_API_KEY`
- Integration adapters (all optional; dry-run without them): `VIRUSTOTAL_API_KEY`, `ABUSEIPDB_API_KEY`, `SHODAN_API_KEY`, `SLACK_BOT_TOKEN`, `SLACK_WEBHOOK_URL`, `TEAMS_WEBHOOK_URL`, `JIRA_URL`/`JIRA_EMAIL`/`JIRA_API_TOKEN`/`JIRA_PROJECT_KEY`, `SERVICENOW_URL`/`SERVICENOW_USERNAME`/`SERVICENOW_PASSWORD`, `PAGERDUTY_ROUTING_KEY`/`PAGERDUTY_API_KEY`, `OPSGENIE_API_KEY`, `SENTINELONE_URL`/`SENTINELONE_API_TOKEN`, `ENTRA_TENANT_ID`/`ENTRA_CLIENT_ID`/`ENTRA_CLIENT_SECRET`, `M365_TENANT_ID`/`M365_CLIENT_ID`/`M365_CLIENT_SECRET`, `ELASTIC_URL`/`ELASTIC_API_KEY`/`ELASTIC_USERNAME`/`ELASTIC_PASSWORD`, `MISP_URL`/`MISP_API_KEY`, `CROWDSTRIKE_CLIENT_ID`/`CROWDSTRIKE_CLIENT_SECRET`, `OKTA_DOMAIN`/`OKTA_API_TOKEN`
- Storage/cloud: `STORAGE_BACKEND`, `STORAGE_S3_BUCKET`, `STORAGE_S3_ENDPOINT`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`
- Email: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_ADDRESS`
- Misc: `LOG_LEVEL`, `SHUTDOWN_GRACE_SECONDS`, `FLEET_INTEL_ENABLED`, `FLEET_INTEL_K_ANONYMITY`, `FLEET_INTEL_CONFIDENCE_FLOOR`, `INGESTION_V2_ENABLED`

Providers with no credentials configured degrade gracefully into **dry-run** mode; `AGENT_DRY_RUN=true` is the default.

## 5. Testing Setup

- **Backend**: pytest (176 files under `backend/tests/`, plus `ingestion_v2` subfolder). Dedicated Postgres schema per xdist worker (`conftest.py`), truncated between tests — `pytest -n auto --dist loadscope` parallelizes safely. Run via `docker compose exec backend pytest -v`. `moto` mocks S3; `freezegun` for time-dependent tests.
- **Frontend unit**: Vitest + Testing Library, jsdom (`vitest.config.ts`), 36 files under `frontend/__tests__/`. Run: `npm run test`.
- **Frontend e2e**: Playwright (`frontend/e2e/`, 5 specs), models a "9am demo" flow with two personas (analyst vs MSSP platform admin) via saved auth storage states. Accessibility via `@axe-core/playwright`. Run: `npm run e2e`.
- **Performance**: Lighthouse CI (`npm run lighthouse`).
- **CI gate**: runs only on Bitbucket **pull requests** (backend pytest + frontend vitest + SAST/secret/vuln scanners), not on branch build/deploy pipelines.

## 6. Coding Conventions / Guidelines

- **`AGENTS.md`** (this repo's "CLAUDE.md") is the authoritative guide for Portal integration — see §9.
- `.pre-commit-config.yaml`: Ruff (`--select E,F,W`, `--ignore E501`) + Ruff format; `detect-private-key`; large-file guard (500KB); merge-conflict/whitespace checks; a custom `check-bitbucket-pipelines` schema validator + `scripts/lint_bitbucket_pipelines.py` (enforces all `script:` items are strings).
- `.claude/agents/`: repo-specific subagents — `pm-gate.md`, `dev-remediator.md`, `qa-tester.md` — plus a `qa-remediation-sweep` skill.
- No `.cursorrules` or separate `CONTRIBUTING.md`. No standalone `.eslintrc` for frontend (relies on Next.js/TS defaults).
- Security checklist in README: JWT/HS256 signing; only `/health` and `/auth/login` public; RBAC via `user_has_permission` with deny short-circuit; tenant-scoped queries; OIDC single-use state; login rate limiting; security headers; `/metrics` restricted to platform admins; no secrets in logs; dry-run-by-default agent actions.
- Explicit anti-patterns in `AGENTS.md`: never connect Praxis directly to the Portal DB; never hardcode roles; always forward `_user_kwargs`; never force-push to main.

## 7. API / Major Modules

~100 route modules under `backend/app/api/routes/`, grouped by area:

- **Auth**: `/api/v1/auth/login` (hybrid local + Portal fallback), `/auth/me`, `/auth/oidc/login` + `/oidc/callback` (Keycloak SSO), `/auth/change-password`, MFA.
- **Core SOC objects**: `incidents`, `cases` (+ timeline/comments/escalation/replay/governance/tasks), `playbooks`, `approvals`, `entities`/`entity_enrichment`, `correlations`, `watchlist`, `suppression`, `evidence`, `blast_radius`.
- **AI/Agents**: `agent_studio` (+ versions), `agent_control_plane`, `agents`, `micro_agent`, `debates`, `learning`, `memories`, `calibration`, `ai_budget`/`ai_cost`.
- **Workflows**: `workflows` (definitions/runs/copilot/validate/duplicate/resume/cancel).
- **Ingestion**: `ingestion_sources`, `ingestion_dlq`, `ingestion_monitor`, `webhooks`/`webhooks_v2`, `detection_rules`, `detection_sandbox`, `parsers`.
- **Dashboards/Reporting**: `dashboard`, `mission_control`, `reports`, `compliance`/`compliance_packs`, `soc_performance`, `sla`, `customer_health`.
- **Governance/Admin**: `roles`, `users`, `tenants`, `branding`, `system_settings`, `api_keys`/`platform_api_keys`, `service_accounts`, `provisioning`, `onboarding`/`onboarding_v2`, `invitations`, `audit`, `admin_metrics`, `admin_case_pipeline`.
- **Integrations catalog**: `integrations`, `integration_health`, `oauth`, `threat_intel`, `mitre`, `hunting_campaigns`, `hunt_schedules`.
- **Vijilan Portal bridge** (`portal_*` modules — see §9): `portal_tickets`, `portal_assets`/`portal_asset_items`, `portal_cribl`, `portal_reports`, `portal_companies`, `portal_devices`, `portal_credentials`, `portal_connectors`, `portal_integrators`, `portal_exceptions`, `portal_detection_use_cases`, `portal_communication_plans`, `portal_soc_templates`, `portal_todolists`, `portal_billing`, `portal_api_settings`.
- **Other**: `mssp` (rollup views), `fleet_intel` (cross-tenant threat-intel federation), `external_escalation`, `case_escalation`/`incident_escalation`, `notifications`, `feedback`, `observability`, `chat`, `queue`, `events`.

**AI agent pipeline** (`backend/app/agents/`): LangGraph `StateGraph` — triage → enrichment → investigation → decision → response/awaiting-approval → reporting. Tools include VirusTotal/AbuseIPDB/Shodan/Elastic lookups, MITRE ATT&CK lookup, deterministic risk scoring, DB-backed incident/approval tools.

**Integration adapters** (`backend/app/integrations/adapters/`): 17+ live provider adapters (CrowdStrike, SentinelOne, Microsoft Defender, Okta, Entra ID, M365, Jira SM, ServiceNow, PagerDuty, OpsGenie, Slack, Teams, Elastic, VirusTotal, Shodan, MISP, AbuseIPDB), all falling back to dry-run without credentials. Live catalog: `GET /api/v1/integrations/catalog`.

**Ingestion pipeline v2**: deterministic hot path (webhook/poll/replay → tenant_context → fingerprint → parser_lookup → runtime_parse → ocsf_validate → case_decision) normalizing to OCSF 1.4.0. LLM-driven cold path (schema discovery, parser generation, OCSF mapping, test generation, validation, repair) used only to build/maintain parsers offline — never on a live event. Pull-mode connectors implemented: Sentinel, Splunk.

## 8. CI/CD Configuration

- **`bitbucket-pipelines.yml`** (not GitHub Actions):
  - **PR gate**: parallel backend pytest (Postgres/Redis service containers, xdist) + frontend Vitest + security scan (gitleaks, Semgrep baseline-diff, Trivy report-only).
  - **Branch pipelines**: `develop` → build/push images to ECR, auto-deploy to Dev via CodeDeploy; `homolog` → build/push only (no staging infra yet); `main` → build/push only (production deploy is future work, manually gated).
  - Frontend built natively with Node 20 (not in Docker, to avoid OOM), then packaged via `frontend/Dockerfile.ci`.
- **`appspec.yml`**: AWS CodeDeploy lifecycle hooks driving `scripts/{stop_server,clean_destination,install_dependencies,start_server,validate_service}.sh` on EC2.
- **Dockerfiles**: `backend/Dockerfile` (Python 3.13-slim + WeasyPrint deps), `frontend/Dockerfile` (dev), `frontend/Dockerfile.ci`.
- **`deploy/k8s/`**: versioned but non-functional Helm chart skeleton (api/worker/beat/migrate-job, HPA, ingress, network policy, service monitor) for a future k8s migration; `docker-compose.k8s-parity.yml` mirrors it locally today.

## 9. Integration with Other Vijilan Projects

Praxis is explicitly **not standalone** — `AGENTS.md` documents deep, deliberate integration with the legacy stack:

- **devmsp-backend ("Vijilan Portal", Laravel 12) is the system of record.** Fundamental rule: *"Praxis NEVER writes directly to a Portal database."* Every mutation touching issues, assets, Cribl config, reports, or users goes through devmsp-backend's HTTP bridge. Praxis's own Postgres DB holds only Praxis-native entities (local users, playbooks, workflows, watchlists, correlations, dashboards).
  - Bridge: `backend/app/services/portal_client.py` / `portal_auth_client.py`. Auth is OAuth2 client-credentials (`POST /api/v1/praxis/auth/token`); the resulting bearer JWT is cached in Redis (`PORTAL_TOKEN_TTL_SECONDS`) so multiple Praxis replicas share one token.
  - Every proxied call forwards both a user-scoped Portal JWT (`user_jwt`) and a service-account fallback header (`X-Praxis-Acting-Vijilan-User-Id`) so devmsp's tenant-scope resolver can apply `partner_id`/`company_id` filtering — defense-in-depth, not just convenience.
  - Bridged feature areas: Tickets, Cribl, Assets, Reports, Auth (login-direct + password change) — exposed on frontend as `/tickets`, `/cribl/*`, `/assets/*`, `/reports/catalog/*`.
  - Two separate authorization domains are maintained deliberately ("Vijilan and Praxis are separate companies; the API is the only seam"): native Praxis SOC permissions vs. Vijilan-SIEM data behind `/api/v1/portal/*`, which require a real `vijilan_user_id` and fail closed even for Praxis platform admins.
- **Keycloak SSO**: Praxis is a first-class OIDC client of the **same Keycloak realm (`myapp`) as partner-portal**, enabling silent SSO. The exchange still round-trips through devmsp-backend's `/api/v1/auth/keycloak/exchange` to get canonical Vijilan identity/roles.
- **Replaces devmsp-frontend and (Drupal) partner-portal** — Praxis migrates their screens (tickets, assets, Cribl, reports) over time behind the Portal bridge.
- **Aurora (aurora-report-builder)**: Praxis's "Assets → discover" action calls into Aurora (requires explicit `{"confirmed": true}` because "it calls Aurora and writes many rows").
- `VIJILAN_AI_URL` / `VIJILAN_API_KEY` env vars imply a further external Vijilan AI/service call point — exact consumer not confirmed, worth a follow-up with the backend team.
- No direct code references were found to `cloud-connectors`, `vijilan-jobs`, `api_test_crew`, or `qa-use-case` — the ingestion pipeline's webhook/pull-connector model (Sentinel, Splunk, generic webhook ingest) is the most likely landing point for anything those projects feed into, but that link is inferred, not confirmed in-code.

**Note:** `AGENTS.md` documents seeded local test-user accounts (dev-only) for exercising the hybrid-login/Portal-bridge flow. Their actual values are intentionally not repeated here — consult `AGENTS.md` directly in a local checkout if needed for testing.
