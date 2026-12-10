# Skill — JOOQ POJOs only (no DTOs)

Use when writing or reviewing Java under `1.backend/<module_name>/`, JOOQ codegen, or any type that would sit between MariaDB and the controller.

## Goal

Agents on this harness (day-0 clones included) **never** add DTO classes. Table types are **only** generated JOOQ POJOs.

## Steps

1. Schema lives in `0.database/canonical_sql/` (+ `schema.dbml` same item).
2. Load MariaDB (`setup_db` / `ensure_db`).
3. From `1.backend/<module_name>/`: `mvn -Pjooq-codegen generate-sources`.
4. Import `com.<short>.<module_name>.database.jooq.tables.pojos.<Name>`.
5. IREPO → REPO → ISVC → SVC → ICTRL → CTRL take and return that POJO (`Optional` / `List` allowed).
6. `.http` and React `services` → `hooks` → `pages` consume the same JSON (pages call hooks, never a service that does I/O).
7. Before `worktree-finish`: `node .ai/scripts/layer-audit.mjs --root <ticket folder>` → `ok: true`. Finish, integrate and land smoke refuse otherwise.

## Do not

- Create `dto/`, `*Dto.java`, `*DTO.java`, table-shaped `*Request` / `*Response`
- Pass `Map<String, Object>` into an `I*Service` / `I*Repository` (a DTO without a name) or return a `Map` from a repository
- Write a service without an `I*Repository` (allowlist only for services that read no table — `services_without_repository` in `.ai/project.yaml`, reason in the spec)
- Inject concrete `XxxService` / `XxxRepository` types
- MapStruct / copies of POJO fields into another Java type
- Hand-edit `database/jooq/`
- Use JPA entities
- “Temporary” DTOs before codegen — wait for POJOs
- Skip a violation because an earlier ticket wrote it — flag it as a ticket

## Review sniff

`node .ai/scripts/layer-audit.mjs` names every violation with its rule id. If it reports product DTOs or `Map` bodies, **delete them** and use the POJO or typed values.

Spec: `.ai/specs/jooq-pojos-no-dto.md` · rule: `.ai/rules/jooq-pojos-no-dto.md` · codegen: `.ai/rules/backend-jooq.md`
