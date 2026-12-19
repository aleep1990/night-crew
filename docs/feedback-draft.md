# Feedback form draft — Tirion + Omega (Night Shift)

## What worked
- Tirion detected the local llama.cpp server with no key and listed the model
  with its real context window; when the window was too small it said exactly
  how many tokens it needed and the exact restart flag. That error saved us.
- Omega's `OllamaChatProvider` / `ChatCompletionsCompatibleProvider` made a
  free local model a first-class backend; agent specs stayed declarative and
  the runtime handled the handoff chain.
- `omega init` scaffold showed the runtime wiring (ProviderRegistry,
  ToolRegistry, SkillRegistry) in one readable file.

## What broke / hurt
- Ollama route died on disk quota: the official Linux tarball is >1.4 GB with
  CUDA libraries we cannot use on a CPU-only VM. A CPU-only Ollama build, or
  a documented llama.cpp path in the hackathon resources, would help small
  machines. We pivoted to llama.cpp + Qwen2.5-Coder-1.5B Q2_K (719 MB).
- Tirion needs ~9.6k tokens of context before the first tool call; on an
  8k-window local model it stops immediately. A "small local model" mode with
  a trimmed system prompt would make Tirion usable on 1–3B models.
- `--build-provider-profile llamacpp` failed ("profile not defined") while
  the env-var route worked; the error named the fix, but the flag and env
  behaving differently is confusing.
- First run refused because `~` was group-writable; correct for safety, but
  the fix (`chmod go-w ~`) is a machine-wide change for a hackathon tool.
- Small-model tool calling is fragile: classifier output needed a tolerant
  parser + deterministic fallback, logged whenever it fires.

## What's missing
- A documented recipe for "agents that run for hours": checkpoint/resume
  pattern, run-log format judges can verify, pull-the-plug test harness.
- SonarQube quality-gate feedback inside Tirion's loop (read failed checks,
  fix, re-push) without leaving the terminal.
- Example of Omega agents calling a local model with structured output and
  honest fallback when the model returns prose instead of JSON.
