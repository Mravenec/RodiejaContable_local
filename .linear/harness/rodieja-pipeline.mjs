/**
 * Harness: Rodieja promote pipeline
 *
 * Columns (order is mandatory — do not skip):
 *   backlog → doing → testing (AI)
 *     → smoke-local (HUMAN, per ticket)
 *     → local-ready → qa-development → qa-stage → qa-uat
 *     → done (tickets park AFTER UAT, per epic)
 *     → next-release (feature/{n}-{slug} cards only)
 *     → production → completed → summarize
 *
 * Steady state: smoke ticket/* only on Local; Dev/Stage/UAT smoke feature/{n}-{slug}.
 * Epic 0 was the one-time pipeline-build exception.
 *
 * Agents must NOT --force past human gates (smoke-local, qa-uat, production)
 * or jump tickets into done without qa-uat. Only a human-authorized reason may bypass.
 */

import {
  canMoveToTesting as stackTesting,
  canMoveToDone as stackDone,
  canMoveToSummarize as stackSummarize,
  testingHints as stackHints,
  summaryProfile as stackProfile,
} from "./mariadb-spring-jooq-react.mjs";

const HUMAN_GATES = new Set(["smoke-local", "qa-uat", "production"]);

/** Forward column chain for product tickets (before done). */
const TICKET_CHAIN = [
  "backlog",
  "doing",
  "testing",
  "smoke-local",
  "local-ready",
  "qa-development",
  "qa-stage",
  "qa-uat",
  "done",
];

function humanAuthorized(ctx) {
  const r = String(ctx.reason || "");
  return /human-authorized/i.test(r);
}

function chainIndex(col) {
  return TICKET_CHAIN.indexOf(col);
}

/**
 * Block skipping forward columns and agent --force through human gates.
 * Called from board.mjs for every move when harness exports this.
 */
export async function canAdvanceColumn(ctx, targetId) {
  const from = ctx.column;
  const to = targetId;

  // Allow reverts / sideways corrections with force + reason (e.g. restore smoke-local)
  const fromIdx = chainIndex(from);
  const toIdx = chainIndex(to);
  const isForwardOnTicketChain =
    fromIdx >= 0 && toIdx >= 0 && toIdx > fromIdx;

  if (ctx.force && !humanAuthorized(ctx)) {
    // Leaving a human gate forward without explicit human OK
    if (HUMAN_GATES.has(from) && isForwardOnTicketChain) {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: cannot --force out of human gate "${from}" into "${to}". ` +
          `Wait for the human, or pass --reason "human-authorized: …".`,
      };
    }
    // Entering done by skipping qa-uat
    if (to === "done" && from !== "qa-uat" && from !== "done") {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: tickets enter done only after qa-uat (now in ${from}). ` +
          `Do not --force into done. Complete smoke-local → local-ready → qa-development → qa-stage → qa-uat first.`,
      };
    }
    // Skipping more than one step forward on the ticket chain
    if (isForwardOnTicketChain && toIdx - fromIdx > 1) {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: illegal skip ${from} → ${to}. Move one column at a time. ` +
          `Next allowed: ${TICKET_CHAIN[fromIdx + 1]}.`,
      };
    }
  }

  if (!ctx.force) {
    if (isForwardOnTicketChain && toIdx - fromIdx > 1) {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: illegal skip ${from} → ${to}. Next column is ${TICKET_CHAIN[fromIdx + 1]}.`,
      };
    }
    if (to === "local-ready" && from !== "smoke-local") {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: local-ready only after smoke-local (human). Now in ${from}.`,
      };
    }
    if (to === "done" && from !== "qa-uat") {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: done only after qa-uat. Now in ${from}.`,
      };
    }
  }

  return { ok: true };
}

export async function canMoveToTesting(ctx) {
  return stackTesting(ctx);
}

export async function canMoveToDone(ctx) {
  if (ctx.force && humanAuthorized(ctx)) {
    return { ok: true };
  }

  if (ctx.column !== "qa-uat") {
    return {
      ok: false,
      reason:
        `rodieja-pipeline: park in done only after qa-uat (now in ${ctx.column}). ` +
        `Required path: smoke-local (human) → local-ready → qa-development → qa-stage → qa-uat → done. ` +
        `--force does not skip this unless --reason includes "human-authorized".`,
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

export async function canMoveToSummarize(ctx) {
  return stackSummarize(ctx);
}

export function testingHints(role) {
  if (role === "orchestrator") {
    return [
      "doing = implement on the ticket branch",
      "testing = AI test on that ticket",
      "smoke-local = human smoke PER TICKET on Local — agents must not --force past this",
      "local-ready = park product tickets; integrate + board card feature/{n}-{slug}",
      "qa-* = ONLY the feature/{n}-{slug} card (never product tickets)",
      "done = product tickets park ONLY after feature qa-uat",
      "next-release = feature/{n}-{slug} cards only; ask human to cut release/{MM.DD}",
      "production = human Production smoke; land release/{MM.DD} → main; refresh local DBs",
      "completed = features confirmed in Production",
      "summarize = epic wrap-up",
      "NEVER skip smoke-local or qa-uat; NEVER jump testing → done",
      "Epic 0 was pipeline-build exception; steady state follows promote-unified-feature spec",
    ];
  }
  return [
    ...stackHints(role),
    "smoke-local = human per ticket — do not --force to local-ready/done",
    "done = only after qa-uat for the epic feature promote",
  ];
}

export function summaryProfile() {
  const base = stackProfile();
  return {
    ...base,
    id: "rodieja-pipeline",
    label: "Rodieja · Local → Production",
    tagline:
      "smoke-local (human) → qa-* → done after UAT. feature/{} waits in next-release → production → completed → summarize.",
    concepts: [
      ...(base.concepts || []),
      {
        term: "smoke-local",
        def: "Human smoke on Local PER TICKET. Agents must not --force past this gate. Approving one ticket does not approve another.",
      },
      {
        term: "qa-development / qa-stage / qa-uat",
        def: "Smoke unified feature/{n}-{slug} on features/{development,stage,UAT}. qa-uat is human. Do not skip to done.",
      },
      {
        term: "done",
        def: "Env/product tickets park here ONLY after qa-uat (per epic). Then the feature card enters next-release.",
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
