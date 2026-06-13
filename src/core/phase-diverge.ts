import type {
  AgentConfig,
  AgentBackend,
  DiscussionEvents,
  Message,
  PhaseResult,
} from "./types.js";
import { buildDivergePrompt } from "./prompts.js";

export async function runDivergePhase(
  topic: string,
  agents: AgentConfig[],
  backends: Map<string, AgentBackend>,
  events?: DiscussionEvents
): Promise<PhaseResult> {
  events?.onPhaseStart?.("diverge");
  const prompt = buildDivergePrompt(topic);

  const results = await Promise.all(
    agents.map(async (agent) => {
      events?.onAgentStart?.(agent.id, "diverge", 1);
      const backend = backends.get(agent.id)!;
      const content = await backend.invoke(prompt, {
        systemPrompt: agent.systemPrompt,
        model: agent.model,
        onStreamReset: () =>
          events?.onMessageStreamStart?.({
            agentId: agent.id,
            phase: "diverge",
            round: 1,
            timestamp: Date.now(),
          }),
        onChunk: (chunk) =>
          events?.onMessageStreamChunk?.({
            agentId: agent.id,
            phase: "diverge",
            round: 1,
            chunk,
            timestamp: Date.now(),
          }),
      });
      const message: Message = {
        agentId: agent.id,
        phase: "diverge",
        round: 1,
        content,
        timestamp: Date.now(),
      };
      events?.onAgentDone?.(agent.id, "diverge", 1);
      events?.onMessage?.(message);
      return message;
    })
  );

  return { messages: results };
}
