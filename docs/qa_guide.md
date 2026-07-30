# QA Automation Guide — Praxis x Portal

## API Test Strategy

- Contract testing (schema validation - OpenAPI)
- Integration tests (Portal ↔ Praxis)
- Idempotency (duplicate events)
- Latency and retry tests

### Examples of Automatable Tests

- Validate endpoint response for `/tenants/{id}/usage`
- Validate billing input vs output consistency
- Simulate API failure (chaos testing)

---

## PR Checklist (QA Gate)

### Architecture

- [ ] No direct access to the Praxis database
- [ ] Correct use of versioned API

### Data

- [ ] Praxis = source of truth
- [ ] Portal does not recalculate inventory

### Billing

- [ ] Pricing only in Portal
- [ ] No pricing logic in Praxis

### Security

- [ ] `tenant_id` validation
- [ ] Multi-tenant isolation

### Resilience

- [ ] API error handling
- [ ] Retry implemented

---

## QA Risk Matrix

| Area | Risk | Severity | Coverage |
| --- | --- | --- | --- |
| API Boundary | Direct access | Critical | High |
| Metering | Incorrect data | Critical | High |
| Billing | Wrong charge | Critical | High |
| Reconciliation | Incorrect difference | Medium | Medium |
| Tenant ID | Cross-tenant bug | Critical | High |
| Resilience | API failure | High | Medium |

---

## QA Gate Quick Guide

Praxis measures → Portal charges → QA ensures absolute separation.

---
## Impact x Risk Matrix

| Risk | Impact | Type |
| --- | --- | --- |
| Data leak between tenants | Critical (P0) | Security |
| Mixed billing | Critical (P0) | Financial |
| Shared cache | High | Performance / Security |
| Token bypass | Critical | Security |
| Race condition | High | Consistency |

---

## Required Middleware for QA Gate

```php
public function handle($request, Closure $next)
{
    $tenantId = auth()->user()->tenant_id;

    if ($request->route('tenant_id') != $tenantId) {
        return response()->json(['error' => 'Unauthorized'], 403);
    }

    return $next($request);
}
```

## Queries Always Scoped by Tenant ID

```php
Usage::where('tenant_id', $tenantId)->get();
```

---
