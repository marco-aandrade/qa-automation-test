# QA Implementation Guide

## Stack

- Backend: Laravel 12
- API Tests: Postman
- E2E / API Hybrid: Playwright
- Pipeline: AWS CodeBuild (or Jenkins as alternative)

---

## Automation Strategy

- Contract tests (API schema)
- Integration tests Portal ↔ Praxis
- Fault tolerance tests

---

## Pipeline

- Run Playwright tests
- Run Postman via Newman
- Fail build if any test fails

---

## Jenkins Alternative

Use pipeline stages:

- `install`
- `test`
- `report`

---

## Useful Commands

```bash
npx playwright test
newman run collection.json
```


My plan is to address this progressively:
1. Start with unit tests for the pricing engine, mutual exclusivity logic, and merge-field resolution — pure functions, no DB, no JWT needed. Fast feedback, stable in CI.

2. Wire those into CI/CD first, so the merge gate has a solid base before anything heavier.

3. Then layer in API tests with Postman (Newman) for the security boundary and business-logic checks.

4. Playwright E2E last, covering the persona journeys once the lower layers are solid.

All of this with Claude Code assisting in authoring and maintaining the test suite as it grows.