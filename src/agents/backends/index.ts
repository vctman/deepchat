export type { CliBackend, CliInvokeOptions } from "./types.js";
export { spawnCli } from "./spawn.js";
export type { SpawnResult } from "./spawn.js";
export { ClaudeBackend } from "./claude.js";
export { CodexBackend } from "./codex.js";

import type { CliBackend } from "./types.js";
import { ClaudeBackend } from "./claude.js";
import { CodexBackend } from "./codex.js";

type BackendFactory = () => CliBackend;

const registry = new Map<string, BackendFactory>([
  ["claude", () => new ClaudeBackend()],
  ["codex", () => new CodexBackend()],
]);

export function registerBackend(name: string, factory: BackendFactory): void {
  registry.set(name, factory);
}

export function createCliBackend(name: string): CliBackend {
  const factory = registry.get(name);
  if (!factory) {
    const available = [...registry.keys()].join(", ");
    throw new Error(
      `Unknown backend "${name}". Available: ${available}`
    );
  }
  return factory();
}

export function listBackends(): string[] {
  return [...registry.keys()];
}
