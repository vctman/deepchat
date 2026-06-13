export interface AgentConfig {
  id: string;
  name: string;
  backend: string;
  model?: string;
  systemPrompt?: string;
  role?: "participant" | "synthesizer";
  provider?: "deepseek" | "kimi" | "minimax" | "gemini" | "custom" | string;
  baseURL?: string;
  apiKeyEnv?: string;
  apiKey?: string;
  headers?: Record<string, string>;
  queryParams?: Record<string, string>;
}

export interface Message {
  agentId: string;
  phase: Phase;
  round: number;
  content: string;
  timestamp: number;
}

export type Phase = "diverge" | "converge" | "synthesize" | "complete";

export interface MessageStreamStart {
  agentId: string;
  phase: Phase;
  round: number;
  timestamp: number;
}

export interface MessageStreamChunk {
  agentId: string;
  phase: Phase;
  round: number;
  chunk: string;
  timestamp: number;
}

export interface DiscussionState {
  id: string;
  topic: string;
  agents: AgentConfig[];
  messages: Message[];
  phase: Phase;
  startedAt: number;
  completedAt?: number;
}

export interface PhaseResult {
  messages: Message[];
}

export interface DiscussionOptions {
  topic: string;
  agents: AgentConfig[];
  divergeRounds?: number;
  convergeRounds?: number;
  outputDir?: string;
  verbose?: boolean;
}

export interface InvokeOptions {
  systemPrompt?: string;
  model?: string;
  timeout?: number;
  onStreamReset?: () => void;
  onChunk?: (chunk: string) => void;
}

export interface AgentBackend {
  invoke(prompt: string, options?: InvokeOptions): Promise<string>;
  isAvailable(): Promise<boolean>;
}

export interface DiscussionEvents {
  onPreflight?: (backend: string, ok: boolean) => void;
  onPhaseStart?: (phase: Phase) => void;
  onAgentStart?: (agentId: string, phase: Phase, round: number) => void;
  onAgentDone?: (agentId: string, phase: Phase, round: number) => void;
  onMessageStreamStart?: (message: MessageStreamStart) => void;
  onMessageStreamChunk?: (chunk: MessageStreamChunk) => void;
  onMessage?: (message: Message) => void;
}
