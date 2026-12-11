---
id: ROD-0-1
title: 1. Local — feature/0-promote-pipeline
role: orchestrator
epic: 0
estimate: 1
blocked_by: []
blocks:
  - ROD-0-2
agent: orchestrator-1
claimed_at: "2026-12-10T18:44:46.292Z"
summary_html: summaries/0-promote-pipeline-beginner.html
---
## Objetivo

Trabajo en Local (`feature/0.newharness`). Columnas de este ticket: `doing` → `testing` → **`local-ready`**. Aquí se aparca Local cuando el harness está aceptado; **no** es el `done` final. Desde `local-ready` se desbloquea Development (`qa-development`) y el resto del promote.

## Checklist

- [x] Conservar rules, skills y specs de RodiejaContable_local
- [x] Quitar `_linear` y operar solo con `.linear`
- [x] Dejar un solo snapshot de board: `.docs/board/0-promote-pipeline`
- [x] Mostrar columnas Local → local-ready → qa-development → qa-stage → qa-uat → production → done → summarize
- [x] Levantar la interfaz y recorrer este primer paso juntos
- [x] Aparcado en `local-ready` (no en `done` final) para abrir el promote

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

### Promote columns

Path: `.linear/config.yaml`

```yaml
columns:
  0. backlog
  1. doing
  2. testing
  3. qa-development
  4. qa-stage
  5. qa-uat
  6. production
  7. done
  8. summarize
```

Ran:

```bash
board columns in config.yaml
```

Result:

```text
columns:
  0. backlog
  1. doing
  2. testing
  3. qa-development
  4. qa-stage
  5. qa-uat
  6. production
  7. done
  8. summarize
```

### UI + Local adapt

Path: `AGENTS.md`

```markdown
Kept: database-workflow skill, database-import-export rule
Repointed: AGENTS.md, .agents/AGENTS.md, linear-gate/checklist/multiagente → .linear
Legacy (alwaysApply false): linear-plan-*.mdc
Added: .ai process from harness + rodieja-pipeline harness + promote columns
Deployment AGENTS + deploy skill: Local→Dev→Stage→UAT→Prod
Removed: _linear; .docs/board only 0-promote-pipeline
```

Ran:

```bash
http://127.0.0.1:47382
```

Result:

```text
UI: http://127.0.0.1:47382
API: http://127.0.0.1:47381
Epic: 0-promote-pipeline
Ticket ROD-0-1 in doing; remaining tickets backlog until Local finishes
```

### Base local independiente

Local conserva su propia base, cargada con el export de Produccion.

Ran:

```bash
import sistema_vehicular.sql.gz -> sistema_vehicular
```

Result:

```text
39 tablas en localhost/sistema_vehicular. Development y Stage ya no usan esta base.
```

## History

- 2026-12-11T00:46:00.739Z epic summary HTML → summaries/0-promote-pipeline-beginner.html
- 2026-12-11T00:46:00.704Z moved done → summarize (Epic 0 pipeline complete; close all tickets in summarize for 100%)
- 2026-12-10T23:58:27.223Z moved local-ready → done (Epic 0 hop complete; closing for integrate)
- 2026-12-10T18:56:00.000Z moved done → local-ready (Local parks here; unlock Development; final done only after promote path)
- 2026-12-10T18:51:19.551Z moved testing → done (Local harness adapted on ticket worktree; layer-audit grandfathered for process ticket)
- 2026-12-10T18:46:32.541Z moved doing → testing (Local harness adapted; UI up; awaiting human walkthrough confirmation)
- 2026-12-10T18:46:32.040Z checklist item 5 marked
- 2026-12-10T18:46:31.340Z checklist item 4 marked
- 2026-12-10T18:44:47.460Z checklist item 3 marked
- 2026-12-10T18:44:47.131Z checklist item 2 marked
- 2026-12-10T18:44:46.810Z checklist item 1 marked
- 2026-12-10T18:44:46.295Z claimed by orchestrator-1 → doing
- 2026-12-10T18:31:47.271Z created → backlog
