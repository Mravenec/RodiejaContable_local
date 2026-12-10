---
id: ROD-0-5
title: 5. Produccion — main
role: orchestrator
epic: 0
estimate: 1
blocked_by:
  - ROD-0-4
blocks: []
agent: null
claimed_at: null
---
## Objetivo

Columna de este ticket: `production`, luego `done` → `summarize`. `main` de Producción recibe el cambio solo si `qa-uat` pasó. El código de la aplicación queda igual en `main` de Local, `features/development`, `features/stage`, `features/UAT` y `main` de Producción. Cada entorno conserva sus credenciales. El resumen del tablero cubre hasta este cierre.

## Checklist

- [ ] Confirmar el smoke de `qa-uat`
- [ ] Mover este ticket a `production` y pasar el cambio a `main` con las credenciales de ese entorno
- [ ] Igualar el código en Local, Development, Stage, UAT y Producción
- [ ] Cerrar en `done` / `summarize` y registrar el handoff en el resumen

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

## History

- 2026-12-10T18:31:48.113Z created → backlog
