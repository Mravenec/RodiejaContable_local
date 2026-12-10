# Layered stack

Never invert:

`0.database` (if schema) → JOOQ → IREPO → REPO → ISVC → SVC → ICTRL → CTRL → `.http` → FE `services` → `hooks` → `pages`

- Backend injects interfaces only.
- Frontend waits GATE_HTTP **and** must reach the API from the Vite origin (CORS / proxy — `.ai/rules/frontend-api-reach.md`). Do not set `build_ok` on Network Error. Product pages use **progressive disclosure** (one job per screen — `.ai/rules/progressive-disclosure.md`).
- One checklist item at a time: finish it, mark it on `.linear` immediately, then start the next. Never mark the whole list at the end.
- Implement in `doing`. **Move to `testing` before verification.** If verification fails: `fail` or `move doing --reason "…"` (claim kept from testing), fix, then `move testing` again. After flags pass, `worktree-finish` (commit then park). The living HTML refreshes on every move. When **every** ticket is in `done`, agents `worktree-integrate` (prunes ticket folders; fails if leftovers remain), then `summarize` + `handoff` (git line + smoke note), then `worktree-push` (drops `_epic` and leftover ticket folders).
- Any `0.database/canonical_sql/` change → update `3.diagrams/0.database/dbdiagram/schema.dbml` (paste into https://dbdiagram.io).
- Backend package/layer change → update PlantUML under `3.diagrams/1.backend/` in the same checklist item.
- Frontend tree change → update Mermaid under `3.diagrams/2.frontend/` in the same checklist item.
- Backend Maven tree is a [start.spring.io](https://start.spring.io/) unzip into `1.backend/<module_name>/` (`.ai/rules/spring-initializr.md`). **JOOQ POJOs only — no Java DTOs** (`.ai/rules/jooq-pojos-no-dto.md`) + `I*` layers + English `/** */` Javadoc. No `Map` bodies into `I*Service` / `I*Repository`; no service without an `I*Repository`; pages call hooks, never services that do I/O.
- **Layer audit:** `node .ai/scripts/layer-audit.mjs [--root <tree>]` checks those rules in code. `worktree-finish`, `worktree-integrate` and `worktree-land-smoke` refuse on violations. Flag pre-existing violations as tickets; a new rule extends the audit and gets a migration ticket (`.ai/specs/jooq-pojos-no-dto.md`).
- `.http` files live only at `1.backend/<module_name>/src/test/java/<package>/http/` — never `1.backend/<module_name>/http/`.
- Before `.http`: JOOQ→CTRL complete, **stop stale Spring Boot, restart**, then prove 2xx (`.ai/rules/backend-http-gate.md`).
- Authenticated `/api/**` uses JWT Bearer (Health stays public) — `.ai/rules/jwt-auth.md`.
- Module folders: `1.backend/<module_name>/` and `2.frontend/<module_name>/` from `.ai/project.yaml` — **never** `appProject` (`.ai/rules/module-name.md`).
- Large briefs: orchestrate all epics/tickets first (`.ai/rules/orchestrate-first.md`).
- After `claim`, **required** `.worktrees/{n}-{slug}/{ISSUE_ID}` on `ticket/{n}-{slug}/{ISSUE_ID}` (`.ai/rules/worktrees.md`). Extra folders do **not** invert layers. One MariaDB and one Spring `8080` unless a ticket explicitly adds a named extra DB. SQL + DBML + JOOQ stay serial (`blocked_by`). `worktree-add` uses the committed dep branch (including other epics). When every ticket is in `done`, agents merge into `feature/{n}-{slug}` (`worktree-integrate`, then prune ticket folders), smoke, `handoff`, then `worktree-push`.

Diagrams live only in `3.diagrams/` (`.ai/rules/diagrams.md`).
