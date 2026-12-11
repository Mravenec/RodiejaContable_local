/**
 * Land badge status for the board UI API.
 *
 * Prefer summaries/land.json (local + production). Also infer:
 * - Local: origin/feature/{epicKey} ancestor of origin/main, or main log mentions the feature
 *   (so deleting the ephemeral feature branch after merge does not flip to "Not landed")
 * - Production: optional sibling checkout …/5. Produccion/RodiejaContable — main log / RELEASE.NOTES
 */
import fs from "fs";
import path from "path";
import { spawnSync } from "child_process";
import { ROOT } from "./fs-board.mjs";

function gitSpawn(args, cwd) {
  return spawnSync("git", args, {
    cwd,
    encoding: "utf8",
    timeout: 8000,
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  });
}

function gitOk(args, cwd) {
  return gitSpawn(args, cwd).status === 0;
}

function gitOut(args, cwd) {
  const r = gitSpawn(args, cwd);
  if (r.status !== 0) return "";
  return (r.stdout || "").trim();
}

/**
 * Host git root when this board is <host>/.linear (not the standalone engine).
 */
export function hostGitRootFromBoard(root = ROOT) {
  const parent = path.resolve(root, "..");
  const linearAtParent = path.join(parent, ".linear");
  if (
    fs.existsSync(path.join(root, "config.yaml")) &&
    fs.existsSync(path.join(linearAtParent, "config.yaml")) &&
    path.resolve(linearAtParent) === path.resolve(root) &&
    gitOk(["rev-parse", "--is-inside-work-tree"], parent)
  ) {
    return parent;
  }
  return null;
}

/** Rodieja layout: <Deployment>/1. Local/RodiejaContable_local → …/5. Produccion/RodiejaContable */
export function productionGitRootFromHost(host) {
  if (!host) return null;
  const candidate = path.resolve(
    host,
    "..",
    "..",
    "5. Produccion",
    "RodiejaContable"
  );
  if (
    fs.existsSync(path.join(candidate, ".git")) ||
    gitOk(["rev-parse", "--is-inside-work-tree"], candidate)
  ) {
    return candidate;
  }
  return null;
}

function remoteHeadsHas(host, branch) {
  return gitOk(
    ["show-ref", "--verify", "--quiet", `refs/remotes/origin/${branch}`],
    host
  );
}

function featureBranchName(epicKey) {
  return `feature/${epicKey}`;
}

function sideFromFile(doc, side) {
  const nested = doc?.[side];
  if (nested && typeof nested === "object") {
    return {
      status: nested.status || null,
      merge_commit: nested.merge_commit ?? null,
      smoke_ok: nested.smoke_ok ?? null,
    };
  }
  // Legacy single-status land.json → treat as Local (host board repo)
  if (side === "local" && doc?.status) {
    return {
      status: doc.status,
      merge_commit: doc.merge_commit ?? null,
      smoke_ok: doc.smoke_ok ?? null,
    };
  }
  return { status: null, merge_commit: null, smoke_ok: null };
}

function inferLocalLanded(host, epicKey) {
  const br = featureBranchName(epicKey);
  if (remoteHeadsHas(host, "main")) {
    if (
      remoteHeadsHas(host, br) &&
      gitOk(["merge-base", "--is-ancestor", `origin/${br}`, "origin/main"], host)
    ) {
      return { status: "landed", merge_commit: null, smoke_ok: true, inferred: true };
    }
    // Feature branch may be deleted after merge — grep main history.
    // Newest hit wins; a Revert of the merge must not count as landed.
    const hit = gitOut(
      ["log", "origin/main", "--oneline", "--grep", epicKey, "-n", "1"],
      host
    );
    if (hit) {
      const sha = hit.split(/\s+/)[0] || null;
      const subject = hit.replace(/^[a-f0-9]+\s+/i, "");
      if (/^Revert\b/i.test(subject)) {
        return { status: null, merge_commit: null, smoke_ok: null };
      }
      return {
        status: "landed",
        merge_commit: sha,
        smoke_ok: true,
        inferred: true,
      };
    }
  }
  if (remoteHeadsHas(host, br)) {
    return { status: "on-origin", merge_commit: null, smoke_ok: null, inferred: true };
  }
  return { status: null, merge_commit: null, smoke_ok: null };
}

function inferProductionLanded(prod, epicKey) {
  if (!prod) return { status: null, merge_commit: null, smoke_ok: null };
  if (remoteHeadsHas(prod, "main")) {
    const hit = gitOut(
      ["log", "origin/main", "--oneline", "--grep", epicKey, "-n", "1"],
      prod
    );
    if (hit) {
      const sha = hit.split(/\s+/)[0] || null;
      return {
        status: "landed",
        merge_commit: sha,
        smoke_ok: true,
        inferred: true,
      };
    }
  }
  const notes = path.join(prod, "RELEASE.NOTES");
  if (fs.existsSync(notes)) {
    try {
      const text = fs.readFileSync(notes, "utf8");
      if (text.includes(`feature/${epicKey}`) || text.includes(epicKey)) {
        return {
          status: "landed",
          merge_commit: null,
          smoke_ok: true,
          inferred: true,
        };
      }
    } catch {
      /* ignore */
    }
  }
  return { status: null, merge_commit: null, smoke_ok: null };
}

function pickSide(fileSide, inferred) {
  if (
    fileSide.status === "landed" ||
    fileSide.status === "landing" ||
    fileSide.status === "smoke-main" ||
    fileSide.status === "pending" ||
    fileSide.status === "deferred"
  ) {
    // Explicit land.json wins (incl. pending after a reverted Local merge)
    return { ...fileSide, inferred: false };
  }
  if (inferred?.status) return inferred;
  if (fileSide.status === "on-origin") return { ...fileSide, inferred: false };
  return fileSide.status
    ? { ...fileSide, inferred: false }
    : { status: null, merge_commit: null, smoke_ok: null };
}

function overallStatus(local, production) {
  const l = local?.status === "landed";
  const p = production?.status === "landed";
  if (l && p) return "landed";
  if (l || p) return "partial";
  if (local?.status === "on-origin" || production?.status === "on-origin") {
    return "on-origin";
  }
  if (local?.status === "landing" || production?.status === "landing") {
    return "landing";
  }
  if (local?.status === "smoke-main" || production?.status === "smoke-main") {
    return "smoke-main";
  }
  return local?.status || production?.status || null;
}

/**
 * @param {string} epicDir absolute path to .linear/epics/{n}-{slug}
 * @returns {{
 *   status: string|null,
 *   merge_commit: string|null,
 *   smoke_ok: boolean|null,
 *   local: object,
 *   production: object,
 *   inferred?: boolean
 * }}
 */
export function readLandStatus(epicDir) {
  const epicKey = path.basename(epicDir);
  const p = path.join(epicDir, "summaries", "land.json");
  let doc = null;
  if (fs.existsSync(p)) {
    try {
      doc = JSON.parse(fs.readFileSync(p, "utf8"));
    } catch {
      doc = null;
    }
  }

  const fileLocal = sideFromFile(doc, "local");
  const fileProd = sideFromFile(doc, "production");

  // Do NOT eagerly call infer* — JS evaluates args before pickSide, and each
  // git spawn (8s timeout) on every /api/epics poll hung the board UI so rows
  // looked like they "swapped" colors while requests piled up.
  const host = hostGitRootFromBoard();
  const prodRoot = host ? productionGitRootFromHost(host) : null;

  const local =
    fileLocal.status === "landed" ||
    fileLocal.status === "landing" ||
    fileLocal.status === "smoke-main" ||
    fileLocal.status === "pending" ||
    fileLocal.status === "deferred"
      ? { ...fileLocal, inferred: false }
      : pickSide(fileLocal, host ? inferLocalLanded(host, epicKey) : null);

  const production =
    fileProd.status === "landed" ||
    fileProd.status === "landing" ||
    fileProd.status === "smoke-main" ||
    fileProd.status === "pending" ||
    fileProd.status === "deferred"
      ? { ...fileProd, inferred: false }
      : pickSide(
          fileProd,
          prodRoot ? inferProductionLanded(prodRoot, epicKey) : null
        );

  const status = overallStatus(local, production);
  return {
    status,
    merge_commit:
      production.merge_commit || local.merge_commit || doc?.merge_commit || null,
    smoke_ok:
      production.smoke_ok ?? local.smoke_ok ?? doc?.smoke_ok ?? null,
    local,
    production,
    inferred: Boolean(local.inferred || production.inferred),
  };
}
