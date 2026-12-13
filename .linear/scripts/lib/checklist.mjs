const CHECKLIST_RE = /^(\s*)- \[([ xX])\](.*)$/gm;

export function parseChecklist(description) {
  if (!description) return [];
  const items = [];
  let index = 0;
  for (const m of description.matchAll(CHECKLIST_RE)) {
    index++;
    items.push({
      index,
      done: m[2].toLowerCase() === "x",
      text: m[3].trim(),
      line: m[0],
    });
  }
  return items;
}

export function checklistSummary(description) {
  const items = parseChecklist(description);
  const done = items.filter((i) => i.done).length;
  return { items, total: items.length, done, pending: items.length - done };
}

export function markChecklistInDescription(description, indices) {
  if (!description) return description;
  let index = 0;
  return description.replace(CHECKLIST_RE, (match, indent, _check, text) => {
    index++;
    if (indices.includes(index)) return `${indent}- [x]${text}`;
    return match;
  });
}

export function parseChecklistSpec(spec) {
  if (!spec || String(spec).toLowerCase() === "all") {
    throw new Error(
      "Batch marking forbidden. Use a single item: checklist <id> 1"
    );
  }
  const nums = String(spec)
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => n > 0);
  if (!nums.length) {
    throw new Error(`Invalid checklist spec: "${spec}"`);
  }
  if (nums.length > 1) {
    throw new Error(
      `Batch marking forbidden (${nums.join(",")}). One item per command.`
    );
  }
  return nums;
}

export function validateSequentialChecklistMark(description, spec) {
  const nums = parseChecklistSpec(spec);
  const n = nums[0];
  const { items } = checklistSummary(description);
  if (items.length === 0) return { ok: true };

  const target = items.find((i) => i.index === n);
  if (!target) return { ok: false, error: `Item ${n} does not exist in the checklist.` };
  if (target.done) return { ok: true, noop: true };

  const firstPending = items.find((i) => !i.done);
  if (!firstPending) return { ok: false, error: "Checklist already complete." };
  if (n !== firstPending.index) {
    return {
      ok: false,
      error: `Out of order: mark item ${firstPending.index} before ${n}.`,
    };
  }
  return { ok: true };
}

/** Fixed env milestones for feature/{n}-{slug} cards (auto-synced on move). */
export const FEATURE_ENV_CHECKLIST_ITEMS = [
  "Feature card formed (at/after integrate → local-ready)",
  "Local feature smoke OK (leave smoke-local → qa-development)",
  "Development QA OK (leave qa-development → qa-stage)",
  "Stage QA OK (leave qa-stage → qa-uat)",
  "UAT smoke OK (leave qa-uat after human approve)",
  "Ship-vs-batch done (next-release hold or ship-alone → production)",
  "Batch release UAT OK (or skipped — ship-alone)",
  "Production land OK (leave production → completed)",
  "Landed / summarize ready (enter summarize)",
];

/** Destination column → mark items 1..N (inclusive). */
export const FEATURE_ENV_COLUMN_MARKED_THROUGH = {
  backlog: 1,
  doing: 1,
  testing: 1,
  "smoke-local": 1,
  "local-ready": 1,
  "qa-development": 2,
  "qa-stage": 3,
  "qa-uat": 4,
  done: 4,
  // 6 = ship-vs-batch; 7 = batch release-uat OK (or skipped on ship-alone into production)
  "next-release": 6,
  "release-uat": 6,
  production: 7,
  completed: 8,
  summarize: 9,
};

export function isFeatureCardMeta(meta) {
  const title = String(meta?.title || "");
  return /^feature\//i.test(title);
}

export function buildFeatureEnvChecklistLines(markedThrough = 0) {
  return FEATURE_ENV_CHECKLIST_ITEMS.map((text, i) => {
    const n = i + 1;
    const mark = n <= markedThrough ? "x" : " ";
    return `- [${mark}] ${text}`;
  }).join("\n");
}

export function featureEnvChecklistSection(markedThrough = 0) {
  return (
    `## Checklist\n\n` +
    `Board auto-syncs these on \`move\` for feature cards (catch-up to destination column). Spec: feature-card-env-checklist.\n\n` +
    `${buildFeatureEnvChecklistLines(markedThrough)}\n\n`
  );
}

/**
 * Replace (or insert) the Checklist section with the feature env template
 * marked through `markedThrough` (0 = all open).
 */
export function ensureFeatureEnvChecklist(body, markedThrough = 0) {
  if (!body) body = "";
  const section = featureEnvChecklistSection(markedThrough);
  if (/^## Checklist\b/m.test(body)) {
    return body.replace(
      /^## Checklist\b[\s\S]*?(?=^## (?:Evidence|History)\b)/m,
      section
    );
  }
  if (/^## History\b/m.test(body)) {
    return body.replace(/^## History\b/m, `${section}## History`);
  }
  return `${body.trimEnd()}\n\n${section}`;
}

/**
 * Sync feature-card checklist marks to the destination column (catch-up).
 * Rewrites the Checklist section to the env template so ticket-style items are removed.
 */
export function syncFeatureEnvChecklist(body, columnId) {
  const through = FEATURE_ENV_COLUMN_MARKED_THROUGH[columnId];
  if (through == null || through < 1) {
    return { body, markedThrough: 0, changed: false, indices: [] };
  }
  const next = ensureFeatureEnvChecklist(body, through);
  const indices = Array.from({ length: through }, (_, i) => i + 1);
  return {
    body: next,
    markedThrough: through,
    changed: next !== body,
    indices,
  };
}

/**
 * Hard gate for product tickets (not feature/{} cards).
 * doing → testing: every non-Verify item must be [x].
 * → local-ready (or done): entire checklist must be [x].
 * Returns { ok: true } or { ok: false, reason }.
 */
export function productTicketChecklistGate(body, fromColumn, toColumn) {
  const { items, total, done, pending } = checklistSummary(body || "");
  if (total === 0) return { ok: true };

  if (fromColumn === "doing" && toColumn === "testing") {
    const pendingImpl = items.filter(
      (i) => !i.done && !/^verify\b/i.test(i.text)
    );
    if (pendingImpl.length) {
      const first = pendingImpl[0];
      return {
        ok: false,
        reason:
          `Checklist gate: mark item ${first.index} ("${first.text}") before move testing. ` +
          `Use: checklist <id> ${first.index}. Soft rules are not enough — board.mjs enforces this for all agents.`,
      };
    }
    return { ok: true };
  }

  if (
    toColumn === "local-ready" ||
    toColumn === "done" ||
    (fromColumn === "testing" && toColumn === "local-ready")
  ) {
    if (pending > 0) {
      const first = items.find((i) => !i.done);
      return {
        ok: false,
        reason:
          `Checklist gate: incomplete (${done}/${total}). Mark item ${first?.index ?? "?"} ` +
          `("${first?.text || ""}") before ${toColumn}. ` +
          `Use: checklist <id> ${first?.index}. Enforced for Cursor/Claude/Antigravity/Codex via board.mjs.`,
      };
    }
  }

  return { ok: true };
}
