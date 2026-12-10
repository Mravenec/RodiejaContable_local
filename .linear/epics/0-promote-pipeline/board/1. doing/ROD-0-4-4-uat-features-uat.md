---
id: ROD-0-4
title: 4. UAT — features/UAT
role: orchestrator
epic: 0
estimate: 1
blocked_by:
  - ROD-0-3
blocks:
  - ROD-0-5
agent: orchestrator-1
claimed_at: "2026-12-10T19:45:57.860Z"
---
## Objetivo

`features/UAT` es una rama del repo de Producción y se carga en `4. UAT/RodiejaContable_UAT`. Columna de este ticket: `qa-uat`. El smoke lo hace el humano: una instrucción corta cada vez. Si falla, se mira UAT y el arreglo sale de Local, luego Development, Stage y otra vez `qa-uat`.

## Checklist

- [ ] Crear `features/UAT` en el repo de Producción
- [ ] Cargarla en `4. UAT/RodiejaContable_UAT`
- [ ] Mover este ticket a `qa-uat` y guiar el smoke, una instrucción por vez
- [ ] Si falla, corregir desde Local y volver a recorrer Development, Stage y `qa-uat`

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

## History

- 2026-12-10T19:45:57.863Z claimed by orchestrator-1 → doing
- 2026-12-10T18:31:47.928Z created → backlog
