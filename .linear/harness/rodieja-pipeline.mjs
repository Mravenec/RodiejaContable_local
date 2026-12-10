/**
 * Harness: Rodieja promote pipeline
 *
 * Columns:
 *   backlog → doing → testing (AI test)
 *     → smoke-local (human smoke on Local, one instruction at a time)
 *     → local-ready (human accepted Local — unlocks Development; NOT final done)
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
      "doing = implement on the ticket branch",
      "testing = AI test on that branch",
      "smoke-local = human smoke on Local, one paragraph per instruction, before local-ready",
      "Epic 0 only: human waived smoke-local for this deployment build. Repair tickets after it: guide smoke-local; one ticket does not approve another",
      "local-ready = human accepted Local (unlocks the next environment) — not final done",
      "qa-development = agent smoke on features/development in 2. development",
      "qa-stage = agent smoke on features/stage in 3. stage",
      "qa-uat = human smoke on features/UAT, one paragraph per instruction. First the human creates RDS database sistema_vehicular_uat. Agents do not SSH. Do not use production sistema_vehicular",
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
      "AI tests in testing. Human smoke sits in smoke-local. After it passes, local-ready, then qa-development → qa-stage → qa-uat → production → done → summarize.",
    concepts: [
      ...(base.concepts || []),
      {
        term: "smoke-local",
        def: "Human smoke on Local before local-ready. One paragraph per instruction. Several tickets wait here until each one is approved. Epic 0 (this deployment build) waived that guide once. Repair tickets do not.",
      },
      {
        term: "local-ready",
        def: "Human accepted the Local smoke. Unlocks the next environment. Not the final done.",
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
        def: "Human smoke on features/UAT. One paragraph per instruction. The human first creates RDS database sistema_vehicular_uat on the production host, separate from sistema_vehicular. Agents do not SSH. Failures return to Local first.",
      },
      {
        term: "production",
        def: "Land on production main only after UAT passes. Keep environment credentials.",
      },
    ],
  };
}
