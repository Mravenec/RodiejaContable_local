# Restore exportPrefix in database status() (Prod LOCAL_ download bug)

| Field | Value |
|---|---|
| Id | 5 |
| Slug | restore-export-prefix-status |
| Status | in_progress |
| Progress | **100%** (2/2 in summarize · column + checklist) |
| Color | #c2410c |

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

- `ROD-5-1` Backend: put exportPrefix back on database status() _(role:backend)_
- `ROD-5-2` feature/5-restore-export-prefix-status _(role:orchestrator)_

