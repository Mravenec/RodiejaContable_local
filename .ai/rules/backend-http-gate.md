---
description: Backend testing — layers, restart, src/test/java/.../http 2xx; unit tests when needed
alwaysApply: true
---

# Backend HTTP gate + unit tests

Before marking `.http` green / `http_ok: true`:

The ticket must already be in **`testing`** (never prove `.http` while still in `doing`).

1. **Layers complete** (never invert) — this is `doing` work:
   `JOOQ codegen` → `IRepository` → `Repository` → `IService` → `Service` → `IController` → `Controller`
2. **`move testing`**
3. **Stop** any running Spring Boot process for this app (stale JVM will not serve new controllers).
4. If schema changed: `mvn -Pjooq-codegen generate-sources` against live MariaDB.
5. **Start** a fresh backend: `mvn spring-boot:run` (from `1.backend/<module_name>/`).
6. Hit `.http` under `src/test/java/<package>/http/` until **2xx**, then set `http_ok: true`. Never use `1.backend/<module_name>/http/` at the Maven root.
7. CORS for Vite origins must exist before frontend smoke (`.ai/rules/frontend-api-reach.md`). If this issue adds JWT: `.http` must show **401** without Bearer and **2xx** with Bearer on a protected route (`.ai/rules/jwt-auth.md`). Do not set `http_ok` if protected APIs succeed with no token.
8. **`worktree-finish`** (commit **then** park in `done`) until the rest of the epic is also in `done`. Raw `move done` is refused if the ticket worktree is dirty.

## Unit tests (same testing gate — when needed)

Unit / module tests (`mvn test` → `tests_ok: true`) are part of backend testing **together with** `.http`, not a separate optional hobby.

**When required:**

| Situation | Action |
|---|---|
| `.http` is **not** 2xx | Diagnose: run `mvn test`, add/fix unit tests for the failing layer (repo/service), fix, **restart** backend, retry `.http` |
| New or changed repo/service logic | Prefer writing unit tests before or while proving `.http`; set `tests_ok: true` when they pass |
| Flaky or unclear 4xx/5xx | Do not set `http_ok` until tests and/or logs explain the failure |

**When `.http` is already solid 2xx:** still set `http_ok: true`. Add `tests_ok: true` if tests were run/passed in this issue.

Do not claim GATE_HTTP against an old process, missing layers, or a failing `.http` without investigating (including unit tests when needed).

Layout: `.ai/rules/spring-initializr.md` · Skill: `.ai/skills/backend-http-gate/SKILL.md`
