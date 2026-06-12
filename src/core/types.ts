export interface AgentConfig {
  id: string;
  name: string;
  backend: string;
  model?: string;
  systemPrompt?: string;
}

export interface Message {
  agentId: string;
  phase: Phase;
  round: number;
  content: string;
  timestamp: number;
}

export type Phase = "diverge" | "converge" | "synthesize" | "complete";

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
}

export interface AgentBackend {
  invoke(prompt: string, options?: InvokeOptions): Promise<string>;
  isAvailable(): Promise<boolean>;
}

export interface DiscussionEvents {
  onPhaseStart?: (phase: Phase) => void;
  onAgentStart?: (agentId: string, phase: Phase, round: number) => void;
  onAgentDone?: (agentId: string, phase: Phase, round: number) => void;
  onMessage?: (message: Message) => void;
}
