# Rodieja · de Local a Produccion

| Field | Value |
|---|---|
| Id | 0 |
| Slug | promote-pipeline |
| Status | in_progress |
| Progress | **35%** (0/5 in summarize · column + checklist) |
| Color | #b45309 |

## Board

Issues under `board/` **are the tickets**. Agents move `.md` files:

`0. backlog` → `1. doing` → `2. testing` → `3. smoke-local` → `4. local-ready` → `5. qa-development` → `6. qa-stage` → `7. qa-uat` → `8. production` → `9. done` → `10. summarize`

## Narrative (host project)

Full Epic story lives only in `.docs/journey/{id}-{slug}.md` (why / acceptance / agent notes / verify).  
This folder is the **operational** board (claims, checklist, %). There is no `.ai/tickets/` pack.

## Issues

### 0. backlog

- `ROD-0-4` 4. UAT — features/UAT _(role:orchestrator)_
- `ROD-0-5` 5. Produccion — main _(role:orchestrator)_

### 1. doing

_empty_

### 2. testing

_empty_

### 3. smoke-local

_empty_

### 4. local-ready

- `ROD-0-1` 1. Local — feature/0.newharness _(role:orchestrator)_

### 5. qa-development

- `ROD-0-2` 2. Development — features/development _(role:orchestrator)_

### 6. qa-stage

- `ROD-0-3` 3. Stage — features/stage _(role:orchestrator)_

### 7. qa-uat

_empty_

### 8. production

_empty_

### 9. done

_empty_

### 10. summarize

_empty_

