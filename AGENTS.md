# Agentes — Rodieja Contable

Coordinación multi-agente con **private.board** en `.linear/` (sin nube, sin `_linear`).  
Producto: `0.BaseDeDatos/` · `1.Backend/RodiejaContable/` · `2.Frontend/RodiejaContable/`.  
Promote: Local → Development → Stage → UAT → Producción (columnas del tablero).

## Inicio obligatorio (toda tarea de producto)

**Antes de editar código de producto**, desde `.linear/`:

```bash
cd .linear
node scripts/board.mjs next --role <database|backend|frontend|orchestrator> --epic <n>
```

- Si hay issue desbloqueado → `claim <ID> --agent <nombre>` → trabajar **solo** ese ticket.
- Tras cada `claim`: `node ../.ai/scripts/worktree-add.mjs <ID>` (carpeta en `.worktrees/{n}-{slug}/`).
- Si `next` vacío → **no codear** producto; orquestar epic/tickets o esperar desbloqueo.
- Si el issue está **bloqueado** (`blocked_by`) → esperar a que el upstream llegue a `done`.

Bypass del tablero **solo** si el humano lo pide explícito (*sin linear*, *bypass linear*, *solo local*).

## Checklist secuencial — un ítem a la vez

```bash
node scripts/board.mjs checklist-status <ID>
# implementar SOLO el siguiente [ ]
node scripts/board.mjs checklist <ID> <n> --agent <nombre>
node scripts/board.mjs evidence <ID> --title "…" --path "file" --lang … --code-file … --agent <nombre>
```

Prohibido: marcar varios ítems a la vez, saltar el pendiente, o codear el siguiente sin marcar el actual.

## Columnas (promote + trabajo)

`backlog` → `doing` → `testing` → `qa-development` → `qa-stage` → `qa-uat` → `production` → `done` → `summarize`

- **doing** — implementar  
- **testing** — verificar en Local  
- **qa-development / qa-stage** — smoke del agente en `features/development` y `features/stage`  
- **qa-uat** — smoke humano (una instrucción corta cada vez) en `features/UAT`  
- **production** — `main` de Producción solo si UAT pasó  
- Si UAT falla → arreglar en Local → Development → Stage → UAT otra vez  

## Roles (BD → BE → FE)

| Rol | Alcance | Gate |
|-----|---------|------|
| `database` | `0.BaseDeDatos/` | drop → setup → load_mocks · `tests_ok` |
| `backend` | `1.Backend/RodiejaContable/` | JOOQ → IREPO…CTRL → `.http` 2xx · `http_ok` / `tests_ok` |
| `frontend` | `2.Frontend/RodiejaContable/` | Espera GATE_HTTP · `npm start` / `build` · `build_ok` |
| `orchestrator` | `.linear` + promote | No inventa features de producto |

Orden de capas: **BD → JOOQ → IREPO → REPO → ISVC → SVC → ICTRL → CTRL → `.http` → FE**.

## Skills de producto / promote que se conservan

- `.agents/skills/database-workflow` — pipeline BD → JOOQ → HTTP  
- `.agents/skills/promote-pipeline` — Local → Development → Stage → UAT → Producción  
- `.cursor/rules/database-import-export.mdc` — Import/Export Local ≠ Producción  

## Cierre de ticket / epic

1. Ticket → `testing` → verificar → `node ../.ai/scripts/worktree-finish.mjs <ID> --agent <nombre>`  
2. Cuando **todos** los tickets del epic están en `done`: `worktree-integrate` → `handoff` → `worktree-push`  
3. Resumen vivo: `epics/<n>-<slug>/summaries/<n>-<slug>-beginner.html` (hasta Producción en el epic de promote)

Detalle del motor: `.linear/AGENTS.md` · cheatsheet: `.linear/info/agent-cheatsheet.md`.
