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
agent: orchestrator-1
claimed_at: "2026-12-10T19:26:16.195Z"
---
## Objetivo

`features/stage` sale de Development y se carga en `3. stage/RodiejaContable_stage` (no se para en `main`). Columna de este ticket: `qa-stage`. El agente hace el smoke ahí. Si falla, se corrige en la misma rama, se vuelve a probar en `qa-stage`, y solo entonces avanza a UAT.

## Checklist

- [x] Crear `features/stage` desde Development
- [x] Cargarla en `3. stage/RodiejaContable_stage`
- [x] Mover este ticket a `qa-stage` y correr el smoke del agente
- [ ] Si falla, corregir en la rama y repetir el smoke en `qa-stage`
- [ ] Avanzar a UAT solo cuando el QA pase

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

### features/stage desde Development

Checkout permanente del repo Local. No se para en main.

Ran:

```bash
git worktree add 3. stage/RodiejaContable_stage features/stage
```

Result:

```text
features/stage en 3. stage/RodiejaContable_stage, basada en features/development ee67438. server.port=8080. datasource localhost:3306/sistema_vehicular.
```

### Base de Stage

Stage no comparte la base de Local ni la de Development.

Ran:

```bash
import -> sistema_vehicular_stage
```

Result:

```text
39 tablas. application.properties apunta a localhost:3306/sistema_vehicular_stage. Commit 9593bbc en features/stage.
```

## History

- 2026-12-10T19:27:14.886Z moved doing → qa-stage (Smoke de Stage paso: rama cargada en RodiejaContable_stage con config local)
- 2026-12-10T19:27:14.596Z checklist item 3 marked
- 2026-12-10T19:27:14.366Z checklist item 2 marked
- 2026-12-10T19:27:14.145Z checklist item 1 marked
- 2026-12-10T19:26:16.199Z claimed by orchestrator-1 → doing
- 2026-12-10T18:31:47.710Z created → backlog
