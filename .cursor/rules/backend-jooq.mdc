---
description: JOOQ codegen POJOs from live MariaDB — no hand table DTOs
alwaysApply: true
---

# JOOQ

After MariaDB matches `0.database/canonical_sql/`:

```bash
cd 1.backend/<module_name>
mvn -Pjooq-codegen generate-sources
```

Use generated `…database.jooq.tables.pojos.*`. **No Java DTOs** — spec `.ai/specs/jooq-pojos-no-dto.md`, rule `.ai/rules/jooq-pojos-no-dto.md`. Do **not** invent table DTOs by hand. Do **not** hand-edit generated JOOQ sources — change SQL, reload the DB, regenerate.

Codegen writes into `src/main/java` under package `…database.jooq` (same as the example apps). Keep the `jooq-codegen` Maven profile so day-to-day `mvn compile` does not require MariaDB.

Then implement **IREPO → REPO → ISVC → SVC → ICTRL → CTRL** with English `/** */` Javadoc. Inject interfaces only. Before `.http`: stop any running Spring Boot and start a fresh process (`.ai/rules/backend-http-gate.md`).

Layout: `.ai/rules/spring-initializr.md`
