/**
 * Harness: Rodieja promote pipeline
 *
 * Columns:
 *   backlog → doing → testing (AI)
 *     → smoke-local (human, per ticket)
 *     → local-ready → qa-development → qa-stage → qa-uat
 *     → done (env tickets park, per epic)
 *     → next-release (feature/{n}-{slug} cards only)
 *     → production → completed → summarize
 *
 * Steady state: smoke ticket/* only on Local; Dev/Stage/UAT smoke feature/{n}-{slug}.
 * Epic 0 was the one-time pipeline-build exception.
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
  "done",
  "next-release",
  "production",
  "completed",
]);

export async function canMoveToTesting(ctx) {
  return stackTesting(ctx);
}

export async function canMoveToDone(ctx) {
  if (ctx.force) return { ok: true };

  const role = ctx.meta?.role;
  if (role === "orchestrator") {
    if (!PRE_DONE.has(ctx.column) && ctx.column !== "done") {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: orchestrator parks env tickets in done after qa-uat (now in ${ctx.column}). Use --force to skip.`,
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
      "testing = AI test on that ticket",
      "smoke-local = human smoke PER TICKET on Local; one approval does not approve another",
      "qa-* = smoke unified feature/{n}-{slug} on features/{development,stage,UAT} — not ticket/*",
      "done = env tickets park here after UAT (per epic)",
      "next-release = feature/{n}-{slug} cards only; ask human to cut release/{MM.DD}",
      "production = human Production smoke; land release/{MM.DD} → main; refresh local DBs",
      "completed = features confirmed in Production",
      "summarize = epic wrap-up",
      "Epic 0 was pipeline-build exception; steady state follows promote-unified-feature spec",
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
      "Tickets → done after UAT. feature/{n}-{slug} waits in next-release → production → completed → summarize.",
    concepts: [
      ...(base.concepts || []),
      {
        term: "smoke-local",
        def: "Human smoke on Local PER TICKET. Approving one ticket does not approve another.",
      },
      {
        term: "done",
        def: "Env/product tickets park here after UAT (per epic). Integrate runs when tickets are done; then the feature card enters next-release.",
      },
      {
        term: "next-release",
        def: "Queue of feature/{n}-{slug} cards only — not env tickets. Ask human to cut release/{MM.DD}.",
      },
      {
        term: "production",
        def: "Human Production smoke and land of release/{MM.DD} onto main. Refresh local Docker DBs from Production dump.",
      },
      {
        term: "completed",
        def: "Features confirmed landed in Production. Then summarize.",
      },
    ],
  };
}
