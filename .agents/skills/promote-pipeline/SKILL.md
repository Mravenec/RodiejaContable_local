---
name: promote-pipeline
description: >-
  Promote Rodieja work Local → envs → done (tickets) → next-release (feature/{})
  → production → completed → summarize. Environment QA smokes unified
  feature/{n}-{slug} only. Use across RodiejaContable_Deployment.
---

# Promote pipeline (Local → Production)

Works with `.linear` private.board on **1. Local/RodiejaContable_local**.

## Board order (tail)

`qa-uat` → **`done`** (tickets, per epic) → **`next-release`** (`feature/{n}-{slug}` only) → **`production`** → **`completed`** → **`summarize`**

## Steady state

```text
claim → worktree-add → implement ONLY in .worktrees/{n}-{slug}/{ISSUE_ID}
→ testing (AI) → worktree-finish → local-ready   (NO human smoke per ticket)
→ (all tickets local-ready) worktree-integrate → feature/{n}-{slug} + prune ticket/*
→ feature card: ONE human smoke-local on Local _epic
→ STOP until human approves (feature-local-smoke-gate) — never invent human-authorized
→ only then merge feature/{n}-{slug} into features/development → qa-development
→ features/stage → qa-stage → features/UAT → qa-uat
→ tickets → done
→ one feature → production (both mains)  OR  ≥2 → next-release → release/{MM.DD}
→ completed → summarize; refresh local DBs from Production dump
→ delete feature/{n}-{slug} only after both mains have the land unit
```

**Do not** implement on `_epic` before integrate. **Do not** human-smoke product tickets. **Do not** smoke `ticket/…` on Dev/Stage/UAT.  
Specs: `ticket-worktrees-required.md`, `promote-unified-feature.md`, `single-vs-batch-production-land.md`.

## Epic 0 exception

Pipeline-build walked tickets per environment once. Do not repeat for product epics.

## smoke-local (human, per ticket)

Mandatory on Local for each ticket. Approving one does not approve another. Each step: one short paragraph starting with **“Open this URL:”** or **“Run this command:”**, then a fenced block (same rule for `qa-uat` and Production).

## What is under test

| Column | Unit | Who |
|--------|------|-----|
| testing | `ticket/…` | AI |
| smoke-local | that ticket | Human |
| qa-development / qa-stage / qa-uat | **`feature/{n}-{slug}`** on `features/{…}` | Agent / human |
| done | env tickets parked (per epic) | — |
| next-release | **`feature/{n}-{slug}`** cards only | Ask human for `release/{MM.DD}` |
| production | `release/{MM.DD}` → `main` | Human |
| completed | features landed in Production | — |
| summarize | epic wrap-up | — |

## Protected files (keep destination HEAD)

- `application.properties` · `SecurityConfig.java` · `config.js`
