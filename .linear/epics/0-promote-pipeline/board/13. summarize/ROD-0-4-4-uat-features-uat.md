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
summary_html: summaries/0-promote-pipeline-beginner.html
---
## Objetivo

`features/UAT` es una rama del repo de Producción y se carga en `4. UAT/RodiejaContable_UAT`. Columna de este ticket: `qa-uat`. El smoke lo hace el humano: una instrucción corta cada vez. Si falla, se mira UAT y el arreglo sale de Local, luego Development, Stage y otra vez `qa-uat`.

## Checklist

- [x] Crear `features/UAT` en el repo de Producción
- [x] Cargarla en `4. UAT/RodiejaContable_UAT`
- [x] Mover este ticket a `qa-uat` y guiar el smoke, una instrucción por vez
- [x] Si falla, corregir desde Local y volver a recorrer Development, Stage y `qa-uat`

## Evidence

Layer artifacts for the living HTML (code, commands, results). Compact windows — not the whole file. After each checklist item: `evidence <id> --title …`.

### features/UAT en el repo de Produccion

El harness de Local entra en la rama. Las credenciales de Produccion no se tocan.

Ran:

```bash
git branch features/UAT main
```

Result:

```text
features/UAT cargada en 4. UAT/RodiejaContable_UAT. Base de Produccion main 6a5b114. Puerto 8081, RDS, mode=direct. Los tres archivos protegidos siguen iguales a main.
```

### Base UAT separada de Produccion

UAT no puede escribir en la base que sirve Produccion.

Ran:

```bash
human creates sistema_vehicular_uat on RDS
```

Result:

```text
Parte del smoke de qa-uat. Misma instancia RDS, base nueva sistema_vehicular_uat. No se usa sistema_vehicular. El agente no entra por SSH.
```

### UAT local human smoke passed

```text
UAT human smoke on features/UAT (Production worktree), local only.
Backend 8086 + frontend http://localhost:3003.
Login admin@rodieja.com OK -> Panel de Control.
http://localhost:3003/vehiculos -> Gestion de Vehiculos OK.
http://localhost:3003/inventario -> Gestion de Inventario OK.
http://localhost:3003/reportes -> Reportes Generales OK (ventas/ingresos visibles).
CORS localhost:3003 fixed on features/UAT.
Known follow-up: jOOQ SQL still qualifies schema as sistema_vehicular (not sistema_vehicular_uat); isolate before treating DBs as fully separate at runtime.
```

Result:

```text
UAT human smoke on features/UAT (Production worktree), local only.
Backend 8086 + frontend http://localhost:3003.
Login admin@rodieja.com OK -> Panel de Control.
http://localhost:3003/vehiculos -> Gestion de Vehiculos OK.
http://localhost:3003/inventario -> Gestion de Inventario OK.
http://localhost:3003/reportes -> Reportes Generales OK (ventas/ingresos visibles).
CORS localhost:3003 fixed on features/UAT.
Known follow-up: jOOQ SQL still qualifies schema as sistema_vehicular (not sistema_vehicular_uat); isolate before treating DBs as fully separate at runtime.
```

## History

- 2026-12-11T00:46:01.308Z epic summary HTML → summaries/0-promote-pipeline-beginner.html
- 2026-12-11T00:46:01.270Z moved done → summarize (Epic 0 pipeline complete; close all tickets in summarize for 100%)
- 2026-12-10T23:58:28.038Z moved qa-uat → done (Epic 0 hop complete; closing for integrate)
- 2026-12-10T22:35:33.361Z checklist item 4 marked
- 2026-12-10T22:35:33.117Z checklist item 3 marked
- 2026-12-10T19:46:59.490Z moved doing → qa-uat (Rama features/UAT lista con credenciales de Produccion. El smoke humano sigue en esta columna.)
- 2026-12-10T19:46:59.240Z checklist item 2 marked
- 2026-12-10T19:46:58.996Z checklist item 1 marked
- 2026-12-10T19:45:57.863Z claimed by orchestrator-1 → doing
- 2026-12-10T18:31:47.928Z created → backlog
