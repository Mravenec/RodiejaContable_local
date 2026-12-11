---
id: ROD-0-5
title: feature/0-promote-pipeline
role: orchestrator
epic: 0
estimate: 1
blocked_by:
  - ROD-0-4
blocks: []
agent: orchestrator-1
claimed_at: "2026-12-10T23:58:47.343Z"
summary_html: summaries/0-promote-pipeline-beginner.html
---
## Objetivo

Esta tarjeta representa el **`feature/0-promote-pipeline` unificado** en la cola **`next-release`** (no un ticket de ambiente). Los tickets `ROD-0-1`…`ROD-0-4` ya están en **`done`** (por epic). Flujo: `next-release` → `production` → `completed` → `summarize`.

Preguntar al humano si corta `release/{MM.DD}`; smoke en Producción; land a `main`; sync Local; export DB Producción → Docker local.

## Checklist

- [x] Confirmar UAT y tickets de ambiente en `done`; `feature/0-promote-pipeline` integrado
- [x] Preguntar al humano si corta `release/{MM.DD}`; actualizar `RELEASE.NOTES`; no borrar `feature/*` aún
- [x] Smoke humano en Producción; land `release/{MM.DD}` → `main`; igualar código Local / env / Producción
- [x] Importar dump de Producción en las cuatro DBs Docker locales; luego limpiar `feature/*` efímeras
- [x] Mover a `completed`, luego `summarize` / handoff

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

## History

- 2026-12-11T00:46:00.462Z checklist item 5 marked
- 2026-12-11T00:46:00.104Z checklist item 4 marked
- 2026-12-11T00:45:59.886Z checklist item 3 marked
- 2026-12-11T00:42:36.601Z epic summary HTML → summaries/0-promote-pipeline-beginner.html
- 2026-12-11T00:42:36.568Z moved completed → summarize (release/12.10 landed b75299d; prod smoke OK; four Docker DBs 39 tables; feature/0-promote-pipeline deleted)
- 2026-12-11T00:36:06.085Z moved production → completed (Production smoke OK: login + dashboard on contabilidad.tuprimernegocio.org after b75299d land)
- 2026-12-11T00:17:17.077Z moved next-release → production (release/12.10 cut; waiting Production smoke)
- 2026-12-11T00:05:00.000Z retitled as feature/0-promote-pipeline release cut (next-release holds feature/{} not env tickets)
- 2026-12-10T23:59:33.816Z moved done → next-release (feature/0-promote-pipeline integrated; waiting human release cut)
- 2026-12-10T23:59:03.557Z moved next-release → done (Temporarily park for worktree-integrate; reopen next-release after feature branch exists)
- 2026-12-10T23:58:47.583Z moved doing → next-release (UAT passed; waiting release cut)
- 2026-12-10T23:58:47.346Z claimed by orchestrator-1 → doing
- 2026-12-10T18:31:48.113Z created → backlog
