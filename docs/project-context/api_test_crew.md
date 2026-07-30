# api_test_crew

## 1. What It Is

A **CrewAI-based AI agent scaffold** meant to automate QA testing tasks — API contract testing (Postman/Newman) and E2E testing (headless Playwright) across the broader Vijilan stack (this `qa-use-case` repo and its siblings).

**Current state: early-stage / skeleton.** No git commits yet, no remote configured. Only one placeholder task (`xit_task`, description `"xit"`, expected output `"exit"`) exists — default scaffold content, not a real working task. The `tools/` directory is empty (no custom Python tools implemented). Treat this project as **not yet functional**.

## 2. Tech Stack

- **Language:** Python (`>=3.10, <3.14`)
- **Framework:** [CrewAI](https://docs.crewai.com/) (`crewai[tools]>=1.15.1,<2.0.0`) — multi-agent orchestration
- **Config style:** JSON-first (JSONC with comments), not CrewAI's traditional YAML
- **Build backend:** Hatchling, packaged as a Python wheel
- **LLM provider:** Anthropic (`anthropic/claude-sonnet-4-6` configured on the one agent)
- **No database**
- **Intended (unimplemented) integrations:** Postman/Newman, Playwright

## 3. Directory Structure

```
api_test_crew/
├── .env                    # MODEL, ANTHROPIC_API_KEY — gitignored
├── .gitignore
├── README.md
├── pyproject.toml          # deps, crewai config, build config
├── crew.jsonc              # crew definition: agents, tasks, process
├── agents/
│   └── a_testing_agent_for_apipostma.jsonc
├── tools/                  # empty — no custom tools implemented
├── knowledge/
│   └── user_preference.txt # placeholder
└── skills/                 # unused placeholder
```

- `crew.jsonc` — agents list, ordered tasks, `process: sequential`, memory/verbosity settings, optional `inputs`.
- `agents/*.jsonc` — one file per agent (role, goal, backstory, LLM, tools, delegation settings).
- `tools/` — custom Python tools, referenced via `custom:<name>` syntax → executes `tools/<name>.py` at load time. **Security note:** this means `crewai run` executes arbitrary local Python; only run crews from trusted sources.

## 4. Running Locally

```bash
crewai run
```

Requires a `.env` with:
- `MODEL` — LLM model identifier
- `ANTHROPIC_API_KEY` — Anthropic API key

`crewai run` interactively prompts for any `{placeholder}` inputs referenced in agent/task text not already set in `crew.jsonc`'s `inputs`.

## 5. Testing Setup

None. No `pytest`, no `tests/` dir. The project's purpose is to *become* a testing tool, not to have its own test suite.

## 6. Conventions / Guidelines

No `CONTRIBUTING.md`, `CLAUDE.md`, `.cursorrules`, or linter/formatter config. Only conventions present are CrewAI's own scaffold patterns (JSON-first config, `custom:<name>` tool loading, `{input}` placeholders, sequential vs. hierarchical process).

## 7. Modules / Agents

- **Agent `a_testing_agent_for_apipostma`** — role: API (Postman/Newman) + E2E (Playwright) testing agent; goal: execute test scripts and generate signoff documentation. Currently has zero tools attached and delegation disabled.
- **Task `xit_task`** — placeholder stub, not functional.

## 8. CI/CD

None. No GitHub Actions, no Dockerfile, no buildspec.yml. No git remote, no commits.

## 9. Integration with Other Vijilan Projects

The agent's role explicitly states it's meant to support test design/execution **"within the stack in the `/projetos` folder"** — i.e., against sibling repos (`qa-use-case`, `ai-soc-platform`, `cloud-connectors`, `devmsp-backend`, `partner-portal`, `vijilan-jobs`, `aurora-report-builder`). This positions it as a potential complement/automation layer to `qa-use-case` (this repo). **No concrete integration code exists yet** — this is inferred purely from the agent's role/goal text, not from any working implementation.
