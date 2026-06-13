import type { AgentBackend, AgentConfig, InvokeOptions } from "../core/types.js";
import { createCliBackend } from "./backends/index.js";

export { createCliBackend, registerBackend, listBackends } from "./backends/index.js";
export type { CliBackend, CliInvokeOptions } from "./backends/index.js";

export function createBackend(agent: AgentConfig): AgentBackend {
  const backend = createCliBackend(agent.backend, agent);

  return {
    invoke(prompt: string, options?: InvokeOptions): Promise<string> {
      return backend.invoke(prompt, options);
    },
    isAvailable(): Promise<boolean> {
      return backend.isAvailable();
    },
  };
}
