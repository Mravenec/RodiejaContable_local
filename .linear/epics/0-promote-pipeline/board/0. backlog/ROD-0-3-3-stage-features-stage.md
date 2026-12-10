---
id: ROD-0-3
title: 3. Stage — features/stage
role: orchestrator
epic: 0
estimate: 1
blocked_by:
  - ROD-0-2
blocks:
  - ROD-0-4
agent: null
claimed_at: null
---
## Objetivo

`features/stage` sale de Development y se carga en `3. stage/RodiejaContable_stage` (no se para en `main`). Columna de este ticket: `qa-stage`. El agente hace el smoke ahí. Si falla, se corrige en la misma rama, se vuelve a probar en `qa-stage`, y solo entonces avanza a UAT.

## Checklist

- [ ] Crear `features/stage` desde Development
- [ ] Cargarla en `3. stage/RodiejaContable_stage`
- [ ] Mover este ticket a `qa-stage` y correr el smoke del agente
- [ ] Si falla, corregir en la rama y repetir el smoke en `qa-stage`
- [ ] Avanzar a UAT solo cuando el QA pase

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

## History

- 2026-12-10T18:31:47.710Z created → backlog
