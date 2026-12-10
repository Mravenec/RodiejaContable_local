---
id: ROD-0-2
title: 2. Development — features/development
role: orchestrator
epic: 0
estimate: 1
blocked_by:
  - ROD-0-1
blocks:
  - ROD-0-3
agent: orchestrator-1
claimed_at: "2026-12-10T19:14:37.946Z"
---
## Objetivo

`features/development` sale de Local y se carga en `2. development` (no se para en `main`). Columna de este ticket: `qa-development`. El agente hace el smoke ahí. Si falla, se corrige en la misma rama, se vuelve a probar en `qa-development`, y solo entonces avanza a Stage.

## Checklist

- [ ] Crear `features/development` desde Local
- [ ] Cargarla en `2. development`
- [ ] Mover este ticket a `qa-development` y correr el smoke del agente
- [ ] Si falla, corregir en la rama y repetir el smoke en `qa-development`
- [ ] Avanzar a Stage solo cuando el QA pase

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

## History

- 2026-12-10T19:14:37.950Z claimed by orchestrator-1 → doing
- 2026-12-10T18:31:47.489Z created → backlog
