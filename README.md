# Behavior-Driven Development (BDD) as Live Documentation

## Table of Contents

- [Introduction](#introduction)
- [What is BDD?](#what-is-bdd)
- [BDD as Live Documentation](#bdd-as-live-documentation)
- [Popular Tools](#popular-tools-for-bdd)
- [Benefits for the Company](#benefits-for-the-company)
- [Conclusion](#conclusion)
- [Feature File Reference](#feature-file-reference)
  - [BDD Philosophy](#bdd-philosophy)
  - [Keywords Reference](#keywords-reference)
  - [Architecture Overview](#architecture-overview)
  - [Cucumber vs playwright-bdd](#cucumber-vs-playwright-bdd)
- [References](#references)

---

## Introduction

One of the biggest challenges in software development is ensuring that all stakeholders — business, developers, and QA — share the same understanding of what needs to be implemented. Misinterpreted requirements frequently lead to rework, bugs, and outdated documentation.

**BDD (Behavior-Driven Development)** addresses this problem by aligning requirements, specification, implementation, and tests in a clean and collaborative format. It can also serve as **live documentation** — always up-to-date and directly linked to real system behavior.

This document covers:

- What BDD is and its main principles
- How BDD replaces static documentation with executable requirements
- Tools and formats such as Gherkin, Cucumber, and SpecFlow
- Benefits of BDD adoption for quality and stakeholder communication

---

## What is BDD?

**BDD** is an agile methodology that extends **TDD (Test-Driven Development)**, focused on describing system behavior in natural language to facilitate understanding between technical and non-technical teams.

### Main Principles

| # | Principle | Description |
|---|-----------|-------------|
| 1 | **Collaboration** | Product Owners, Developers, and QAs work together to define behavior |
| 2 | **Specification by Example** | Business requirements are written as real use cases |
| 3 | **Executable Documentation** | Scenarios are converted to automated tests, keeping documentation constantly updated |

---

## BDD as Live Documentation

Traditional documentation (requirements docs, wikis) frequently becomes outdated because it is not directly connected to the code. BDD resolves this with **Gherkin** — a human-readable language using the `Given-When-Then` structure.

### Gherkin Example

```gherkin
Feature: User Login

  Scenario: Successful Login
    Given User is on the Login page
    When User inputs valid credentials
    And User clicks on Submit
    Then System redirects to Dashboard
```

Gherkin scenarios are:

- **Readable** by any stakeholder, technical or not
- **Executable** — can be automated with tools like Cucumber
- **Always updated** — a failing test signals divergence between code and requirements

---

## Popular Tools for BDD

| Tool         | Language       | Output Format         |
|--------------|----------------|-----------------------|
| **Cucumber** | Java, Ruby, JS | HTML, JSON            |
| **SpecFlow** | .NET           | LivingDoc             |
| **Behave**   | Python         | Allure Reports        |

---

## Benefits for the Company

- **Ambiguity Reduction** — Clear written scenarios avoid misinterpretation
- **Always Updated Documentation** — No manual effort required; tests validate the specifications
- **More Efficient Tests** — Cover business requirements, not just code paths
- **Better Communication** — Technical and non-technical teams share the same "language"

---

## Conclusion

BDD is not only a way to write test cases — it's an approach that transforms requirements into **live and trustworthy documentation**. By adopting it, the company can:

- Eliminate rework caused by specification misunderstandings
- Maintain a single source of truth for system behavior
- Integrate documentation directly into the CI/CD pipeline

### Next Steps

- [ ] Evaluate tools compatible with our stack
- [ ] Execute a pilot on smaller projects
- [ ] Train teams in writing Gherkin scenarios

> *We want documentation to be as dynamic as our code — and BDD makes it possible.*

---

## Feature File Reference

This section provides a complete reference for writing `.feature` files using Gherkin syntax.

### Basic Structure

```gherkin
Feature: Feature Name
  As a [user/actor]
  I want to [action]
  So that [benefit]

  Background:
    Given the system is running
    And I am on the login page

  Scenario: Test scenario description
    Given [initial condition]
    When [action/event]
    Then [expected outcome]
```

### Data-Driven Tests (Scenario Outline)

```gherkin
Scenario Outline: Login with different credentials
  Given I am on the login page
  When I enter "<email>" and "<password>"
  Then I see the message "<message>"

  Examples:
    | email            | password | message             |
    | user@test.com    | 123456   | Login successful    |
    | invalid@test.com | 000000   | Invalid credentials |
```

---

### Keywords Reference

| Keyword | Purpose |
|---------|---------|
| `Feature` | Starts the file; describes the high-level feature being tested |
| `Scenario` | Defines a single test case; multiple scenarios can exist per feature |
| `Background` | Declares steps that run before every scenario (auth, navigation, test data setup) |
| `But` | Expresses a negative assertion in addition to the previous step |
| `Scenario Outline` + `Examples` | Enables data-driven tests with multiple input combinations |

---

### BDD Philosophy

**BRIEF** — core principles for writing good scenarios:

- **B**usiness language — use domain terms to bridge business and development
- **R**eal data — use close-to-reality variables to avoid forgotten requirements
- **I**ntention over implementation — keep steps low on technical detail
- **E**ssentials only — avoid flooding scenarios with irrelevant steps
- **F**ocused scenarios — test a single rule per scenario to keep tests deterministic

---

### Architecture Overview

```
docs/feature/   →  Gherkin Scenarios (documentation)
playwright/     →  Automation execution (engine)
fixtures/       →  Support files
pages/          →  Pages defined from partner portal
env.js          →  Environment variable loading
```

---

### Cucumber vs playwright-bdd

There are two main architecture approaches for combining Cucumber with Playwright:

#### Standard Architecture — Cucumber Runner + Playwright Library

**Flow:** Cucumber reads `.feature` files and executes step definitions, which use the Playwright API to interact with the browser.

**Key components:**
- Feature Files (Gherkin)
- Step Definitions (link Gherkin to Playwright API calls)
- Hooks (manage browser lifecycle)
- Page Object Model (POM) for modularity

**Pros:**
- Strong BDD focus and collaboration support
- Highly readable, serves as living documentation

**Cons:**
- Advanced Playwright features (parallelization, trace viewer) require custom configuration

---

#### Alternative Architecture — playwright-bdd + Playwright Runner

**Flow (two-phase):**
1. `npx bddgen` — generates standard Playwright test files from `.feature` files
2. `npx playwright test` — runs generated tests with the native Playwright runner

**Key components:**
- Same Feature Files & Step Definitions
- `playwright-bdd` library (handles conversion)
- Native Playwright Test Runner (execution, reporting, parallelization)

**Pros:**
- Full access to native Playwright capabilities (sharding, auto screenshots/traces on failure, rich reporters)
- Better performance for large test suites via built-in parallelization

**Cons:**
- Requires an extra generation step before running tests

---

#### Summary Comparison

| Aspect | Cucumber Runner | Playwright Runner (playwright-bdd) |
|---|---|---|
| **Test Runner** | Cucumber | Playwright native |
| **Parallelization** | Requires custom config | Built-in (sharding) |
| **Reporting/Tracing** | External generators needed | Built-in reporters + trace viewer |
| **Setup Complexity** | Straightforward | Two-step process (generate → run) |

---

## References

- [Cucumber Official Docs](https://cucumber.io/)
- [SpecFlow LivingDoc](https://docs.specflow.org/projects/specflow-livingdoc/en/latest/)
- [Martin Fowler on BDD](https://martinfowler.com/bliki/GivenWhenThen.html)
- Comment Test