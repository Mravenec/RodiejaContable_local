---
name: promote-pipeline
description: >-
  Promote Rodieja work Local → Development → Stage → UAT → Production using
  private.board columns and git worktrees. Use when moving a feature across
  environment folders under RodiejaContable_Deployment.
---

# Promote pipeline (Local → Production)

Works with `.linear` private.board on **1. Local/RodiejaContable_local**.  
Deployment folders: `1. Local` · `2. development` · `3. stage` · `4. UAT` · `5. Produccion`.

## Identical to harness worktrees

```text
claim → worktree-add → implement in .worktrees/{n}-{slug}/{ID}
→ testing → worktree-finish → done
→ (all tickets done) worktree-integrate → handoff → worktree-push
```

Never implement on the primary checkout. Never auto-promote the first time — walk the board with the human.

## Environment hops

| Column | Branch / folder | QA |
|--------|-----------------|----|
| doing / testing | Local feature work | Local verify |
| qa-development | `features/development` in `2. development` | Agent smoke; fix on that branch |
| qa-stage | `features/stage` in `3. stage` | Agent smoke; fix on that branch |
| qa-uat | `features/UAT` in `4. UAT` (prod repo) | **Human** smoke — one short instruction at a time |
| production | `main` in `5. Produccion` | Only after UAT passes |

Development and Stage **never** park on `main`.  
If UAT fails: fix in Local → Development → Stage → UAT again.  
End state: app code equal on Local `main`, `features/{development,stage,UAT}`, production `main`. Keep each environment's credentials (protected files).

## Protected files (keep destination HEAD)

- `1.Backend/RodiejaContable/src/main/resources/application.properties`
- `1.Backend/.../security/SecurityConfig.java`
- `2.Frontend/RodiejaContable/src/api/config.js`

## Product skills that stay

- `database-workflow` — BD → JOOQ → HTTP  
- `database-import-export` — Local Docker vs prod `mode=direct`
