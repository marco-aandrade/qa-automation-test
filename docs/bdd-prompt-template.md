# BDD Test Generation — Prompt Template

> **How to use:** Copy the prompt block below, fill in the bracketed sections, and send it to an AI assistant. No technical knowledge required.

---

## Table of Contents

- [BDD/Gherkin Scenario Generation Prompt](#bddgherkin-scenario-generation-prompt)
- [Tips for Better Results](#tips-for-better-results)
- [Output Quality Checklist](#output-quality-checklist)

---

## BDD/Gherkin Scenario Generation Prompt

```markdown
# [PROMPT] BDD/Gherkin Test Scenario Generation

## Role
Act as a Senior QA Engineer specialized in functional testing and BDD.
Your goal is to transform the feature described below into complete Gherkin test
scenarios, ready to be used as living documentation for the project.

---

## Feature Context

**Feature Name:** [e.g., User Login / Shopping Cart / Password Recovery]

**Business Goal:** [What value does this feature deliver to the user or company?]

**Primary Actor:** [Who uses this feature? e.g., Customer, Admin, Unauthenticated User]

**Description:**
[Describe the feature in as much detail as possible.
Include the expected flow, fields involved, integrations, constraints, and special behaviors.]

---

## Business Rules

List the rules this feature must comply with:

- BR01: [e.g., Email must be unique in the system]
- BR02: [e.g., Password must be at least 8 characters long]
- BR03: [Add as many rules as needed]

---

## Acceptance Criteria

List what must be true for the feature to be considered complete:

- AC01: [e.g., Authenticated user is redirected to the Dashboard]
- AC02: [e.g., Error message is shown for invalid credentials]
- AC03: [Add as many criteria as needed]

---

## Generation Instructions

Based on the information above, generate Gherkin test scenarios covering:

**Required scope:**
- [ ] Main flow (happy path)
- [ ] Negative scenarios (invalid data, required fields, incorrect formats)
- [ ] Edge cases (boundary values, unexpected behaviors)
- [ ] Error cases (system failure, timeout, unavailability)
- [ ] Security scenarios, if applicable (unauthorized access, data injection)

**Writing guidelines:**
- Use business language — avoid technical terms like "API", "database", "endpoint"
- Each scenario must test ONE single rule or behavior
- Steps should be reusable across scenarios whenever possible
- Prioritize scenarios by business risk (high / medium / low)
- Prefer Scenario Outline + Examples for cases with multiple data variations

---

## Expected Output Format

Feature: [Feature Name]
  As a [actor]
  I want to [action/goal]
  So that [business benefit]

  # Priority: High | Risk: High
  Scenario: [Clear and descriptive scenario title]
    Given [initial system state or user context]
    When  [action performed by the user]
    And   [complementary action, if needed]
    Then  [expected and verifiable outcome]
    And   [complementary outcome, if needed]

  # Priority: Medium | Risk: Medium
  Scenario Outline: [Title for scenarios with multiple data inputs]
    Given [context]
    When  [action with "<variable>"]
    Then  [expected result with "<variable>"]

    Examples:
      | variable | other_field | expected_result  |
      | value1   | data1       | expected message |
      | value2   | data2       | expected message |

---

## Handling Ambiguities

If any information is missing or ambiguous:
1. Do not omit the scenario — generate it anyway
2. Flag it explicitly with: # ⚠️ ASSUMPTION: [describe what was assumed]
3. At the end, list all assumptions made in an "Assumptions & Open Questions" section

---

## Feature for Analysis

> Paste below all available context: user story, screenshots, flowcharts,
> technical specifications, alignment emails, etc.

[PASTE YOUR FULL CONTEXT HERE]
```

---

## Tips for Better Results

The more context you provide, the better the output. Here's what to include:

| Input Type | Why It Helps |
|---|---|
| **User Story** | Defines the actor, goal, and business value |
| **Business Rules** | Prevents the AI from making wrong assumptions |
| **Acceptance Criteria** | Directly maps to test scenarios |
| **Wireframes / Screenshots** | Reveals fields, buttons, and flows not described in text |
| **Error Messages** | Ensures exact wording is used in `Then` steps |
| **Existing Scenarios** | Avoids duplication and keeps step language consistent |

### Do's ✅

- Be specific about field names, validation messages, and redirects
- Mention which actors have or don't have permissions
- Include boundary values (min/max characters, date ranges, limits)
- Describe what happens on system error, not just the happy path

### Don'ts ❌

- Don't use technical jargon in the context description (the AI will mirror it)
- Don't paste only a feature title — the more detail, the fewer assumptions
- Don't skip business rules; they directly generate negative/edge case scenarios

---

## Output Quality Checklist

Use this to review the generated scenarios before adding them to the project:

- [ ] Each scenario tests **one** behavior only
- [ ] `Given` describes **state**, not actions
- [ ] `When` describes **a single user action**
- [ ] `Then` is **verifiable** and specific (not vague like "it works")
- [ ] No technical jargon in step descriptions
- [ ] Scenario Outline is used for **data variations** (not repeated scenarios)
- [ ] All business rules have **at least one** corresponding scenario
- [ ] Negative and edge cases are covered
- [ ] Priority and risk labels are present
- [ ] Assumptions are documented if any information was missing
