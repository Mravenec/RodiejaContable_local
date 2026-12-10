---
description: Forbid Java DTOs — table types are generated JOOQ POJOs only
alwaysApply: true
---

# JOOQ POJOs only — no DTOs (mandatory)

Canonical spec: `.ai/specs/jooq-pojos-no-dto.md`.

**Never** introduce a DTO layer. Table-shaped data in Spring is the generated JOOQ POJO from `…database.jooq.tables.pojos.*`.

## Do / do not

| Do | Do not |
|---|---|
| `mvn -Pjooq-codegen generate-sources` against live MariaDB | Hand-write `AccountDto`, `*Request`, `*Response`, `*VO` for a table |
| IREPO / ISVC / ICTRL signatures use that POJO | Package `dto/`, `dtos/`, MapStruct POJO→DTO |
| Change SQL → reload DB → regenerate | Edit files under `database/jooq/` |
| `@RequestBody` / return type = POJO | Spring Data JPA `@Entity` twins |
| FE `services/` types match POJO JSON keys | Frontend `dto/` remapping layer |
| `I*Service` / `I*Repository` take the POJO or typed values | `Map<String, Object>` parameters (a DTO without a name) or `Map` repository returns |
| Every `XxxService` uses an `I*Repository`; every repository uses JOOQ | Service on `DSLContext` / clients only (allowlist: `services_without_repository` in `.ai/project.yaml`, reason in the spec) |
| Inject `I*` interfaces | Concrete `XxxService` / `XxxRepository` fields |
| Pages call hooks; hooks call services; services do HTTP | Page calling a service that does I/O, or Axios in pages/hooks |
| Flag pre-existing violations as a ticket | "Not ours" — the audit refuses the tree anyway |

## Layer audit (enforced)

`node .ai/scripts/layer-audit.mjs [--root <tree>]` checks all of the above. `worktree-finish`, `worktree-integrate` and `worktree-land-smoke` run it and **refuse** on violations. A new or tightened rule extends the audit and gets a migration ticket for old code in the same change.

## Layer order (never invert)

```text
canonical_sql + schema.dbml
  → MariaDB
  → JOOQ codegen (POJOs)
  → IREPO → REPO → ISVC → SVC → ICTRL → CTRL
  → .http
  → FE services → hooks → pages
```

Health may return a tiny non-table JSON (`status`, `module`). Login may use primitive parameters. Neither is a license to add `*Dto.java`.

Skill: `.ai/skills/jooq-pojos-no-dto/SKILL.md` · codegen: `.ai/rules/backend-jooq.md`
