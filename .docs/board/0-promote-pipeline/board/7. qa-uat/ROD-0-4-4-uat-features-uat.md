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

- [x] Crear `features/UAT` en el repo de Producción
- [x] Cargarla en `4. UAT/RodiejaContable_UAT`
- [ ] Mover este ticket a `qa-uat` y guiar el smoke, una instrucción por vez
- [ ] Si falla, corregir desde Local y volver a recorrer Development, Stage y `qa-uat`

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

## History

- 2026-12-10T19:46:59.490Z moved doing → qa-uat (Rama features/UAT lista con credenciales de Produccion. El smoke humano sigue en esta columna.)
- 2026-12-10T19:46:59.240Z checklist item 2 marked
- 2026-12-10T19:46:58.996Z checklist item 1 marked
- 2026-12-10T19:45:57.863Z claimed by orchestrator-1 → doing
- 2026-12-10T18:31:47.928Z created → backlog
