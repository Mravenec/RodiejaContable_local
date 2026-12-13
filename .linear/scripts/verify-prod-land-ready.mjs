#!/usr/bin/env node
/**
 * Board ↔ git land gate (soft automated check for agents).
 *
 * Before merging Production main / starting EC2 sync, run:
 *   node .linear/scripts/verify-prod-land-ready.mjs --mode ship-alone --id ROD-7-2
 *   node .linear/scripts/verify-prod-land-ready.mjs --mode batch --ids ROD-5-2,ROD-6-2
 *
 * Exit 0 = OK to land. Exit 1 = refuse (print reasons).
 * Does not touch git — agents must still obey Production smoke before Local main.
 */
import {
  loadConfig,
  epicDirs,
  listIssuesInEpic,
} from "./lib/fs-board.mjs";

function arg(name, fallback = null) {
  const i = process.argv.indexOf(name);
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1];
  return fallback;
}

function hasFlag(name) {
  return process.argv.includes(name);
}

function allFeatureCards(config) {
  const out = [];
  for (const dir of epicDirs()) {
    for (const issue of listIssuesInEpic(config, dir)) {
      const title = String(issue.meta?.title || "");
      if (!/^feature\//i.test(title)) continue;
      out.push({
        id: issue.meta.id,
        title,
        column: issue.column,
        epic: dir,
      });
    }
  }
  return out;
}

function parseIds(raw) {
  return String(raw || "")
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function main() {
  const mode = String(arg("--mode", "")).toLowerCase();
  const ids = parseIds(arg("--ids", "") || arg("--id", ""));
  if (!["ship-alone", "batch"].includes(mode)) {
    console.error(
      "Usage: verify-prod-land-ready.mjs --mode ship-alone|batch --id ID [--ids A,B]"
    );
    process.exit(2);
  }
  if (!ids.length) {
    console.error("Provide --id or --ids of feature/{n}-{slug} card(s).");
    process.exit(2);
  }

  const config = loadConfig();
  const features = allFeatureCards(config);
  const byId = new Map(features.map((f) => [f.id, f]));
  const errors = [];

  for (const id of ids) {
    const card = byId.get(id);
    if (!card) {
      errors.push(`${id}: feature card not found on Local .linear board`);
      continue;
    }
    if (mode === "ship-alone") {
      if (card.column !== "production") {
        errors.push(
          `${id} (${card.title}): ship-alone land requires board column production (now ${card.column}). ` +
            `Move qa-uat → production with --reason "human-authorized: ship-alone — …" first.`
        );
      }
    } else {
      // batch: must be in release-uat (smoke done / about to land) or already production
      if (card.column !== "release-uat" && card.column !== "production") {
        errors.push(
          `${id} (${card.title}): batch land requires release-uat (or production after smoke) — now ${card.column}. ` +
            `Never land Prod main while cards sit in next-release / qa-*.`
        );
      }
    }
  }

  if (mode === "batch") {
    const stuck = features.filter(
      (f) =>
        ids.includes(f.id) === false &&
        (f.column === "next-release" || f.column === "release-uat")
    );
    // Informational: other cards still in queue are OK; warn if release-uat has extras not in --ids
    const extraRu = stuck.filter((f) => f.column === "release-uat");
    if (extraRu.length) {
      errors.push(
        `release-uat has feature cards not in --ids: ${extraRu
          .map((f) => f.id)
          .join(", ")}. Include every card in this release or move them first.`
      );
    }
  }

  if (errors.length) {
    console.error("verify-prod-land-ready: REFUSE Prod main land");
    for (const e of errors) console.error(`  - ${e}`);
    console.error(
      "See .agents/specs/prod-land-board-gate.md + single-vs-batch-production-land.md"
    );
    process.exit(1);
  }

  console.log(
    `verify-prod-land-ready: OK (${mode}) for ${ids.join(", ")} — board columns match land path.`
  );
  if (hasFlag("--json")) {
    console.log(
      JSON.stringify({
        ok: true,
        mode,
        ids,
        cards: ids.map((id) => byId.get(id)),
      })
    );
  }
}

main();
