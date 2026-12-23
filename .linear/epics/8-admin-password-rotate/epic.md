# Rotate default admin password for admin@rodieja.com

| Field | Value |
|---|---|
| Id | 8 |
| Slug | admin-password-rotate |
| Status | in_progress |
| Progress | **67%** (0/3 in summarize · column + checklist) |
| Color | #a16207 |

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

- `ROD-8-1` DB · seed and Local hash for admin password _(role:database)_
- `ROD-8-2` BE · .http fixtures use new admin password _(role:backend)_

### 9. next-release

- `ROD-8-3` feature/8-admin-password-rotate _(role:orchestrator)_

### 10. release-uat

_empty_

### 11. production

_empty_

### 12. completed

_empty_

### 13. summarize

_empty_

