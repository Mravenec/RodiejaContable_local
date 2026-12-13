# Env-prefixed dump download names (LOCAL_/DEV_/STG_/UAT_/PROD_)

| Field | Value |
|---|---|
| Id | 2 |
| Slug | env-export-prefix |
| Status | in_progress |
| Progress | **100%** (4/4 in summarize · column + checklist) |
| Color | #b45309 |

## Board

Issues under `board/` **are the tickets**. Agents move `.md` files:

`0. backlog` → `1. doing` → `2. testing` → `3. smoke-local` (human, per ticket) → `4. local-ready` → `5. qa-development` → `6. qa-stage` → `7. qa-uat` → `8. done` (tickets) → `9. next-release` (`feature/{}`) → `10. release-uat` (batch human) → `11. production` → `12. completed` → `13. summarize`

## Narrative (host project)

Full Epic story lives only in `.docs/journey/{id}-{slug}.md` (why / acceptance / agent notes / verify).  
This folder is the **operational** board (claims, checklist, %). There is no `.ai/tickets/` pack.

## Issues

### 0. backlog

_empty_

### 1. doing

_empty_

### 2. testing

_empty_

### 3. smoke-local

_empty_

### 4. local-ready

_empty_

### 5. qa-development

_empty_

### 6. qa-stage

_empty_

### 7. qa-uat

_empty_

### 8. done

_empty_

### 9. next-release

_empty_

### 10. production

_empty_

### 11. completed

_empty_

### 12. summarize

- `ROD-2-1` Config: rodieja.db.export-prefix per environment (protected properties) _(role:database)_
- `ROD-2-2` Backend/export_db: stamp PREFIX_sistema_vehicular_yyyyMMdd_HHmmss.sql.gz _(role:backend)_
- `ROD-2-3` Frontend: fallback stamp + Ajustes copy use env prefix from status _(role:frontend)_
- `ROD-2-4` feature/2-env-export-prefix _(role:orchestrator)_

