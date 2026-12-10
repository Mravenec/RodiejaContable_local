/**
 * Harness: Rodieja promote pipeline
 *
 * Extends MariaDB → Spring Boot + JOOQ → React gates for product work, and
 * adds Local → Development → Stage → UAT → Production columns for orchestrator
 * promote tickets. Human smoke lives in `qa-uat` (one short instruction at a time).
 *
 * Columns:
 *   backlog → doing → testing
 *     → qa-development (agent smoke on features/development)
 *     → qa-stage (agent smoke on features/stage)
 *     → qa-uat (human smoke on features/UAT)
 *     → production (main only after UAT passes)
 *     → done → summarize
 *
 * If UAT fails: fix in Local first, then Development → Stage → UAT again.
 */

import {
  canMoveToTesting as stackTesting,
  canMoveToDone as stackDone,
  canMoveToSummarize as stackSummarize,
  testingHints as stackHints,
  summaryProfile as stackProfile,
} from "./mariadb-spring-jooq-react.mjs";

const QA_COLUMNS = ["qa-development", "qa-stage", "qa-uat"];
const PRE_DONE = new Set(["testing", ...QA_COLUMNS, "production", "done"]);

export async function canMoveToTesting(ctx) {
  return stackTesting(ctx);
}

export async function canMoveToDone(ctx) {
  if (ctx.force) return { ok: true };

  const role = ctx.meta?.role;
  if (role === "orchestrator") {
    if (!PRE_DONE.has(ctx.column)) {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: orchestrator reaches done after testing / qa-* / production (now in ${ctx.column}). Use --force to skip.`,
      };
    }
    const { checklistSummary } = await import("../scripts/lib/checklist.mjs");
    const { total, pending } = checklistSummary(ctx.body);
    if (total > 0 && pending > 0) {
      return {
        ok: false,
        reason: `Checklist incomplete (${total - pending}/${total}). Finish verification before done.`,
      };
    }
    return { ok: true };
  }

  // Product roles keep the stack gate (testing → done with flags).
  return stackDone(ctx);
}

export async function canMoveToSummarize(ctx) {
  return stackSummarize(ctx);
}

export function testingHints(role) {
  if (role === "orchestrator") {
    return [
      "doing = Local work on feature/0.newharness (keep existing rules/skills/specs)",
      "testing = Local verify before promote",
      "qa-development = agent smoke on features/development in 2. development",
      "qa-stage = agent smoke on features/stage in 3. stage",
      "qa-uat = human smoke on features/UAT in 4. UAT (one short instruction at a time)",
      "production = main of 5. Produccion only after UAT passes",
      "If UAT fails: fix in Local, then Development → Stage → UAT again",
      "When every environment is current: Local main, features/{development,stage,UAT}, and production main match on app code",
    ];
  }
  return stackHints(role);
}

export function summaryProfile() {
  const base = stackProfile();
  return {
    ...base,
    id: "rodieja-pipeline",
    label: "Rodieja · Local → Production",
    tagline:
      "Same stack gates as MariaDB/Spring/JOOQ/React, plus promote columns through Development, Stage, UAT, and Production.",
    concepts: [
      ...(base.concepts || []),
      {
        term: "qa-development",
        def: "Agent smoke on features/development. Fix on that branch if it fails, then retry before Stage.",
      },
      {
        term: "qa-stage",
        def: "Agent smoke on features/stage. Fix on that branch if it fails, then retry before UAT.",
      },
      {
        term: "qa-uat",
        def: "Human smoke on features/UAT. Guide one short instruction at a time. Failures return to Local first.",
      },
      {
        term: "production",
        def: "Land on production main only after UAT passes. Keep environment credentials. App code matches Local and promote branches.",
      },
    ],
  };
}
