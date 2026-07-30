# Praxis — Gherkin Test Scenarios

This directory contains BDD-style Gherkin `.feature` files describing the expected behaviour of the Praxis AI SOC Platform.

## Feature files

| File | Domain |
|---|---|
| `features/authentication.feature` | Login (local, Portal bridge, OIDC/Keycloak), MFA, session management |
| `features/rbac_and_tenant_scope.feature` | Tier classification, portal-bridge guards, tenant path RBAC |
| `features/tickets.feature` | Ticket management via Vijilan-SIEM Portal bridge |
| `features/cases.feature` | Native Praxis case management (Cinema investigation UI) |
| `features/detections.feature` | Detection triage, actions, suppression, detection rules |
| `features/approvals_and_actions.feature` | Approval workflow, blast-radius, bulk decisions, action execution |
| `features/workflows.feature` | No-code workflow builder, templates, runs, fixtures |
| `features/agent_studio.feature` | Agent builder, versioning, A/B testing, runs |
| `features/assets_and_devices.feature` | Asset inventory, discovery, import, devices |
| `features/connectors_and_credentials.feature` | Portal connectors, credential vault, Praxis integrations |
| `features/reports.feature` | Report builder, catalog, scheduling, tile canvas |
| `features/admin.feature` | IAM, autonomy, SLA, parsers, ingestion, branding, MSSP, audit |
| `features/dashboard.feature` | Dashboard customization, Mission Control, customer health |
| `features/compliance_and_evidence.feature` | Compliance packs, framework mapping, evidence, MITRE coverage |
| `features/hunting_and_threat_intel.feature` | Threat hunting campaigns, schedules, intel feeds, watchlist |
| `features/onboarding_and_portal.feature` | Partner/customer onboarding, public portal, companies, billing |
| `features/cribl_and_ingestion.feature` | Cribl workspaces/packs, DUC library, ingestion sources, DLQ |
| `features/abilities_and_playbooks.feature` | Ability library, risk levels, playbook templates |
| `features/security_hardening.feature` | Encryption, audit chain, soft-delete, idempotency, tenant isolation |

## Key business rules encoded

- **Portal bridge rule**: Praxis never writes directly to the Portal DB — all mutations go through devmsp-backend HTTP API.
- **RBAC tiers**: `vijilan` > `partner` > `customer` > `none`. Classification mirrors `PraxisTenantScope` PHP trait and `classifyTier()` in `frontend/lib/userTier.ts`.
- **Portal auth guard**: `require_vijilan_user` — Praxis-only `is_platform_admin` receives 403 on portal-bridge routes.
- **Tenant scope**: Portal enforces `WHERE partner_id` (partner tier) and `WHERE partner_id AND company_id` (customer tier) via Eloquent global scope. `none` tier maps to `WHERE 1=0`.
- **Action policy**: `execute | approval_required | recommend_only | blocked` based on impact level × tenant policy tier.
- **Connector edits**: only the credential is swapped; connector type and config are not modified.
- **Cribl protection**: `templateMSP01` must never be mutated directly.
- **Audit log**: SHA-256 hash chain — tamper-evident.
- **Soft-delete**: Cases, incidents, and users use `deleted_at` for recovery support.

## Running these scenarios

These `.feature` files are framework-agnostic Gherkin. They can be wired to:

- **Backend**: pytest-bdd (Python) against the FastAPI app in `backend/`
- **Frontend E2E**: Playwright with cucumber-js or playwright-bdd against the Next.js app in `frontend/`

Step definitions and fixtures should be added alongside the feature files once a runner is chosen.
