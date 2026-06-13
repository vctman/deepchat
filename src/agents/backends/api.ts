import { streamText } from "ai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { AgentConfig } from "../../core/types.js";
import type { CliBackend, CliInvokeOptions } from "./types.js";

interface ProviderPreset {
  provider: string;
  baseURL: string;
  apiKeyEnv: string[];
  model: string;
}

const PROVIDERS: Record<string, ProviderPreset> = {
  deepseek: {
    provider: "deepseek",
    baseURL: "https://api.deepseek.com",
    apiKeyEnv: ["DEEPSEEK_API_KEY"],
    model: "deepseek-chat",
  },
  kimi: {
    provider: "kimi",
    baseURL: "https://api.moonshot.cn/v1",
    apiKeyEnv: ["KIMI_API_KEY", "MOONSHOT_API_KEY"],
    model: "kimi-k2.5",
  },
  moonshot: {
    provider: "kimi",
    baseURL: "https://api.moonshot.cn/v1",
    apiKeyEnv: ["KIMI_API_KEY", "MOONSHOT_API_KEY"],
    model: "kimi-k2.5",
  },
  minimax: {
    provider: "minimax",
    baseURL: "https://api.minimax.io/v1",
    apiKeyEnv: ["MINIMAX_API_KEY"],
    model: "MiniMax-M2",
  },
  gemini: {
    provider: "gemini",
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai",
    apiKeyEnv: ["GEMINI_API_KEY", "GOOGLE_GENERATIVE_AI_API_KEY"],
    model: "gemini-2.5-flash",
  },
};

export class ApiBackend implements CliBackend {
  readonly name: string;
  private readonly config: RequiredApiConfig;

  constructor(agent: AgentConfig = { id: "api", name: "API", backend: "api" }) {
    this.config = resolveApiConfig(agent);
    this.name = this.config.provider;
  }

  async invoke(prompt: string, options?: CliInvokeOptions): Promise<string> {
    const apiKey = resolveApiKey(this.config);
    options?.onStreamReset?.();
    let streamError: unknown;

    const provider = createOpenAICompatible({
      name: this.config.provider,
      baseURL: this.config.baseURL,
      apiKey,
      headers: this.config.headers,
      queryParams: this.config.queryParams,
      includeUsage: true,
    });

    let content = "";
    const result = streamText({
      model: provider.chatModel(options?.model ?? this.config.model),
      system: options?.systemPrompt,
      prompt,
      timeout: options?.timeout,
      onError({ error }) {
        streamError = error;
      },
    });

    for await (const part of result.textStream) {
      content += part;
      options?.onChunk?.(part);
    }

    if (streamError) {
      const message =
        streamError instanceof Error ? streamError.message : String(streamError);
      throw new Error(`${this.config.provider} stream failed: ${message}`);
    }

    return content.trim();
  }

  async isAvailable(): Promise<boolean> {
    try {
      resolveApiKey(this.config);
      return Boolean(this.config.baseURL && this.config.model);
    } catch {
      return false;
    }
  }
}

interface RequiredApiConfig {
  provider: string;
  baseURL: string;
  apiKeyEnv: string[];
  apiKey?: string;
  model: string;
  headers?: Record<string, string>;
  queryParams?: Record<string, string>;
}

function resolveApiConfig(agent: AgentConfig): RequiredApiConfig {
  const providerKey = (agent.provider ?? agent.backend).toLowerCase();
  const preset = PROVIDERS[providerKey];

  if (!preset && providerKey !== "api" && providerKey !== "custom") {
    throw new Error(`Unknown API provider "${providerKey}"`);
  }

  const provider = agent.provider ?? preset?.provider ?? "custom";
  const baseURL = agent.baseURL ?? preset?.baseURL;
  const apiKeyEnv = agent.apiKeyEnv
    ? [agent.apiKeyEnv]
    : preset?.apiKeyEnv ?? ["PROVIDER_API_KEY"];
  const model = agent.model ?? preset?.model;

  if (!baseURL) {
    throw new Error(
      `API backend "${agent.id}" requires baseURL or a known provider preset`
    );
  }
  if (!model) {
    throw new Error(`API backend "${agent.id}" requires model`);
  }

  return {
    provider,
    baseURL,
    apiKeyEnv,
    apiKey: agent.apiKey,
    model,
    headers: agent.headers,
    queryParams: agent.queryParams,
  };
}

function resolveApiKey(config: RequiredApiConfig): string {
  if (config.apiKey) return config.apiKey;

  for (const envName of config.apiKeyEnv) {
    const value = process.env[envName];
    if (value) return value;
  }

  throw new Error(
    `${config.provider} API key is missing. Set one of: ${config.apiKeyEnv.join(", ")}`
  );
}
