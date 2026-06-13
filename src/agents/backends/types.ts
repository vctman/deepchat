import type { AgentConfig } from "../../core/types.js";

export interface CliBackend {
  readonly name: string;
  invoke(prompt: string, options?: CliInvokeOptions): Promise<string>;
  isAvailable(): Promise<boolean>;
}

export interface CliInvokeOptions {
  systemPrompt?: string;
  model?: string;
  timeout?: number;
  onStreamReset?: () => void;
  onChunk?: (chunk: string) => void;
}

export type BackendFactory = (agent?: AgentConfig) => CliBackend;
