#!/usr/bin/env node
// Night Crew: three Omega agents triage GitHub issues overnight and leave a
// morning report. Deterministic code fetches, checkpoints and loops; the
// agents (local model via llama.cpp) digest, classify and report.
import { appendFileSync, mkdirSync } from "node:fs";
import { classifier, collector, reporter, runAgent } from "./agents.mjs";
import { fetchOpenIssues, fetchRecentRepos } from "./github.mjs";
import { loadState, saveState } from "./state.mjs";

const OWNER = process.env.GITHUB_OWNER ?? "aleep1990";
const REPO = process.env.GITHUB_REPO ?? "night-crew";
const STATE_PATH = "runs/state.json";
const LOG_PATH = "runs/night-crew.log";
const REPORT_PATH = "runs/morning-report.md";
const LABELS = ["bug", "feature", "docs", "chore", "question"];

const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? Number(args[i + 1]) : fallback;
};
const once = args.includes("--once");
const maxCycles = once ? 1 : flag("--cycles", Infinity);
const intervalMs = flag("--interval-minutes", 30) * 60_000;
const maxMs = flag("--max-hours", 7) * 3_600_000;

mkdirSync("runs", { recursive: true });
const defaults = {
  startedAt: new Date().toISOString(),
  cycle: 0,
  phase: "sleep",
  seenIssueIds: [],
  lastCycleAt: null,
  totals: { issuesTriaged: 0, fallbacks: 0, errors: 0 },
};
const state = loadState(STATE_PATH, defaults);
const resumed = state.cycle > 0;

function log(message) {
  const line = `${new Date().toISOString()} ${message}`;
  console.log(line);
  appendFileSync(LOG_PATH, line + "\n");
}

function checkpoint(phase) {
  state.phase = phase;
  saveState(STATE_PATH, state);
}

async function agentOrFallback(agent, input, fallback, cycle, maxOutputTokens) {
  try {
    const text = await runAgent(agent, input, `cycle-${cycle}-${agent.id}`, maxOutputTokens);
    if (!text) throw new Error("empty agent output");
    return text;
  } catch (err) {
    state.totals.fallbacks += 1;
    log(`fallback agent=${agent.id} reason=${err.message}`);
    return fallback;
  }
}

function parseLabel(text) {
  const label = LABELS.find((l) => new RegExp(`\\b${l}\\b`, "i").test(text));
  const priority = text.match(/\bP[123]\b/)?.[0];
  if (!label || !priority) state.totals.fallbacks += 1;
  return { label: label ?? "chore", priority: priority ?? "P3" };
}

async function runCycle() {
  state.cycle += 1;
  const cycle = state.cycle;
  log(`cycle ${cycle} start`);
  checkpoint("collect");

  let issues = [];
  let repos = [];
  try {
    [issues, repos] = await Promise.all([fetchOpenIssues(OWNER, REPO), fetchRecentRepos(OWNER)]);
  } catch (err) {
    state.totals.errors += 1;
    log(`cycle ${cycle} fetch error: ${err.message}`);
  }
  const fresh = issues.filter((i) => !state.seenIssueIds.includes(i.id));
  const stale = repos.filter((r) => !r.hasLicense || !r.hasDescription);
  log(`cycle ${cycle} fetched issues=${issues.length} fresh=${fresh.length} repos=${repos.length} needsAttention=${stale.length}`);

  const items = fresh.length
    ? fresh
    : issues.slice(0, 5).map((i) => ({ ...i, quiet: true }));
  const digestInput = JSON.stringify({ freshIssues: fresh, reposNeedingAttention: stale }, null, 1);
  const digest = await agentOrFallback(
    collector,
    digestInput,
    items.map((i) => `#${i.number} ${i.title}`).join("\n") || "quiet cycle: nothing fresh",
    cycle,
    200
  );
  log(`cycle ${cycle} collector done chars=${digest.length}`);
  checkpoint("classify");

  const classified = [];
  for (const item of items) {
    const raw = await agentOrFallback(classifier, item.title, "chore P3", cycle, 16);
    log(`cycle ${cycle} classifier raw #${item.number}: ${raw.replace(/\s+/g, " ").slice(0, 80)}`);
    classified.push({ ...item, ...parseLabel(raw) });
  }
  for (const c of classified) log(`cycle ${cycle} triaged #${c.number} ${c.label} ${c.priority} ${c.title}`);
  state.seenIssueIds = [...new Set([...state.seenIssueIds, ...fresh.map((i) => i.id)])];
  state.totals.issuesTriaged += fresh.length;
  checkpoint("report");

  const stats = `cycle=${cycle} fresh=${fresh.length} open=${issues.length} reposChecked=${repos.length} ` +
    `needsAttention=${stale.length} fallbacks=${state.totals.fallbacks} errors=${state.totals.errors}`;
  const report = await agentOrFallback(
    reporter,
    `${stats}\nClassified:\n${classified.map((c) => `- ${c.label} ${c.priority} #${c.number} ${c.title}`).join("\n")}`,
    `Quiet cycle. ${stats}`,
    cycle,
    250
  );
  appendFileSync(
    REPORT_PATH,
    `\n## Cycle ${cycle} — ${new Date().toISOString()}\n\n${report}\n\n` +
      classified.map((c) => `- [${c.label} ${c.priority}] #${c.number} ${c.title} (${c.url})`).join("\n") +
      "\n"
  );
  state.lastCycleAt = new Date().toISOString();
  checkpoint("sleep");
  log(`cycle ${cycle} done ${stats}`);
}

const started = Date.now();
log(resumed ? `resumed from checkpoint cycle ${state.cycle} phase=${state.phase}` : "night crew starting fresh");
let stopping = false;
for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    stopping = true;
    checkpoint("sleep");
    log(`received ${signal}, checkpoint saved at cycle ${state.cycle}, exiting`);
    process.exit(0);
  });
}

let done = 0;
while (!stopping && done < maxCycles && Date.now() - started < maxMs) {
  try {
    await runCycle();
  } catch (err) {
    state.totals.errors += 1;
    log(`cycle error: ${err.stack ?? err.message}`);
    checkpoint("sleep");
  }
  done += 1;
  if (done < maxCycles && Date.now() - started < maxMs) {
    log(`sleeping ${intervalMs / 60000} minutes until next cycle`);
    await new Promise((r) => setTimeout(r, intervalMs));
  }
}
log(`night crew finished cycles=${done} totalTriaged=${state.totals.issuesTriaged} fallbacks=${state.totals.fallbacks} errors=${state.totals.errors}`);
