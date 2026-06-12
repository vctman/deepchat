import type { AgentBackend, InvokeOptions } from "../core/types.js";
import { createCliBackend } from "./backends/index.js";

export { createCliBackend, registerBackend, listBackends } from "./backends/index.js";
export type { CliBackend, CliInvokeOptions } from "./backends/index.js";

export function createBackend(name: string): AgentBackend {
  const backend = createCliBackend(name);

  return {
    invoke(prompt: string, options?: InvokeOptions): Promise<string> {
      return backend.invoke(prompt, options);
    },
    isAvailable(): Promise<boolean> {
      return backend.isAvailable();
    },
  };
}
