# Dated dump download + import provenance

| Field | Value |
|---|---|
| Id | 1 |
| Slug | db-dump-provenance |
| Status | in_progress |
| Progress | **100%** (5/5 in summarize · column + checklist) |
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

- `ROD-1-1` DDL: rodieja_db_refresh provenance table _(role:database)_
- `ROD-1-2` Backend: CORS expose Content-Disposition + upsert provenance on import + status _(role:backend)_
- `ROD-1-3` Frontend: dated download fallback + show last import on Ajustes _(role:frontend)_
- `ROD-1-4` Pipeline: four-DB import script + export/bootstrap skills _(role:orchestrator)_
- `ROD-1-5` feature/1-db-dump-provenance _(role:orchestrator)_

