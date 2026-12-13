/**
 * Harness: Rodieja promote pipeline
 *
 * Product tickets:
 *   backlog → doing → testing (AI) → local-ready
 *   (no human smoke per ticket; → done after feature qa-uat)
 *
 * Feature card feature/{n}-{slug}:
 *   local-ready → smoke-local (HUMAN, once on Local) → qa-development
 *   → qa-stage → qa-uat (HUMAN) → production (ship-alone)
 *     OR next-release → release-uat (HUMAN batch) → production
 *
 * Steady state: never smoke/promote ticket/* through Dev/Stage/UAT.
 * Epic 0 was the one-time pipeline-build exception.
 *
 * Agents must NOT --force past human gates without human-authorized.
 * Only the feature card uses smoke-local / release-uat.
 */

import {
  canMoveToTesting as stackTesting,
  canMoveToDone as stackDone,
  canMoveToSummarize as stackSummarize,
  testingHints as stackHints,
  summaryProfile as stackProfile,
} from "./mariadb-spring-jooq-react.mjs";

const HUMAN_GATES = new Set([
  "smoke-local",
  "qa-uat",
  "release-uat",
  "production",
]);

/** Forward column chain (shared labels; product vs feature rules below). */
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

function cardKind(ctx) {
  // board.mjs passes { meta: issue.meta, … } — not flat title/role
  const title = String(
    ctx.title || ctx.issue?.title || ctx.meta?.title || ""
  );
  const role = String(
    ctx.role || ctx.issue?.role || ctx.meta?.role || ""
  );
  const isFeatureCard = /^feature\//i.test(title);
  const isProductTicket =
    !isFeatureCard &&
    /^(database|backend|frontend|fullstack|docs|orchestrator)$/i.test(role);
  return { title, role, isFeatureCard, isProductTicket };
}

/**
 * Block skipping forward columns and agent --force through human gates.
 * Called from board.mjs for every move when harness exports this.
 */
export async function canAdvanceColumn(ctx, targetId) {
  const from = ctx.column;
  const to = targetId;
  const { isFeatureCard, isProductTicket } = cardKind(ctx);

  const fromIdx = chainIndex(from);
  const toIdx = chainIndex(to);
  const isForwardOnTicketChain =
    fromIdx >= 0 && toIdx >= 0 && toIdx > fromIdx;

  // Hard gate: feature Local smoke → env requires explicit reason phrase
  // (agents must not invent it; human must have approved _epic smoke first).
  if (
    isFeatureCard &&
    from === "smoke-local" &&
    (to === "qa-development" ||
      /^qa-/i.test(to) ||
      to === "next-release" ||
      to === "release-uat" ||
      to === "production")
  ) {
    const r = String(ctx.reason || "");
    const okPhrase =
      /human-authorized\s*:\s*Local feature smoke OK on _epic/i.test(r);
    if (!okPhrase) {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: feature card cannot leave smoke-local into ${to} without ` +
          `--reason "human-authorized: Local feature smoke OK on _epic — …" after a real human approve. ` +
          `See feature-local-smoke-gate.md. Do not invent authorization.`,
      };
    }
  }

  // Ship-vs-batch: qa-uat → production only after human chose ship-alone
  if (isFeatureCard && from === "qa-uat" && to === "production") {
    const r = String(ctx.reason || "");
    const okPhrase =
      /human-authorized\s*:\s*.*ship-alone/i.test(r);
    if (!okPhrase) {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: qa-uat → production requires ` +
          `--reason "human-authorized: ship-alone — …" after the human answered the ship-vs-batch ask. ` +
          `Generic human-authorized is not enough. Hold path uses next-release. ` +
          `See single-vs-batch-production-land.md.`,
      };
    }
  }

  // Ship-vs-batch: qa-uat → next-release only after human chose hold/batch
  if (isFeatureCard && from === "qa-uat" && to === "next-release") {
    const r = String(ctx.reason || "");
    const okPhrase =
      /human-authorized\s*:\s*.*(hold for (batch )?next-release|next-release hold|hold for batch)/i.test(
        r
      );
    if (!okPhrase) {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: qa-uat → next-release requires ` +
          `--reason "human-authorized: hold for next-release — …" (or hold for batch) after the human answered. ` +
          `See single-vs-batch-production-land.md.`,
      };
    }
  }

  // Regret hold: next-release → qa-uat only after human wants ship-alone now
  if (isFeatureCard && from === "next-release" && to === "qa-uat") {
    const r = String(ctx.reason || "");
    const okPhrase =
      /human-authorized\s*:\s*.*(regret hold|ship-alone now|leave next-release for ship-alone)/i.test(
        r
      );
    if (!okPhrase) {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: next-release → qa-uat (regret hold) requires ` +
          `--reason "human-authorized: regret hold — ship-alone now — …" after the human changed their mind. ` +
          `Then qa-uat → production with ship-alone. See single-vs-batch-production-land.md.`,
      };
    }
  }

  // Batch path: never skip release-uat (next-release → production forbidden)
  if (isFeatureCard && from === "next-release" && to === "production") {
    return {
      ok: false,
      reason:
        `rodieja-pipeline: cannot go next-release → production. ` +
        `Batch: release-uat first. Regret hold / ship-alone now: next-release → qa-uat (regret phrase), then qa-uat → production (ship-alone). ` +
        `See single-vs-batch-production-land.md / release-uat-smoke.md.`,
    };
  }

  // Leave release-uat → production requires human release UAT approve phrase
  if (isFeatureCard && from === "release-uat" && to === "production") {
    const r = String(ctx.reason || "");
    const okPhrase =
      /human-authorized\s*:\s*.*release UAT OK/i.test(r);
    if (!okPhrase) {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: leave release-uat only with ` +
          `--reason "human-authorized: … release UAT OK — …" after real human approve. ` +
          `See release-uat-smoke.md.`,
      };
    }
  }

  // Product tickets must never enter release-uat
  if (isProductTicket && to === "release-uat") {
    return {
      ok: false,
      reason:
        `rodieja-pipeline: release-uat is only for feature/{n}-{slug} cards in a batch release.`,
    };
  }

  // Product-ticket checklist hard gate (all agents via board.mjs — not soft rules alone)
  if (isProductTicket) {
    const bypassChecklist = ctx.force && humanAuthorized(ctx);
    if (!bypassChecklist) {
      const { productTicketChecklistGate } = await import(
        "../scripts/lib/checklist.mjs"
      );
      const gate = productTicketChecklistGate(ctx.body, from, to);
      if (!gate.ok) {
        return {
          ok: false,
          reason: `rodieja-pipeline: ${gate.reason}`,
        };
      }
    }
  }

  if (ctx.force && !humanAuthorized(ctx)) {
    if (HUMAN_GATES.has(from) && (isForwardOnTicketChain || to === "production" || to === "release-uat" || to === "next-release" || to === "completed")) {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: cannot --force out of human gate "${from}" into "${to}". ` +
          `Wait for the human, or pass --reason "human-authorized: …".`,
      };
    }
    if (to === "done" && from !== "qa-uat" && from !== "done") {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: tickets enter done only after feature qa-uat (now in ${from}).`,
      };
    }
    if (isForwardOnTicketChain && toIdx - fromIdx > 1) {
      // Allow product testing → local-ready (skip obsolete smoke-local slot)
      const productSkipSmoke =
        isProductTicket && from === "testing" && to === "local-ready";
      if (!productSkipSmoke) {
        return {
          ok: false,
          reason:
            `rodieja-pipeline: illegal skip ${from} → ${to}. Move one column at a time. ` +
            `Next allowed: ${TICKET_CHAIN[fromIdx + 1]}.`,
        };
      }
    }
  }

  if (!ctx.force) {
    // Product tickets: testing → local-ready (skip smoke-local)
    if (isProductTicket && from === "testing" && to === "local-ready") {
      return { ok: true };
    }
    // Product tickets must never enter smoke-local or qa-*
    if (isProductTicket && (to === "smoke-local" || /^qa-/i.test(to))) {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: product tickets go testing → local-ready; ` +
          `smoke-local / qa-* are only for the feature/{n}-{slug} card.`,
      };
    }
    // Feature card: local-ready → smoke-local (human) before qa-*
    if (isFeatureCard && to === "qa-development" && from !== "smoke-local") {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: feature card needs human smoke-local before qa-development (now in ${from}).`,
      };
    }
    if (isForwardOnTicketChain && toIdx - fromIdx > 1) {
      return {
        ok: false,
        reason:
          `rodieja-pipeline: illegal skip ${from} → ${to}. Next column is ${TICKET_CHAIN[fromIdx + 1]}.`,
      };
    }
    if (to === "local-ready") {
      if (isProductTicket && from !== "testing" && from !== "smoke-local") {
        // smoke-local→local-ready allowed only as recovery from old mistaken path
        return {
          ok: false,
          reason:
            `rodieja-pipeline: product tickets enter local-ready from testing (or recover from smoke-local). Now in ${from}.`,
        };
      }
      if (isFeatureCard && from !== "smoke-local" && from !== "backlog" && from !== "doing") {
        // feature card is created already in local-ready
      }
    }
    if (to === "done") {
      const okFromFeature = from === "qa-uat";
      const okFromProduct =
        isProductTicket && from === "local-ready" && humanAuthorized(ctx);
      if (!okFromFeature && !okFromProduct) {
        return {
          ok: false,
          reason:
            `rodieja-pipeline: done only after qa-uat (feature card) or human-authorized local-ready→done (product tickets after feature UAT). Now in ${from}.`,
        };
      }
    }
  }

  return { ok: true };
}

export async function canMoveToTesting(ctx) {
  const { isProductTicket, isFeatureCard } = cardKind(ctx);
  if (isProductTicket && !isFeatureCard) {
    const bypass = ctx.force && humanAuthorized(ctx);
    if (!bypass) {
      const { productTicketChecklistGate } = await import(
        "../scripts/lib/checklist.mjs"
      );
      const gate = productTicketChecklistGate(
        ctx.body,
        ctx.column,
        "testing"
      );
      if (!gate.ok) {
        return { ok: false, reason: `rodieja-pipeline: ${gate.reason}` };
      }
    }
  }
  return stackTesting(ctx);
}

export async function canMoveToDone(ctx) {
  if (ctx.force && humanAuthorized(ctx)) {
    return { ok: true };
  }

  const { isFeatureCard, isProductTicket } = cardKind(ctx);

  const fromOk =
    ctx.column === "qa-uat" ||
    (isProductTicket && ctx.column === "local-ready" && humanAuthorized(ctx));

  if (!fromOk) {
    return {
      ok: false,
      reason:
        `rodieja-pipeline: park in done only after feature qa-uat, or product tickets from local-ready with human-authorized after UAT (now in ${ctx.column}).`,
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
      "local-ready = park product tickets after AI OK → integrate when all ready",
      "smoke-local = HUMAN once on feature/{n}-{slug} Local _epic — never per product ticket",
      "qa-* = ONLY the feature/{n}-{slug} card (never product tickets)",
      "done = product tickets park ONLY after feature qa-uat",
      "after qa-uat: count then ASK human ship-alone vs next-release; empty col 9 ≠ auto-ship; no Prod main/EC2 until they answer",
      "ship-alone: qa-uat → production needs reason ship-alone (skip next-release and release-uat)",
      "hold: qa-uat → next-release needs reason hold for next-release / hold for batch",
      "regret hold: next-release → qa-uat (regret hold — ship-alone now) → production (ship-alone)",
      "batch: next-release → cut release/{MM.DD} → release-uat (HUMAN guided smoke) → production",
      "before Prod main merge: run verify-prod-land-ready.mjs + verify-env-protected.mjs",
      "NEVER put product tickets in smoke-local; NEVER jump testing → done",
      "Epic 0 was pipeline-build exception; steady state follows promote-unified-feature spec",
    ];
  }
  return [
    ...stackHints(role),
    "worktree-finish → local-ready (no human smoke per ticket)",
    "smoke-local = feature card only, after integrate",
  ];
}

export function summaryProfile() {
  const base = stackProfile();
  return {
    ...base,
    id: "rodieja-pipeline",
    label: "Rodieja · Local → Production",
    tagline:
      "tickets→local-ready→integrate feature → smoke-local (human once) → qa-* → done after UAT → ship-alone or next-release→release-uat→production.",
    concepts: [
      ...(base.concepts || []),
      {
        term: "local-ready",
        def: "Product tickets park here after AI testing. When all are ready, integrate into feature/{n}-{slug}.",
      },
      {
        term: "smoke-local",
        def: "Human smoke ONCE on Local for the integrated feature/{n}-{slug} (_epic). Not per ticket. Unlocks Dev→Stage→UAT.",
      },
      {
        term: "qa-development / qa-stage / qa-uat",
        def: "Smoke unified feature/{n}-{slug} on features/{development,stage,UAT}. qa-uat is human.",
      },
      {
        term: "done",
        def: "Product tickets park here ONLY after feature qa-uat.",
      },
      {
        term: "next-release",
        def: "Board col 9: batch queue of feature/{n}-{slug}. After qa-uat: count, ASK human ship-alone vs hold here; UI 0 ≠ auto-ship. Hold → later release/{MM.DD}.",
      },
      {
        term: "release-uat",
        def: "Board col 10: HUMAN batch smoke of release/{MM.DD} on Local UAT (4. UAT). Ship-alone skips this column. Guided per-feature steps; one action per message.",
      },
      {
        term: "production",
        def: "Human Production land of single feature/{} or release/{MM.DD} onto both mains.",
      },
    ],
  };
}
