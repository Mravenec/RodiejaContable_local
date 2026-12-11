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
claim → worktree-add → implement ticket/* on Local
→ testing (AI) → smoke-local (human, PER TICKET) → …
→ merge feature/{n}-{slug} into features/development → qa-development
→ features/stage → qa-stage → features/UAT → qa-uat
→ move env tickets to done (per epic)
→ worktree-integrate → feature/{n}-{slug} → worktree-push
→ feature card waits in next-release (NOT env tickets)
→ ask human → release/{MM.DD} → production smoke → main
→ completed → summarize; refresh local DBs from Production dump
→ delete feature/{n}-{slug} only after Production OK
```

**Do not** smoke `ticket/…` on Dev/Stage/UAT.  
Spec: `RodiejaContable_Deployment/.agents/specs/promote-unified-feature.md`  
After UAT tickets are in `done`: skill **`cut_next_release`** for the feature in `next-release`.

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
