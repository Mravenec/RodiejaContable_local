#!/usr/bin/env node
/**
 * Tiny read API for the optional React UI. No cloud.
 *   node scripts/api.mjs
 *   GET /api/epics  GET /api/epic/:ref  GET /api/hours  GET /api/config
 */
import http from "http";
import fs from "fs";
import path from "path";
import {
  loadConfig,
  epicDirs,
  loadEpicMeta,
  listIssuesInEpic,
  progressForIssues,
  findEpic,
  findIssue,
  columns,
  ROOT,
} from "./lib/fs-board.mjs";
import { readClaims } from "./lib/claims.mjs";
import { checklistSummary } from "./lib/checklist.mjs";
import { readClock, clockTotals, currentMonthKey, collectMonthKeys, boardHoursForMonth, landClockTotals } from "./lib/work-clock.mjs";
import { readLandStatus } from "./lib/land-status.mjs";

const PORT = Number(process.env.BOARD_UI_API_PORT || process.env.LINEAR_UI_API_PORT || 47381);

function json(res, code, data) {
  res.writeHead(code, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
  });
  res.end(JSON.stringify(data));
}

/** Columns that are a board-wide queue (not per-epic). See next-release.mdc. */
function globalQueueColumnIds(config) {
  const fromCfg = config.board?.global_columns;
  if (Array.isArray(fromCfg) && fromCfg.length) return new Set(fromCfg.map(String));
  return new Set(["next-release"]);
}

function cardFromIssue(i, epicMeta, { foreign = false } = {}) {
  return {
    id: i.meta.id,
    title: i.meta.title,
    role: i.meta.role,
    agent: i.meta.agent,
    estimate: i.meta.estimate,
    blocked_by: i.meta.blocked_by || [],
    file: i.file,
    checklist: checklistSummary(i.body),
    epicId: epicMeta.id,
    epicKey: `${epicMeta.id}-${epicMeta.slug}`,
    epicColor: epicMeta.color || "#b45309",
    foreign: Boolean(foreign),
  };
}

function epicPayload(config, dir) {
  const meta = loadEpicMeta(dir);
  const issues = listIssuesInEpic(config, dir);
  const progress = progressForIssues(config, issues);
  const globalCols = globalQueueColumnIds(config);
  const board = {};
  for (const c of columns(config)) board[c.id] = [];
  for (const i of issues) {
    if (globalCols.has(i.column)) continue; // filled below from all epics
    board[i.column].push(cardFromIssue(i, meta, { foreign: false }));
  }
  // Cross-epic queue: every feature waiting in next-release (etc.) visible on any epic board
  if (globalCols.size) {
    for (const colId of globalCols) {
      const cards = [];
      const seen = new Set();
      for (const otherDir of epicDirs()) {
        const otherMeta = loadEpicMeta(otherDir);
        for (const i of listIssuesInEpic(config, otherDir)) {
          if (i.column !== colId) continue;
          const id = i.meta.id;
          if (seen.has(id)) continue;
          seen.add(id);
          cards.push(
            cardFromIssue(i, otherMeta, {
              foreign: String(otherMeta.id) !== String(meta.id),
            })
          );
        }
      }
      cards.sort((a, b) => {
        const ea = Number(a.epicId) - Number(b.epicId);
        if (ea !== 0) return ea;
        return String(a.id).localeCompare(String(b.id));
      });
      board[colId] = cards;
    }
  }
  return {
    meta,
    progress,
    board,
    columns: columns(config),
    global_columns: [...globalCols],
    dir: path.basename(dir),
    time: clockTotals(readClock(dir, config)),
    landTime: landClockTotals(readClock(dir, config)),
    land: readLandStatus(dir),
  };
}

function issuePayload(config, issue) {
  const summary = checklistSummary(issue.body);
  const claim = readClaims(config).claims[issue.meta.id] || null;
  const historyMatch = issue.body.match(
    /## History\s*\n([\s\S]*?)(?=\n## |\s*$)/i
  );
  const objectiveMatch = issue.body.match(
    /## Objetivo\s*\n([\s\S]*?)(?=\n## |\s*$)/i
  );
  return {
    id: issue.meta.id,
    title: issue.meta.title,
    meta: issue.meta,
    column: issue.column,
    folder: issue.folder,
    epic: issue.epicMeta,
    checklist: summary,
    objective: (objectiveMatch?.[1] || "").trim(),
    history: (historyMatch?.[1] || "").trim(),
    body: issue.body,
    claim,
    file: issue.file,
    time: clockTotals(readClock(issue.epicPath, config)).issues[issue.meta.id] || null,
  };
}

const server = http.createServer((req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });
    return res.end();
  }

  try {
    const config = loadConfig();
    const url = new URL(req.url, `http://127.0.0.1:${PORT}`);

    if (url.pathname === "/api/hours") {
      const dirs = epicDirs();
      const rows = dirs.map((dir) => {
        const meta = loadEpicMeta(dir);
        return {
          id: meta.id,
          slug: meta.slug,
          key: `${meta.id}-${meta.slug}`,
          title: meta.title,
          color: meta.color,
          doc: readClock(dir, config),
        };
      });
      const months = collectMonthKeys(rows.map((r) => r.doc));
      const requested = url.searchParams.get("month");
      const month =
        requested && /^\d{4}-\d{2}$/.test(requested)
          ? requested
          : currentMonthKey();
      return json(res, 200, {
        months,
        ...boardHoursForMonth(rows, month),
      });
    }

    if (url.pathname === "/api/config") {
      return json(res, 200, {
        team_key: config.team_key,
        harness: config.harness,
        roles: config.roles,
        columns: columns(config),
      });
    }

    if (url.pathname === "/api/epics") {
      const list = epicDirs().map((dir) => {
        const meta = loadEpicMeta(dir);
        const issues = listIssuesInEpic(config, dir);
        const progress = progressForIssues(config, issues);
        return {
          id: meta.id,
          slug: meta.slug,
          key: `${meta.id}-${meta.slug}`,
          title: meta.title,
          color: meta.color,
          status: meta.status,
          issues: progress.total,
          progress: progress.pct,
          updated_at: meta.updated_at,
          land: readLandStatus(dir),
        };
      });
      list.sort((a, b) => Number(b.id) - Number(a.id));
      return json(res, 200, { epics: list, claims: readClaims(config).claims });
    }

    const ms = url.pathname.match(/^\/api\/epic\/([^/]+)\/summary$/);
    if (ms) {
      const { path: dir, meta } = findEpic(decodeURIComponent(ms[1]));
      const rel =
        meta.summary_html ||
        `summaries/${meta.id}-${meta.slug}-beginner.html`;
      const abs = path.join(dir, rel);
      if (!fs.existsSync(abs)) {
        return json(res, 404, { error: "summary not generated yet" });
      }
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
      });
      return res.end(fs.readFileSync(abs));
    }
    const m = url.pathname.match(/^\/api\/epic\/([^/]+)$/);
    if (m) {
      const { path: dir } = findEpic(decodeURIComponent(m[1]));
      return json(res, 200, epicPayload(config, dir));
    }

    const mi = url.pathname.match(/^\/api\/issue\/([^/]+)$/);
    if (mi) {
      const issue = findIssue(config, decodeURIComponent(mi[1]));
      return json(res, 200, issuePayload(config, issue));
    }

    if (url.pathname === "/api/health") {
      return json(res, 200, { ok: true, root: ROOT });
    }

    json(res, 404, { error: "not found" });
  } catch (e) {
    json(res, 500, { error: e.message });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.error(`private.board API http://127.0.0.1:${PORT}`);
});
