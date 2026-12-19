import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { loadState, saveState } from "../src/state.mjs";

test("checkpoint save/load resumes cycle and seen issues", () => {
  const dir = mkdtempSync(join(tmpdir(), "night-crew-"));
  const path = join(dir, "runs", "state.json");
  const defaults = { cycle: 0, seenIssueIds: [] };
  assert.deepEqual(loadState(path, defaults), defaults);
  saveState(path, { cycle: 7, seenIssueIds: [1, 2, 3], phase: "sleep" });
  const resumed = loadState(path, defaults);
  assert.equal(resumed.cycle, 7);
  assert.deepEqual(resumed.seenIssueIds, [1, 2, 3]);
  rmSync(dir, { recursive: true, force: true });
});
