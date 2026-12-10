# Spec — JOOQ POJOs only (no DTOs)

Neutral harness. Persistence and HTTP table-shaped payloads use **generated JOOQ POJOs**. Hand-written DTO layers are a **spec failure**.

This encodes the failure seen when a product clone invented `dto/` / `*Dto.java` instead of `…database.jooq.tables.pojos.*`.

## Failures this spec encodes

1. **Table DTO invented by hand.** Any Java type that copies a MariaDB table (fields, JSON body, or layer transfer) that is not the codegen POJO is forbidden.
2. **`dto/` (or `model/dto`) package.** Do not add `dto`, `dtos`, `payload`, or `view` packages whose types mirror tables.
3. **`*Dto` / `*DTO` / `*Request` / `*Response` / `*VO` as table copies.** Names such as `AccountDto`, `AccountRequest`, `AccountResponse` are forbidden when they represent a table row. Use the generated `Account` (or whatever JOOQ named the POJO).
4. **MapStruct / ModelMapper / manual POJO→DTO mappers.** Controllers, services, and repositories pass the **same** generated POJO (or `Optional` / `List` of it).
5. **Hand-edited JOOQ sources.** Change SQL under `0.database/canonical_sql/`, reload MariaDB, run `mvn -Pjooq-codegen generate-sources`. Never edit files under `database/jooq/`.
6. **JPA / Hibernate entities as a stand-in.** JOOQ is the only persistence API. No `@Entity` table twins.
7. **Skipping codegen.** If the table exists in MariaDB, the POJO must come from codegen before IREPO. Do not sketch a DTO “until JOOQ is ready.”
8. **`Map` as a hidden DTO.** A `Map<String, Object>` (or any `Map`) parameter on an `I*Service` / `I*Repository` method, or a `Map` return from an `I*Repository`, is a DTO without a class name. Pass the POJO or typed values (`long id`, `String signature`, `List<String>` in a fixed order). Controllers bind request bodies to the POJO or to `@RequestParam` / `@PathVariable` primitives.
9. **Service without a repository.** Every `service/XxxService` reads or writes through an `I*Repository`, and every repository uses the generated JOOQ types. A service that talks to `DSLContext`, a client, or another service only is skipping a layer. The only exception is a service that reads no table at all, listed in `.ai/project.yaml` → `services_without_repository` with its reason below.
10. **Concrete injection.** Services and controllers inject `I*` interfaces, never `XxxService` / `XxxRepository` / clients by concrete type.
11. **Pages calling services.** A React page that calls a `services/` function doing I/O (HTTP, wallet transaction) or imports the API client skips the hook layer. Pages call hooks; hooks call services; only services do HTTP.
12. **Violations older than the rule.** A rule added after code exists does not fix that code. Old violations stay until someone audits and migrates them.

## When it applies

| Stage | DTOs? |
|---|---|
| Day zero / Health-only | **No** table DTOs. Health JSON may be a tiny non-table shape (`status`, `module`) — not a `HealthDto` table twin. |
| First domain table | **Yes, this spec.** Codegen first, then IREPO uses the POJO. |
| JWT / login | Credential **columns** live on the account (or ticket-named) **JOOQ POJO**. Login may take primitive method parameters (`String email`, `String password`). Do **not** add `LoginRequestDto`. |

## Required shape (backend)

```text
0.database/canonical_sql/  +  3.diagrams/0.database/dbdiagram/schema.dbml
  → live MariaDB (setup_db / ensure_db)
  → mvn -Pjooq-codegen generate-sources
  → …database.jooq.tables.pojos.*   ← the only table types
  → IXxxRepository → XxxRepository   (POJO in, POJO out)
  → IXxxService → XxxService
  → IXxxController → XxxController   (@RequestBody / return type = POJO)
  → src/test/java/<package>/http/*.http
  → FE services → hooks → pages
```

Maven stays Initializr: `web` · `jooq` · `mariadb` · `jdbc`. No Spring Data JPA.

## Allowed (not a DTO layer)

- Generated POJOs, `Table` / `Record` types used **inside** the repository implementation.
- Primitive / `String` / id parameters on a method.
- Health JSON that is not a table.
- Frontend TypeScript types in `services/` that **match JSON field names of the POJO**. Do not add a frontend `dto/` folder that remaps those fields.

Also allowed: service **return** envelopes that are not tables (a transaction payload to sign, a balance, a checklist that carries POJOs) and a fetched RPC `JsonNode` — the audit checks parameters and repository returns, not those envelopes.

## Services without a repository (allowlist)

`.ai/project.yaml`:

```yaml
services_without_repository:
  - JwtService
```

| Entry | Reason |
|---|---|
| `JwtService` | Signs and verifies HS256 tokens from `JWT_SECRET`; reads no table. Accounts load through `IAuthService` and its repository. |

Keep the list short. Every new entry needs a row here in the same change. "It was easier" is not a reason — add the repository and its POJOs instead.

## Frontend

React does not invent a second Java model. Axios/fetch types describe the same JSON the controller already serializes from the POJO. Layers stay `services` → `hooks` → `pages`:

- **services/** own HTTP (`apiClient`, Axios) and wallet transaction builders.
- **hooks/** call services and expose state plus actions (`save`, `approve`, `payDeposit`).
- **pages/** call hooks. A page may import types and pure helpers from `services/` (formatters, URL builders, constants) and `axios.isAxiosError` for error text, never a service function that does I/O.

## Layer audit (enforced)

The rules above are checked in code, not only in prose:

```bash
node .ai/scripts/layer-audit.mjs                      # primary checkout
node .ai/scripts/layer-audit.mjs --root <worktree>    # a ticket folder or _epic
```

| Rule id | Fails when |
|---|---|
| `dto-class` · `dto-package` | `*Dto` / `*DTO` / `*Request` / `*Response` / `*VO` / `*Payload` classes, or `dto` / `dtos` / `payload` / `vo` packages outside `database/jooq` |
| `map-param` · `repository-map-return` | failures 8 |
| `service-without-repository` · `repository-without-jooq` | failure 9 |
| `concrete-injection` | failure 10 |
| `dslcontext-outside-repository` · `jpa` | `DSLContext` outside repositories; JPA imports or dependencies |
| `http-location` | `.http` outside `src/test/java/<package>/http/` |
| `fe-dto-folder` · `fe-page-http` · `fe-direct-http` | frontend `dto/`; failure 11; Axios HTTP calls in pages or hooks |

It runs automatically and **refuses** on any violation:

| Script | When |
|---|---|
| `worktree-finish.mjs` | before the ticket commit — the ticket stays in `testing` |
| `worktree-integrate.mjs` | after merging ticket branches into `_epic`, before persist + prune — fix in `_epic`, commit, re-run |
| `worktree-land-smoke.mjs` | before recording a pass on `main` (`smoke_ok=false`) |

Day zero (`module_name: null`) skips with `ok: true`. Do not bypass the audit by renaming a class; fix the layer.

## Pre-existing violations

When you see a violation that your ticket did not create (a DTO, a `Map` body, a page calling a service), **flag it**: create a board ticket (same epic if it blocks the audit, otherwise a follow-up epic) with `blocked_by` set so the audit can pass. Do not label it "not ours" and move on. The audit will refuse the next finish on that tree anyway.

## When a rule is added or tightened

A new rule applies to the whole tree, not only to new code. In the same change:

1. Extend `layer-audit.mjs` (or the relevant gate) so the rule is checked in code when it can be.
2. Run the audit on `main`. If it fails, create a migration epic/ticket for the old code before calling the rule done.
3. Update every adapter (`.ai` → `.cursor` → `.claude` → `AGENTS.md` / `CLAUDE.md`) and publish the neutral harness (`.ai/rules/harness-publish-map.md`).

## Ticket / evidence

Checklist items that add a table must show codegen (package `…database.jooq.tables.pojos`) in living HTML evidence — not a new `*Dto.java`. Backend and frontend tickets pass the layer audit at `worktree-finish`.

Rule: `.ai/rules/jooq-pojos-no-dto.md` · codegen: `.ai/rules/backend-jooq.md` · skill: `.ai/skills/jooq-pojos-no-dto/SKILL.md`
