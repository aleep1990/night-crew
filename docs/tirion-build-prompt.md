# Tirion build prompt (Night Shift hackathon)

Build this project in the current directory. Plain Node.js ESM, no TypeScript,
no build step. Dependencies already installed: @future-agi/omega,
@future-agi/omega-core, @future-agi/omega-memory, @future-agi/omega-sdk.

## What it is
"Night Crew": three Omega agents that work overnight triaging GitHub issues
and repo health for the public repos of GitHub user `aleep1990`, then leave a
morning report. They run unattended in cycles (default every 30 minutes) for
at least 6 hours, checkpoint progress to disk after every step, and resume
from the checkpoint after being stopped mid-job (pull-the-plug test).

## Files to create
- `src/night-crew.mjs` — main entry. CLI flags: `--once` (single cycle),
  `--cycles N`, `--interval-minutes M` (default 30), `--max-hours H`.
- `src/agents.mjs` — the three Omega agent specs + runtime wiring.
- `src/github.mjs` — unauthenticated GitHub REST fetch helpers (global fetch,
  User-Agent header, graceful handling of 403 rate limit).
- `src/state.mjs` — checkpoint load/save (atomic write via tmp+rename).
- `test/state.test.mjs` — node:test for checkpoint save/load/resume.
- Update `package.json`: name `night-crew`, type module, scripts
  `start`, `once`, `test`.

## Omega wiring (exact API)
```js
import { OmegaRuntime, ProviderRegistry, ToolRegistry, SkillRegistry,
         ChatCompletionsCompatibleProvider } from "@future-agi/omega-core";

// Local llama.cpp server (OpenAI-compatible), free local model, no key.
const provider = new ChatCompletionsCompatibleProvider({
  id: "local-llama",
  model: process.env.LOCAL_MODEL ?? "qwen2.5-coder-1.5b",
  baseUrl: process.env.LOCAL_MODEL_BASE_URL ?? "http://127.0.0.1:9931/v1",
});
const providers = new ProviderRegistry().register(provider);
const runtime = new OmegaRuntime({ providers, tools: new ToolRegistry(), skills: new SkillRegistry() });
const output = await runtime.run(agentSpec, {
  input: "...", sessionId: "...", userId: "night-crew", workspaceId: "night-crew",
});
console.log(output.content);
```
Agent spec shape: `{ id, name, instructions, model: provider.id, description, modalities: ["text"], tools: [], skills: [] }`.
Check the installed package's type definitions if a field is rejected, and
adapt minimally. Keep each agent's instructions short and concrete; the model
is a small local one.

## The three agents (handoff chain per cycle)
1. **Collector** — receives a JSON list of fresh items (open issues + recently
   pushed repos) fetched by code, returns a short plain-text digest: one line
   per item, most important first.
2. **Classifier** — receives the digest, labels each item with exactly one of
   `bug`, `feature`, `docs`, `chore`, `question`, plus priority `P1|P2|P3`.
   Output one line per item: `<label> <priority> <title>`. Code parses
   tolerantly; unparsable lines get label `chore` P3 and a log note.
3. **Reporter** — receives classified items + cycle stats, writes the morning
   report section: what changed, what needs attention, what was skipped.
   Honest and short; admit failures.

## Cycle behaviour (deterministic code around the agents)
- Fetch: open issues for `aleep1990/night-crew` plus the 15 most recently
  pushed public repos of `aleep1990` (name, open_issues_count, pushed_at,
  license, description presence).
- Diff against checkpoint `seenIssueIds`; only fresh issues go to agents.
  If nothing is fresh, still run Reporter with a "quiet cycle" note every
  cycle so the log proves unattended work.
- Checkpoint `runs/state.json`: `{ startedAt, cycle, seenIssueIds,
  lastCycleAt, totals: { issuesTriaged, fallbacks } }`. Save after each
  agent step with a `phase` field (`collect|classify|report|sleep`) so a
  restart mid-cycle resumes without duplicating triaged issues.
- Log: append timestamped lines to `runs/night-crew.log` (also stdout).
  Log cycle start/end, agent names, item counts, fallback use, sleep.
- Morning report: append a section per cycle to `runs/morning-report.md`.
- Sleep between cycles with a timer; handle SIGTERM/SIGINT by saving state
  and exiting cleanly. On startup, if state exists, log
  `resumed from checkpoint cycle N` and continue numbering.
- Never crash the loop on a model or network error: log it, count it, sleep,
  next cycle. A failed agent call falls back to deterministic text and the
  log says so.

## Constraints
- No secrets, no API keys, no paid services. GitHub unauthenticated only.
- Keep every file small and readable. No new dependencies.
- `node --test` must pass. `node src/night-crew.mjs --once` must complete one
  cycle against the local llama.cpp server and write log + report + state.
