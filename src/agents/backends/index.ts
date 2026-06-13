export type { CliBackend, CliInvokeOptions } from "./types.js";
export { spawnCli } from "./spawn.js";
export type { SpawnResult } from "./spawn.js";
export { ClaudeBackend } from "./claude.js";
export { CodexBackend } from "./codex.js";
export { ApiBackend } from "./api.js";

import type { BackendFactory, CliBackend } from "./types.js";
import { ClaudeBackend } from "./claude.js";
import { CodexBackend } from "./codex.js";
import { ApiBackend } from "./api.js";
import type { AgentConfig } from "../../core/types.js";

const registry = new Map<string, BackendFactory>([
  ["claude", () => new ClaudeBackend()],
  ["codex", () => new CodexBackend()],
  ["api", (agent) => new ApiBackend(agent)],
  ["deepseek", (agent) => new ApiBackend(withApiProvider(agent, "deepseek"))],
  ["kimi", (agent) => new ApiBackend(withApiProvider(agent, "kimi"))],
  ["moonshot", (agent) => new ApiBackend(withApiProvider(agent, "moonshot"))],
  ["minimax", (agent) => new ApiBackend(withApiProvider(agent, "minimax"))],
  ["gemini", (agent) => new ApiBackend(withApiProvider(agent, "gemini"))],
  ["custom", (agent) => new ApiBackend(withApiProvider(agent, "custom"))],
]);

export function registerBackend(name: string, factory: BackendFactory): void {
  registry.set(name, factory);
}

export function createCliBackend(name: string, agent?: Parameters<BackendFactory>[0]): CliBackend {
  const factory = registry.get(name);
  if (!factory) {
    const available = [...registry.keys()].join(", ");
    throw new Error(
      `Unknown backend "${name}". Available: ${available}`
    );
  }
  return factory(agent);
}

export function listBackends(): string[] {
  return [...registry.keys()];
}

function withApiProvider(
  agent: AgentConfig | undefined,
  provider: string
): AgentConfig {
  return {
    id: agent?.id ?? provider,
    name: agent?.name ?? provider,
    ...agent,
    backend: provider,
    provider,
  };
}
