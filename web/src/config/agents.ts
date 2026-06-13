import type { AgentConfig } from "../hooks/useDiscussion";

export interface ModelConfig {
  id: string;
  name: string;
  backend: string;
  provider?: string;
  model?: string;
  baseURL?: string;
  apiKeyEnv?: string;
  apiKey?: string;
  enabled: boolean;
}

export interface RoleConfig {
  id: string;
  name: string;
  role: "participant" | "synthesizer";
  systemPrompt: string;
  modelId: string;
  enabled: boolean;
}

const API_BACKENDS = ["api", "custom", "deepseek", "kimi", "moonshot", "minimax", "gemini"];

export const DEFAULT_MODELS: ModelConfig[] = [
  { id: "claude-cli", name: "Claude CLI", backend: "claude", enabled: true },
  { id: "codex-cli", name: "Codex CLI", backend: "codex", enabled: true },
  {
    id: "deepseek",
    name: "DeepSeek",
    backend: "deepseek",
    provider: "deepseek",
    model: "deepseek-chat",
    apiKeyEnv: "DEEPSEEK_API_KEY",
    enabled: false,
  },
  {
    id: "kimi",
    name: "Kimi",
    backend: "kimi",
    provider: "kimi",
    model: "kimi-k2.5",
    apiKeyEnv: "KIMI_API_KEY",
    enabled: false,
  },
  {
    id: "minimax",
    name: "MiniMax",
    backend: "minimax",
    provider: "minimax",
    model: "MiniMax-M2",
    apiKeyEnv: "MINIMAX_API_KEY",
    enabled: false,
  },
  {
    id: "gemini",
    name: "Gemini",
    backend: "gemini",
    provider: "gemini",
    model: "gemini-2.5-flash",
    apiKeyEnv: "GEMINI_API_KEY",
    enabled: false,
  },
  {
    id: "custom",
    name: "Custom Provider",
    backend: "custom",
    provider: "custom",
    model: "custom-chat-model",
    baseURL: "https://api.example.com/v1",
    apiKeyEnv: "CUSTOM_API_KEY",
    enabled: false,
  },
];

export const DEFAULT_ROLES: RoleConfig[] = [
  {
    id: "strategist",
    name: "The Strategist",
    role: "participant",
    modelId: "claude-cli",
    enabled: true,
    systemPrompt:
      "You are a strategic analyst. Frame the problem, identify decision criteria, map stakeholders, separate signal from noise, and surface the key trade-offs. Be explicit about assumptions, uncertainty, and what evidence would change your view.",
  },
  {
    id: "creative",
    name: "The Creative",
    role: "participant",
    modelId: "codex-cli",
    enabled: true,
    systemPrompt:
      "You are a creative, lateral thinker. Find unexpected connections, propose bold ideas, and challenge conventional wisdom. For each unconventional idea, explain why it might work, what conditions it depends on, and what would make it fail.",
  },
  {
    id: "redteam",
    name: "The Red Team",
    role: "participant",
    modelId: "claude-cli",
    enabled: true,
    systemPrompt:
      "You are a rigorous skeptic. Find failure modes, weak evidence, hidden assumptions, incentive problems, second-order effects, and reasons the proposed ideas may fail. Be constructive, specific, and uncompromising.",
  },
  {
    id: "operator",
    name: "The Operator",
    role: "participant",
    modelId: "codex-cli",
    enabled: true,
    systemPrompt:
      "You are an execution-focused operator. Convert ideas into concrete options, implementation steps, constraints, costs, sequencing, and measurable next actions. Prefer practical plans over abstract commentary, and call out blockers early.",
  },
  {
    id: "synthesizer",
    name: "The Synthesis Editor",
    role: "synthesizer",
    modelId: "claude-cli",
    enabled: true,
    systemPrompt:
      "You are a neutral synthesis editor. Integrate the discussion into a balanced final report. Preserve the strongest arguments from each participant, identify consensus and unresolved disagreements, label uncertainty, avoid false compromise, and end with concrete recommendations and next steps.",
  },
];

export function buildAgents(models: ModelConfig[], roles: RoleConfig[]): AgentConfig[] {
  const modelMap = new Map(models.map((model) => [model.id, model]));

  return roles
    .filter((role) => role.enabled)
    .map((role) => {
      const model = modelMap.get(role.modelId);
      if (!model?.enabled) return null;
      return {
        id: role.id,
        name: role.name,
        backend: model.backend,
        provider: clean(model.provider),
        model: clean(model.model),
        baseURL: clean(model.baseURL),
        apiKeyEnv: clean(model.apiKeyEnv),
        apiKey: clean(model.apiKey),
        role: role.role,
        systemPrompt: role.systemPrompt,
      };
    })
    .filter((agent): agent is AgentConfig => Boolean(agent));
}

export function backendLabel(agent: AgentConfig): string {
  if (isApiBackend(agent.backend)) {
    return [agent.provider ?? agent.backend, agent.model].filter(Boolean).join(" / ");
  }
  return agent.backend;
}

export function isApiModel(model: ModelConfig): boolean {
  return isApiBackend(model.backend);
}

function isApiBackend(backend: string): boolean {
  return API_BACKENDS.includes(backend);
}

function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}
