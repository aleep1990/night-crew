import {
  ChatCompletionsCompatibleProvider,
  OmegaRuntime,
  ProviderRegistry,
  SkillRegistry,
  ToolRegistry,
} from "@future-agi/omega-core";

const provider = new ChatCompletionsCompatibleProvider({
  id: "local-llama",
  model: process.env.LOCAL_MODEL ?? "qwen2.5-coder-1.5b",
  baseUrl: process.env.LOCAL_MODEL_BASE_URL ?? "http://127.0.0.1:9931/v1",
});

const runtime = new OmegaRuntime({
  providers: new ProviderRegistry().register(provider),
  tools: new ToolRegistry(),
  skills: new SkillRegistry(),
});

function spec(id, name, instructions) {
  return { id, name, instructions, model: provider.id, description: name, modalities: ["text"], tools: [], skills: [] };
}

export const collector = spec(
  "collector",
  "Collector",
  "You are the Collector on a night crew. You receive fresh GitHub items as JSON. " +
    "Reply with a short plain-text digest, one line per item, most important first. No preamble."
);
export const classifier = spec(
  "classifier",
  "Classifier",
  "You are the Classifier on a night crew. You receive one GitHub issue title. " +
    "Reply with exactly two words: a label and a priority, like: bug P2. " +
    "Label is one of bug, feature, docs, chore, question. Priority is P1, P2 or P3. No other text."
);
export const reporter = spec(
  "reporter",
  "Reporter",
  "You are the Reporter on a night crew. Write a short honest morning-report section in markdown: " +
    "what changed, what needs attention, what was skipped or failed. Admit failures plainly. Under 120 words."
);

export async function runAgent(agent, input, sessionId, maxOutputTokens = 200) {
  const output = await runtime.run(agent, {
    input,
    sessionId,
    userId: "night-crew",
    workspaceId: "night-crew",
    modelSettings: { maxOutputTokens, temperature: 0.2 },
  });
  return String(output.content ?? "").trim();
}
