import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export function loadState(path, defaults) {
  try {
    if (!existsSync(path)) return structuredClone(defaults);
    return { ...structuredClone(defaults), ...JSON.parse(readFileSync(path, "utf8")) };
  } catch {
    return structuredClone(defaults);
  }
}

export function saveState(path, state) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.tmp`;
  writeFileSync(tmp, JSON.stringify(state, null, 2) + "\n");
  renameSync(tmp, path);
}
