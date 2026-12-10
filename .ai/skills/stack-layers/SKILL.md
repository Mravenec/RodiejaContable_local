# Skill — stack layers

When implementing product work in this harness:

1. Confirm active epic: `node .linear/scripts/board.mjs epics`
2. Claim next issue for your role
3. After **every** `claim`, **required**: `node .ai/scripts/worktree-add.mjs <ISSUE_ID>` and implement inside `.worktrees/{n}-{slug}/{ISSUE_ID}` on `ticket/{n}-{slug}/{ISSUE_ID}` (shared board — `.ai/rules/worktrees.md`)
4. Respect layer order (see `AGENTS.md`)
5. Do one checklist item, then immediately `checklist <ID> <n>` **in `doing`** — never implement the next item while the previous is still `[ ]`
6. `move … testing` **before** verification; set harness flags in testing; then `worktree-finish` (layer audit, commit, then park)
7. If SQL changed: update `3.diagrams/0.database/dbdiagram/schema.dbml` (same checklist item) — `.ai/skills/dbdiagram/SKILL.md`
8. If backend packages/layers changed: update PlantUML under `3.diagrams/1.backend/` (same checklist item) — `.ai/skills/diagrams/SKILL.md`
9. If frontend tree changed: update Mermaid under `3.diagrams/2.frontend/` (same checklist item) — `.ai/skills/diagrams/SKILL.md`
10. Backend Maven tree: start.spring.io unzip + **JOOQ POJOs only (no DTOs, no `Map` bodies, every service has an `I*Repository`; `node .ai/scripts/layer-audit.mjs`)** + `I*` layers + English Javadoc + **CORS for Vite** — `.ai/skills/spring-initializr/SKILL.md` · `.ai/skills/jooq-pojos-no-dto/SKILL.md`
11. Backend before `.http`: layers in doing; **in testing** restart + `src/test/java/<package>/http/*.http` 2xx; **unit tests when `.http` fails or logic needs check**; if JWT, 401 without Bearer and 2xx with Bearer — `.ai/skills/backend-http-gate/SKILL.md` · `.ai/skills/jwt-auth/SKILL.md`
12. Frontend: Vite proxy and/or CORS; do not set `build_ok` on Network Error — `.ai/skills/frontend-api-reach/SKILL.md`. Product pages: one job per screen — `.ai/skills/progressive-disclosure/SKILL.md`
13. When **every** ticket is in `done`, `worktree-integrate` (agents merge), then `move … summarize`. Then `handoff` so the living HTML stores the git line + Supervisor / Manager smoke note. Then `worktree-push` (publishes `feature/{n}-{slug}`, drops `_epic`).
14. Update `.docs/journey/{n}-{slug}.md` when the epic meaningfully advances
15. Module folders: `1.backend/<module_name>/` and `2.frontend/<module_name>/` from `.ai/project.yaml` — never `appProject`
16. Large briefs: do not claim implementation until all epics/tickets exist (`.ai/rules/orchestrate-first.md`)
17. Worktrees do not invert layers or fork the board; SQL + JOOQ stay serial; wait on dirty parked deps
