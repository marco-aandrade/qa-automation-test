# QA Analysis — Praxis x Portal

## Overview

The company is splitting into **two entities**:

- **Vijilan** — services company (no IP).
- **Praxis (with Aurora)** — product company (cybersecurity platform).

The architecture will be **fully decoupled**:

- Communication **via versioned API only** (no shared database).

---

## How It Works — Praxis x Portal

### Praxis

- Discovers and monitors all assets (users, endpoints, ingestion, etc.).
- Is the **operational source of truth**.
- Only measures usage — **has no knowledge of pricing**.

### Portal (Vijilan)

- Receives usage data from Praxis.
- Applies contracts, pricing, and generates billing.
- Is the **commercial source of truth**.

### Reconciliation

Differences between actual usage and contracted usage are expected and useful:

> Example: 247 users monitored vs. 200 contracted → 47 unbilled.

Used for:

- Billing control
- Upsell opportunities

---

## Strategic Objective

- Make Praxis sellable as a platform to other MSSPs.
- Fully separate:
  - Measurement (Praxis)
  - Pricing (Portal)

---

## QA Validation Checklist

### 1. Boundary and API Contract

- [ ] Validate that there is NO direct access between Portal and the Praxis database
- [ ] Ensure all communication occurs via versioned API
- [ ] Validate API versioning (breaking vs. non-breaking)
- [ ] Validate endpoint schema and contract

### 2. Source of Truth

- [ ] Ensure Praxis is the sole source of inventory data
- [ ] Portal must not recalculate or attempt to discover assets
- [ ] Validate consistency between data displayed in Portal and data returned by the API

### 3. Metering (Praxis)

- [ ] Validate correct calculation of:
  - Monitored users
  - Endpoints
  - Firewalls
  - Ingestion (GB/day)
- [ ] Validate data update frequency
- [ ] Validate data temporal integrity (history)

### 4. Billing (Portal)

- [ ] Validate correct application of:
  - Per-unit pricing
  - Tiers
  - Contracts
  - Minimums ($500, etc.)
- [ ] Validate that invoices are generated only in Portal
- [ ] Validate complete isolation of pricing logic outside Praxis

### 5. Reconciliation

- [ ] Validate calculation of the difference between contracted vs. monitored
- [ ] Validate correct display (e.g., "Billable: X of Y")
- [ ] Validate that discrepancies do NOT break the system
- [ ] Validate that unsynchronized data still displays correctly

### 6. Tenant Identity

- [ ] Validate `tenant_id` consistency across systems
- [ ] Ensure there is no ambiguity between tenants
- [ ] Validate multi-tenant isolation

### 7. Security and Isolation

- [ ] Validate that tenants cannot access other tenants' data
- [ ] Validate authentication between Portal ↔ Praxis
- [ ] Validate tenant-based authorization

### 8. Failures and Resilience

- [ ] Validate behavior when the API is offline
- [ ] Validate retry / fallback
- [ ] Validate eventual vs. strong consistency

---

## Open Decisions — QA Analysis

### 1. Push vs. Pull (Usage Data)

#### Push vs. Pull — Risks

| Model | Risk |
| --- | --- |
| Push | Event duplication, out-of-order events |
| Pull | Stale data, schedule dependency |

#### Push vs. Pull — QA Checkpoints

- [ ] Validate idempotency
- [ ] Validate data consistency
- [ ] Test delay scenarios
- [ ] Test high-frequency change scenarios

---

### 2. Billing Model (Peak vs. Average vs. End)

#### Billing Model — Risks

| Model | Risk |
| --- | --- |
| Peak | Inflated values |
| Average | More complex calculation |
| End | Loss of intermediate usage |

#### Billing Model — QA Checkpoints

- [ ] Validate correct calculation based on the model
- [ ] Validate sufficient historical data
- [ ] Validate consistency across billing periods

---

### 3. Data Granularity

#### Data Granularity — Risks

- Low granularity → incorrect billing
- High granularity → cost and performance impact

#### Data Granularity — QA Checkpoints

- [ ] Validate adequate storage
- [ ] Validate API performance
- [ ] Validate billing precision

---

### 4. Reconciliation Displayed to Users

#### Reconciliation — Risks

- Customer confusion
- Misinterpretation of data

#### Reconciliation — QA Checkpoints

- [ ] Validate UI clarity
- [ ] Validate displayed numbers
- [ ] Validate behavior with large discrepancies

---

### 5. Tenant ID (Integration)

#### Tenant ID — Risks

- Mismatch between systems
- Data attributed to the wrong tenant

#### Tenant ID — QA Checkpoints

- [ ] Validate global uniqueness
- [ ] Validate correct mapping
- [ ] Test error scenarios

---

## Summary

> Praxis measures, Portal charges, and QA ensures that separation is never broken.
