# Agentes — Rodieja Contable

Coordinación multi-agente con **private.board** en `.linear/` (sin nube, sin `_linear`).  
Producto: `0.BaseDeDatos/` · `1.Backend/RodiejaContable/` · `2.Frontend/RodiejaContable/`.  
Promote: Local → Development → Stage → UAT → done → next-release → Production → completed → summarize.

## Ramas de ambiente (nunca borrar)

Steady state: los `ticket/…` viven en Local hasta **`done`** tras UAT; al integrar nace **`feature/{n}-{slug}`**, que espera en **`next-release`**, pasa **`production`** y cae en **`completed`**. No se prueban tickets por ambiente en Dev/Stage/UAT. Epic 0 fue la excepción al crear el pipeline. Las tres `features/{…}` son **permanentes**. Spec: `RodiejaContable_Deployment/.agents/specs/promote-unified-feature.md`.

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

`backlog` → `doing` → `testing` → `smoke-local` → `local-ready` → `qa-development` → `qa-stage` → `qa-uat` → **`done`** (tickets) → **`next-release`** (`feature/{}`) → `production` → **`completed`** → `summarize`

- **smoke-local** — smoke **humano por ticket** (aprobar uno no aprueba los demás)
- **qa-*** — smoke del **`feature/{n}-{slug}`** unificado en `features/{…}` (no tickets)
- **done** — tickets del epic tras UAT (aislado por epic)
- **next-release** — solo tarjetas **`feature/{n}-{slug}`**; preguntar corte `release/{MM.DD}`
- **production** — smoke prod + land `main` + export DB → Docker
- **completed** — features ya confirmadas en Producción
- Si UAT falla → Local → Dev → Stage → UAT otra vez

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
- `.agents/skills/promote-pipeline` — Local → … → completed
- `RodiejaContable_Deployment/.agents/skills/cut_next_release` — corte `release/{MM.DD}`
- `.cursor/rules/database-import-export.mdc` — Import/Export Local ≠ Producción

## Cierre de ticket / epic

1. Tickets de ambiente → UAT → **`done`**
2. `worktree-integrate` → `feature/{n}-{slug}` → tarjeta en **`next-release`**
3. Corte / Production smoke → **`completed`** → **`summarize`** / handoff

Detalle del motor: `.linear/AGENTS.md` · cheatsheet: `.linear/info/agent-cheatsheet.md`.
