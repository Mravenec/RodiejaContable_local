/**
 * Harness: Rodieja promote pipeline
 *
 * Columns:
 *   backlog → doing → testing
 *     → local-ready (Local accepted — unlocks Development; NOT final done)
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
const PRE_DONE = new Set([
  "local-ready",
  "testing",
  ...QA_COLUMNS,
  "production",
  "done",
]);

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
          `rodieja-pipeline: orchestrator reaches final done after local-ready / qa-* / production (now in ${ctx.column}). Use --force to skip.`,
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

  return stackDone(ctx);
}

export async function canMoveToSummarize(ctx) {
  return stackSummarize(ctx);
}

export function testingHints(role) {
  if (role === "orchestrator") {
    return [
      "doing = Local work on feature/0.newharness",
      "testing = Local verify",
      "local-ready = Local accepted (unlocks Development) — not final done",
      "qa-development = agent smoke on features/development in 2. development",
      "qa-stage = agent smoke on features/stage in 3. stage",
      "qa-uat = human smoke on features/UAT in 4. UAT (one short instruction at a time)",
      "production = main of 5. Produccion only after UAT passes",
      "done / summarize = only after the promote path for that ticket is complete",
      "If UAT fails: fix in Local, then Development → Stage → UAT again",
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
      "Local parks in local-ready; then qa-development → qa-stage → qa-uat → production → done → summarize.",
    concepts: [
      ...(base.concepts || []),
      {
        term: "local-ready",
        def: "Local work accepted. Unlocks Development. Not the final done — promote QA columns come next.",
      },
      {
        term: "qa-development",
        def: "Agent smoke on features/development. Fix on that branch if it fails.",
      },
      {
        term: "qa-stage",
        def: "Agent smoke on features/stage. Fix on that branch if it fails.",
      },
      {
        term: "qa-uat",
        def: "Human smoke on features/UAT. One short instruction at a time. Failures return to Local first.",
      },
      {
        term: "production",
        def: "Land on production main only after UAT passes. Keep environment credentials.",
      },
    ],
  };
}
