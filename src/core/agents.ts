import type { AgentConfig } from "./types.js";

export function sanitizeAgent(agent: AgentConfig): AgentConfig {
  const { apiKey, ...safeAgent } = agent;
  void apiKey;
  return safeAgent;
}

export function sanitizeAgents(agents: AgentConfig[]): AgentConfig[] {
  return agents.map(sanitizeAgent);
}
