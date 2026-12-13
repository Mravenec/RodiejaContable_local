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
summary_html: summaries/0-promote-pipeline-beginner.html
---
## Objetivo

`features/development` sale de Local y se carga en `2. development/RodiejaContable_development` (no se para en `main`). Columna de este ticket: `qa-development`. El agente hace el smoke ahí. Si falla, se corrige en la misma rama, se vuelve a probar en `qa-development`, y solo entonces avanza a Stage.

## Checklist

- [x] Crear `features/development` desde Local
- [x] Cargarla en `2. development/RodiejaContable_development`
- [x] Mover este ticket a `qa-development` y correr el smoke del agente
- [x] Si falla, corregir en la rama y repetir el smoke en `qa-development`
- [x] Avanzar a Stage solo cuando el QA pase

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

### features/development publicada

Checkout permanente del repo Local. El worktree de ticket sigue en .worktrees.

Ran:

```bash
git push -u origin features/development
```

Result:

```text
origin/features/development = 5cf6f87. Carpeta 2. development/RodiejaContable_development en esa rama. server.port=8080. datasource localhost:3306/sistema_vehicular. Mismo SHA que ticket/0-promote-pipeline/ROD-0-2.
```

### Base de Development

Development no comparte la base de Local ni la de Stage.

Ran:

```bash
import -> sistema_vehicular_development
```

Result:

```text
39 tablas. application.properties apunta a localhost:3306/sistema_vehicular_development. Commit db639d2 en features/development.
```

### Development agent smoke after prod-repo move

```text
features/development Production worktree; backend 8084 Started OK; DB sistema_vehicular_development 39 tables; login endpoint 401 on bad password; stopped after smoke.
```

Result:

```text
features/development Production worktree; backend 8084 Started OK; DB sistema_vehicular_development 39 tables; login endpoint 401 on bad password; stopped after smoke.
```

## History

- 2026-12-11T00:46:00.941Z epic summary HTML → summaries/0-promote-pipeline-beginner.html
- 2026-12-11T00:46:00.900Z moved done → summarize (Epic 0 pipeline complete; close all tickets in summarize for 100%)
- 2026-12-10T23:58:27.459Z moved qa-development → done (Epic 0 hop complete; closing for integrate)
- 2026-12-10T22:16:10.761Z checklist item 5 marked
- 2026-12-10T22:16:07.671Z checklist item 4 marked
- 2026-12-10T19:17:03.947Z moved doing → qa-development (Smoke de Development paso: rama en origin y checkout en 2. development)
- 2026-12-10T19:17:03.660Z checklist item 3 marked
- 2026-12-10T19:17:03.371Z checklist item 2 marked
- 2026-12-10T19:17:03.087Z checklist item 1 marked
- 2026-12-10T19:14:37.950Z claimed by orchestrator-1 → doing
- 2026-12-10T18:31:47.489Z created → backlog
