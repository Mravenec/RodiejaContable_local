/**
 * Harness: MariaDB → Spring Boot + JOOQ → React
 *
 * Generic stack policy (no company/product names).
 * Agents implement in `doing`, then `move testing`, verify locally, set flags,
 * `move done`, and wait. Summarize only after every ticket in the epic is in `done`.
 * Beginner HTML (column `summarize`) uses summaryProfile().
 *
 * Flags:
 *   database → tests_ok
 *   backend  → tests_ok and/or http_ok  (+ jooq_ok recommended after schema change)
 *   frontend → build_ok
 *
 * Layer order (document in issue checklists):
 *   SQL/BD → JOOQ → IREPO → REPO → ISVC → SVC → ICTRL → CTRL → .http → FE
 */

import {
  canMoveToTesting as neutralTesting,
  canMoveToDone as neutralDone,
  canMoveToSummarize as neutralSummarize,
} from "./neutral.mjs";

export async function canMoveToTesting(ctx) {
  return neutralTesting(ctx);
}

export async function canMoveToDone(ctx) {
  const base = await neutralDone(ctx);
  if (!base.ok) return base;
  if (ctx.force) return { ok: true };

  const role = ctx.meta?.role;

  if (role === "database") {
    if (ctx.meta?.tests_ok !== true) {
      return {
        ok: false,
        reason:
          "mariadb-spring-jooq-react: database role requires tests_ok: true after setup/verify, or --force.",
      };
    }
  }

  if (role === "backend") {
    if (ctx.meta?.tests_ok !== true && ctx.meta?.http_ok !== true) {
      return {
        ok: false,
        reason:
          "mariadb-spring-jooq-react: backend requires tests_ok and/or http_ok after JOOQ→layers→.http, or --force.",
      };
    }
  }

  if (role === "frontend") {
    if (ctx.meta?.build_ok !== true) {
      return {
        ok: false,
        reason:
          "mariadb-spring-jooq-react: frontend requires build_ok: true after GATE_HTTP + build/smoke, or --force.",
      };
    }
  }

  return { ok: true };
}

export async function canMoveToSummarize(ctx) {
  return neutralSummarize(ctx);
}

export function testingHints(role) {
  const map = {
    database: [
      "python 0.database/scripts/ensure_db.py (create or start; set real DB name in .env)",
      "Merge SQL into 0.database/canonical_sql/",
      "python 0.database/scripts/setup_db.py (drop_db only if human approved wipe)",
      "Set tests_ok: true",
    ],
    backend: [
      "Scaffold 1.backend/<module_name>/ from start.spring.io (Maven, Java 21, web+jooq+mariadb)",
      "After schema: JOOQ codegen against live MariaDB (…database.jooq POJOs)",
      "Order: IRepository → Repository → IService → Service → IController → Controller with English Javadoc",
      "Stop any running spring-boot:run; start fresh mvn spring-boot:run",
      "Prove API with src/test/java/<package>/http/*.http 2xx → http_ok: true",
      "If .http not 2xx (or logic needs check): mvn test / unit tests → fix → restart → retry .http; set tests_ok: true when green",
      "Optional: jooq_ok: true after codegen",
    ],
    frontend: [
      "Wait GATE_HTTP (backend .http green)",
      "services/ → hooks/ → pages/ (no raw api in pages)",
      "Scaffold under 2.frontend/<module_name>/ (never appProject); Node 20.19+ or pin Vite 5",
      "npm run build (or smoke) → build_ok: true",
    ],
    orchestrator: [
      "Create journey + epic + issues with blocked_by chain",
      "For large briefs: create EVERY epic + ticket before agents code",
      "Drive next/claim hygiene; no product feature code",
      "Park tickets in done until the whole epic is done, then move to summarize (one HTML; ticket sections)",
    ],
  };
  return map[role] || ["Implement in doing, verify in testing, park in done, summarize the epic only when every ticket is done"];
}

export function summaryProfile() {
  return {
    id: "mariadb-spring-jooq-react",
    label: "MariaDB · Spring Boot · JOOQ · React",
    tagline: "Layered full-stack harness with private.board gates.",
    forWhom:
      "You are new to this harness language. Words like JOOQ, GATE_HTTP, IREPO, or summarize may be unfamiliar — this page explains them in plain English using only this ticket’s work.",
    howToRead: [
      "Read Basic concepts once (MariaDB, JOOQ, layers, gates).",
      "Skim Stack layers so you know which folder each role touches.",
      "Open What was built on each ticket: SQL, JOOQ, I* layers, .http status, React, compact HTML — those windows are this change, not a copied glossary.",
      "Walk the checklist as numbered steps — that is the real work contract.",
      "Use How you can verify to confirm without reading the whole tree first.",
    ],
    concepts: [
      {
        term: "MariaDB (0.database)",
        def: "The real database. SQL lives in canonical_sql/. Scripts create/start the container and load schema. Agents do not invent fake data stores.",
      },
      {
        term: "JOOQ",
        def: "A tool that reads your live tables and generates Java classes (POJOs). Backend code must use those generated types — never hand-write table DTOs.",
      },
      {
        term: "Spring layers",
        def: "Strict order: JOOQ POJOs → repository interfaces → repositories → service interfaces → services → controller interfaces → controllers → .http under src/test/java/.../http that prove the API. English Javadoc on every I* layer.",
      },
      {
        term: "GATE_HTTP",
        def: "Frontend must wait until backend .http requests return success (2xx). That proof unlocks UI work.",
      },
      {
        term: "React path",
        def: "Frontend order is services (HTTP clients) → hooks → pages. Pages should not call raw HTTP helpers directly.",
      },
      {
        term: "Summarize",
        def: "Final wrap-up column. The living HTML grew from the first claim/move (all tickets, including testing → doing). After every ticket is in done, this column plus handoff store the git command and Supervisor / Manager note.",
      },
      {
        term: "Evidence",
        def: "Compact fenced snippets on the ticket (## Evidence): SQL, JOOQ, IRepository/Repository, .http request+status, Axios/hook/page, HTML preview. Without them every epic summary looks the same.",
      },
    ],
    layers: [
      {
        path: "0.database/",
        why: "Schema and DB lifecycle (ensure_db / setup_db). Role: database.",
      },
      {
        path: "1.backend/<module_name>/ (start.spring.io Maven · JOOQ → IREPO → … → CTRL → src/test/java/.../http)",
        why: "API and business rules. Role: backend. codegen after schema changes. Name from .ai/project.yaml.",
      },
      {
        path: "2.frontend/<module_name>/ (services → hooks → pages)",
        why: "UI after GATE_HTTP. Role: frontend. Same module_name as backend.",
      },
      {
        path: ".linear/",
        why: "Private board (issues, claims, %). Role: orchestrator for board hygiene.",
      },
      {
        path: ".docs/journey/",
        why: "Human-readable epic story; stays aligned with board outcomes.",
      },
    ],
    layersNote:
      "Never invert the chain: database (if schema changed) → JOOQ → backend layers → .http → frontend.",
    boardFlow: [
      "backlog — waiting",
      "doing — implement one checklist item at a time (no verification yet)",
      "testing — run role verification and set flags",
      "done — flags set (tests_ok / http_ok / build_ok); wait until the whole epic is done",
      "summarize — wrap-up: living HTML already grew; git + Supervisor / Manager via handoff (this page)",
    ],
    roleExplain: {
      orchestrator:
        "Creates the journey/epic/issues (all of them first on large briefs) and keeps next/claim healthy. Does not write product features.",
      database:
        "Owns SQL and DB scripts under 0.database/. Sets tests_ok after a real setup/verify.",
      backend:
        "Owns Spring + JOOQ under 1.backend/<module_name>/. Proves the API with .http (http_ok) and/or tests (tests_ok).",
      frontend:
        "Owns React under 2.frontend/<module_name>/. Starts only after GATE_HTTP; ends with build_ok.",
    },
    verifyHints: {
      database: [
        "Confirm SQL was merged into 0.database/canonical_sql/.",
        "Run ensure_db / setup_db as documented for this environment.",
        "Issue frontmatter should show tests_ok: true.",
      ],
      backend: [
        "If schema changed, JOOQ codegen should have been run against the live DB.",
        "Confirm layer order was respected (no skipping to controllers first).",
        "Confirm old Spring Boot was stopped and a fresh process started before .http.",
        "Hit src/test/java/<package>/http/*.http until 2xx; if not 2xx, run/add unit tests (mvn test), fix, restart, retry.",
        "Confirm http_ok and tests_ok in frontmatter when each applied.",
      ],
      frontend: [
        "Confirm GATE_HTTP was satisfied before UI work started.",
        "Check services → hooks → pages structure.",
        "Run the frontend build; frontmatter should show build_ok: true.",
      ],
      orchestrator: [
        "Confirm epic/journey files exist and issues have a blocked_by chain that matches layer order.",
        "Confirm this ticket reached done, then summarize only after every epic ticket is in done. Living HTML is under summaries/<n>-<slug>-beginner.html (Open living summary). Wrap-up: handoff records git + Supervisor / Manager.",
      ],
      default: [
        "Open the issue Markdown and compare checklist text to this page.",
        "Confirm harness flags for the role are present when required.",
      ],
    },
    verifyCommands: {
      database: [
        "python 0.database/scripts/ensure_db.py",
        "python 0.database/scripts/setup_db.py",
      ],
      backend: [
      "cd 1.backend/<module_name>",
      "mvn -Pjooq-codegen generate-sources",
      "mvn test",
      "mvn spring-boot:run",
      ],
      frontend: [
        "cd 2.frontend/<module_name>",
        "npm install",
        "npm run build",
      ],
    },
    evidenceWindows: {
      database: [
        "SQL (canonical_sql file + compact ALTER/CREATE)",
        "Command (ensure_db / setup_db)",
        "Tests / DESCRIBE result (tests_ok)",
        "DBML twin (schema.dbml snippet)",
      ],
      backend: [
        "JOOQ codegen command + result (mvn -Pjooq-codegen)",
        "JOOQ POJO / generated field",
        "IRepository",
        "Repository",
        "IService",
        "Service",
        "IController",
        "Controller",
        "Unit test snippet if mvn test ran",
        ".http request",
        "HTTP result (status/body; 401 then 2xx if JWT)",
        "What you edited if .http failed, then why it passed",
      ],
      frontend: [
        "API service (Axios / interceptor)",
        "Hook",
        "Page / JSX",
        "Compact HTML preview of the screen",
        "Mermaid twin if the tree changed",
      ],
      orchestrator: [
        "Journey or board snippet that defined the tickets",
      ],
    },
    faq: [
      {
        q: "What is JOOQ in one sentence?",
        a: "It turns your MariaDB tables into generated Java classes so the backend talks to the database safely.",
      },
      {
        q: "Why can’t frontend start earlier?",
        a: "Because GATE_HTTP means the API contract is proven. Building screens against an unfinished API causes rework.",
      },
      {
        q: "Why summarize after done?",
        a: "Done is for agents and flags. Tickets stay in done until the whole epic is done. The HTML is living from the first claim/move. Then summarize is wrap-up; handoff stores the git command and Supervisor / Manager note.",
      },
      {
        q: "Where do .http files go?",
        a: "Inside the Maven test tree: 1.backend/<module_name>/src/test/java/<package>/http/. Not next to pom.xml. SQL stays in 0.database/canonical_sql/.",
      },
      {
        q: "Where is the board of record?",
        a: "Only under .linear/ on disk (UI brand private.board). No cloud issue-tracker API is required.",
      },
    ],
  };
}
