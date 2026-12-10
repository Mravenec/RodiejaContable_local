# Agentes — Rodieja Contable

Coordinación multi-agente con **private.board** (`.linear/`). Este documento alinea el gate, el checklist secuencial y los roles BD → BE → FE con el tablero nuevo. Sin `_linear` y sin API cloud.

## 1. Inicio obligatorio (gate)

**NUNCA** modificar código de producto sin ticket activo.

```bash
cd .linear
node scripts/board.mjs next --role <database|backend|frontend|orchestrator> --epic <n>
node scripts/board.mjs claim <ID> --agent <nombre>
node ../.ai/scripts/worktree-add.mjs <ID>
```

- Issue desbloqueado → solo ese ticket.  
- `next` vacío → no codear producto.  
- `blocked_by` pendiente → detenerse.  
- Excepción: el usuario dice *sin linear*, *bypass linear* o *solo local*.

## 2. Checklist secuencial

1. `checklist-status <ID>` — único ítem `[ ]` pendiente.  
2. Implementar y probar **solo** ese ítem.  
3. `checklist <ID> <n> --agent <nombre>` + `evidence <ID> …`.  
4. Repetir. Luego `move <ID> testing` y verificar ahí.

Prohibido: batch, saltar ítems, marcar al final.

## 3. Roles (BD → BE → FE)

### `role:database`
- Ámbito: `0.BaseDeDatos/` (`sistema_vehicular`).  
- Ciclo: `drop_db.py` → `setup_db.py` → `load_mocks.py`.  
- Gate: `tests_ok` en testing.

### `role:backend`
- Ámbito: `1.Backend/RodiejaContable/`.  
- Orden: IREPO → REPO → ISVC → SVC → ICTRL → CTRL → `.http`.  
- JOOQ: `mvn clean compile -DskipTests` tras cambio de schema.  
- Gate: `.http` 2xx → `http_ok` / `tests_ok` antes del frontend.

### `role:frontend`
- Ámbito: `2.Frontend/RodiejaContable/`.  
- No iniciar sin GATE_HTTP del backend.  
- Gate: `npm start` / `npm run build` → `build_ok`.

### `role:orchestrator`
- Ámbito: `.linear` + promote Local → Development → Stage → UAT → Producción.  
- No escribe features de producto.

## 4. Promote (columnas)

`doing` / `testing` (Local) → `qa-development` → `qa-stage` → `qa-uat` (humano, una instrucción corta) → `production` → `done` → `summarize`.

Development y Stage: smoke del agente; si falla, se corrige en la misma rama.  
UAT: si falla, arreglo en Local y se vuelve a recorrer Development → Stage → UAT.  
Al final: código de app igual en Local `main`, `features/{development,stage,UAT}` y Producción `main` (credenciales por entorno).

## 5. Skills que se conservan

- `skills/database-workflow` — secuencia BD → JOOQ → HTTP.  
- `skills/promote-pipeline` — hops Local → Development → Stage → UAT → Producción con worktrees.  
- Skill `linear-plan-html` — legado de planes HTML; el contrato operativo nuevo es el tablero `.linear` + living summary.

## 6. Fallos del tablero

Si `board.mjs` / API local fallan → **detener** y avisar. No seguir “en invisible” sin mover el tablero.
