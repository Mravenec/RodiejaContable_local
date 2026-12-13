# Inventario: filtrar oportunidades abiertas o con pendientes (por repuesto + batch)

| Field | Value |
|---|---|
| Id | 7 |
| Slug | inventario-oportunidades-activas |
| Status | in_progress |
| Progress | **67%** (0/2 in summarize · column + checklist) |
| Color | #1d4ed8 |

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

- `ROD-7-1` Backend: esOportunidadAbiertaOPendiente en listado por repuesto y batch _(role:backend)_

### 9. next-release

- `ROD-7-2` feature/7-inventario-oportunidades-activas _(role:orchestrator)_

### 10. release-uat

_empty_

### 11. production

_empty_

### 12. completed

_empty_

### 13. summarize

_empty_

