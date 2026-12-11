/**
 * Smoke: land-status helper loads and returns a shape.
 *   node scripts/_smoke-land-status.mjs
 */
import assert from "assert";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { readLandStatus, hostGitRootFromBoard } from "./lib/land-status.mjs";
import { ROOT } from "./lib/fs-board.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const sample = path.join(ROOT, "epics");
// Engine may have zero epics — still must export and not throw on missing file.
const fake = path.join(sample, "_smoke-missing-epic");
const status = readLandStatus(fake);
assert.ok(status && typeof status === "object");
assert.ok("status" in status);
assert.ok("local" in status && "production" in status);
assert.ok(status.status === null || typeof status.status === "string");
const host = hostGitRootFromBoard();
const epic1 = path.join(sample, "1-db-dump-provenance");
const live = fs.existsSync(epic1) ? readLandStatus(epic1) : null;
if (live) {
  assert.ok(live.local?.status === "landed", "epic 1 should be landed on Local");
  assert.ok(
    live.production?.status === "landed",
    "epic 1 should be landed on Production"
  );
}
console.log(
  JSON.stringify(
    { ok: true, host: host || null, sampleStatus: status, epic1: live },
    null,
    2
  )
);
