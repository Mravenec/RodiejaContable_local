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
→ testing (AI) → smoke-local (human) → local-ready
→ qa-development → qa-stage → qa-uat → production → done → summarize
→ (all tickets done) worktree-integrate → handoff → worktree-push
```

Never implement on the primary checkout. Never auto-promote the first time — walk the board with the human.

## smoke-local

Guide the human one paragraph per instruction. Several tickets may wait in this column. Approving one does not approve another.

**Once, epic 0 only:** the human waived this guided Local smoke while the deployment pipeline itself is being built. Repair tickets after epic 0 do not get that waiver.

## Environment hops

| Column | Branch / folder | QA |
|--------|-----------------|----|
| testing | Ticket worktree | AI test |
| smoke-local | Local checkout | Human, one paragraph per instruction |
| local-ready | Local accepted | Unlocks the next environment |
| qa-development | `features/development` in `2. development/RodiejaContable_development` | Agent smoke; fix on that branch |
| qa-stage | `features/stage` in `3. stage/RodiejaContable_stage` | Agent smoke; fix on that branch |
| qa-uat | `features/UAT` in `4. UAT/RodiejaContable_UAT` (prod repo) | **Human** smoke — one paragraph per instruction. First: create RDS database `sistema_vehicular_uat` (same host, never production `sistema_vehicular`). Agents do not SSH |
| production | `main` in `5. Produccion/RodiejaContable` | Only after UAT passes |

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
