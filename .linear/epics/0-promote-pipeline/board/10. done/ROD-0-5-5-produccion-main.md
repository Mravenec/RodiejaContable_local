---
id: ROD-0-5
title: 5. Produccion — main
role: orchestrator
epic: 0
estimate: 1
blocked_by:
  - ROD-0-4
blocks: []
agent: orchestrator-1
claimed_at: "2026-12-10T23:58:47.343Z"
---
## Objetivo

Columnas: `next-release` → `production` → `done` → `summarize`. Tras `qa-uat`, este ticket espera el corte `release/{MM.DD}` (preguntar al humano). Smoke humano en Producción; si OK, land a `main`, sync Local, export DB Producción → Docker local. Credenciales por entorno. El resumen cubre hasta este cierre.

## Checklist

- [ ] Confirmar el smoke de `qa-uat` y mover a `next-release`
- [ ] Preguntar al humano si corta `release/{MM.DD}`; actualizar `RELEASE.NOTES`; no borrar `feature/*` aún
- [ ] Smoke humano en Producción; land `release/{MM.DD}` → `main`; igualar código Local / env / Producción
- [ ] Importar dump de Producción en las cuatro DBs Docker locales; luego limpiar `feature/*` efímeras
- [ ] Cerrar en `done` / `summarize` y registrar el handoff en el resumen

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

## History

- 2026-12-10T23:59:03.557Z moved next-release → done (Temporarily park for worktree-integrate; reopen next-release after feature branch exists)
- 2026-12-10T23:58:47.583Z moved doing → next-release (UAT passed; waiting release cut)
- 2026-12-10T23:58:47.346Z claimed by orchestrator-1 → doing
- 2026-12-10T18:31:48.113Z created → backlog
