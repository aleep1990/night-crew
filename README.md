# Night Crew — agents that work while you sleep

Built for the [Night Shift hackathon](https://www.wemakedevs.org/hackathons/nightshift)
(17–23 Dec 2026): build with Tirion, run on Omega.

Three Omega agents take the night shift on a real developer chore: triaging
fresh GitHub issues and checking repo health across the owner's public repos,
then leaving a morning report. They are designed to run unattended in
30-minute cycles, checkpoint after every step, and resume from the
checkpoint when stopped mid-job (pull-the-plug test). The actual run
evidence below is reported with its interruptions; no single uninterrupted
6-hour process is claimed.

## The crew

| Agent | Job |
|---|---|
| Collector | Digests fresh issues + repos needing attention into a short plain-text brief |
| Classifier | Labels each issue `bug/feature/docs/chore/question` + priority `P1/P2/P3` |
| Reporter | Writes the morning-report section: what changed, what needs attention, what failed |

Deterministic code around the agents fetches GitHub data (unauthenticated),
diffs against the checkpoint so nothing is triaged twice, parses labels
tolerantly, and logs every fallback. A failed agent call never crashes the
loop; it falls back to deterministic text and the log says so.

## Run it

Requires Node.js 22.18+ and a local model server (free, no key):

```sh
# llama.cpp serving Qwen2.5-Coder-1.5B (Q2_K) on the port Tirion expects
llama-server -m qwen2.5-coder-1.5b-instruct-q2_k.gguf \
  --alias qwen2.5-coder-1.5b --host 127.0.0.1 --port 9931 \
  -c 16384 --parallel 1 --cache-type-k q8_0 --cache-type-v q8_0

npm install
npm test
npm run once    # one cycle
npm start       # 30-minute cycles for 7 hours
```

Outputs: `runs/night-crew.log` (timestamped run log),
`runs/morning-report.md` (the handover), `runs/state.json` (checkpoint).

Pull-the-plug test: stop the process mid-run (`kill -9`), start it again.
The log shows `resumed from checkpoint cycle N` and already-triaged issues
are not repeated.

## Built with Tirion — honestly

Tirion (Sonar's coding agent) was run against this repo with the local model
in four sessions (`docs/tirion-build*.log`, prompt in
`docs/tirion-build-prompt.md`). Findings, also in the feedback form
(`docs/feedback-draft.md`):

- Tirion correctly detected the local llama.cpp server and, when the context
  window was too small, said exactly how many tokens it needed.
- But a 1.5B Q2_K local model cannot drive Tirion's ~10k-token system prompt:
  it emitted pseudo-tool JSON as text, made zero tool calls, and in ask mode
  returned garbage. The code was therefore written by the supervising agent
  following the same build prompt, and every Tirion attempt is kept in
  `docs/` as evidence rather than hidden.
- The Ollama route died first: its Linux tarball (>1.4 GB with CUDA libs)
  exceeded this VM's disk quota. llama.cpp + a 719 MB GGUF fit.

The agents themselves run on Omega (`@future-agi/omega-core`) with
`ChatCompletionsCompatibleProvider` against the local llama.cpp server —
free local model, no API key, no paid service anywhere.

## Run evidence (19–23 Dec 2026)

The committed `runs/` files are real unattended runs, not a simulation.
Honest summary first: **we do not claim one uninterrupted 6-hour
process.** The host VM was replaced repeatedly; each time the crew
resumed from its checkpoint. What the logs prove is unattended operation
with checkpoint recovery across those interruptions.

- 19–21 Dec segment, preserved in
  `runs/night-crew-2026-12-21-archive.log` (with
  `runs/morning-report-2026-12-21-archive.md` and
  `runs/state-2026-12-21-archive.json`): spans 2026-12-19T07:20:19Z to
  2026-12-21T09:13:34Z with 32 completed cycles (1–12, 14–28, 30–34).
  The final stretch resumed from checkpoint at 2026-12-20T20:50:31Z and
  elapsed 12h22m through cycle 34 done 2026-12-21T09:13:00Z, with
  checkpoint resumes at 22:29, 00:59, 02:44, 04:44, 06:44 and 08:29 UTC
  after VM replacements. Two cycles (13 and 29) were interrupted
  mid-collect and superseded. One collector and one reporter generation
  ran away and were cut over to the deterministic fallback. GitHub's
  unauthenticated rate limit (403) hit cycles 15–22. Totals: 4 unique
  issues triaged, 12 fallbacks, 9 errors — all logged, none hidden.
- 23 Dec segment, in `runs/night-crew.log`: started fresh
  2026-12-23T10:11:55Z, completed cycles 1–3 (cycle 3 done
  2026-12-23T11:23:40Z, 15 repos checked, 4 open issues, 2 fallbacks,
  0 errors), then the host VM was replaced again and the process died
  during the 30-minute sleep. Earlier 23 Dec attempts that died the same
  way are preserved under `runs/archive-2026-12-23-*-dead/`. A fresh
  6-hour witness was therefore not completed on 23 Dec, and none is
  claimed.

## SonarQube

Not yet connected: creating the SonarQube Cloud project requires the
owner's GitHub sign-in in a browser, which had not happened at
submission time. No quality-gate result is claimed. Steps are in
`docs/browser-steps-for-parent.md`.

## Demo

A local demo video (under 3 minutes, built from the real logs and
morning report) was prepared for upload; the public video link is added
here only after the owner uploads it. Script in
`docs/browser-steps-for-parent.md`.
