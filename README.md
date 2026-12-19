# Night Crew — agents that work while you sleep

Built for the [Night Shift hackathon](https://www.wemakedevs.org/hackathons/nightshift)
(17–23 Dec 2026): build with Tirion, run on Omega.

Three Omega agents take the night shift on a real developer chore: triaging
fresh GitHub issues and checking repo health across the owner's public repos,
then leaving a morning report. They run unattended in 30-minute cycles for
7 hours, checkpoint after every step, and resume from the checkpoint when
stopped mid-job (pull-the-plug test).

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

## SonarQube

Project link: _pending parent browser step_ (see
`docs/browser-steps-for-parent.md`). Quality gate must pass on `main`.

## Demo

Video link: _pending recording_ (script in
`docs/browser-steps-for-parent.md`).
