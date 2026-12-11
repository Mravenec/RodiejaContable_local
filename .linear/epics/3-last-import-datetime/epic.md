# Friendly last-import datetime in Ajustes Base de datos

| Field | Value |
|---|---|
| Id | 3 |
| Slug | last-import-datetime |
| Status | in_progress |
| Progress | **85%** (2/3 in summarize · column + checklist) |
| Color | #b45309 |

## Board

Issues under `board/` **are the tickets**. Agents move `.md` files:

`0. backlog` → `1. doing` → `2. testing` → `3. smoke-local` (human, per ticket) → `4. local-ready` → `5. qa-development` → `6. qa-stage` → `7. qa-uat` → `8. done` (tickets) → `9. next-release` (`feature/{}`) → `10. production` → `11. completed` → `12. summarize`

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

- `ROD-3-1` Frontend: format lastRefresh.importedAt for humans (local TZ, Spanish) _(role:frontend)_

### 9. next-release

_empty_

### 10. production

_empty_

### 11. completed

_empty_

### 12. summarize

- `ROD-3-1` Frontend: format lastRefresh.importedAt for humans (local TZ, Spanish) _(role:frontend)_
- `ROD-3-2` feature/3-last-import-datetime _(role:orchestrator)_

