import type {
  AgentConfig,
  AgentBackend,
  DiscussionEvents,
  Message,
  PhaseResult,
} from "./types.js";
import { buildSynthesisPrompt } from "./prompts.js";

const SYNTHESIZER_SYSTEM_PROMPT =
  "You are a neutral synthesis editor. Produce a balanced, comprehensive report that integrates the strongest insights from all participants. Preserve material disagreements, label uncertainty, distinguish evidence from speculation, and end with concrete next steps. Do not over-weight any single participant, including yourself.";

export async function runSynthesizePhase(
  topic: string,
  agents: AgentConfig[],
  backends: Map<string, AgentBackend>,
  allMessages: Message[],
  events?: DiscussionEvents
): Promise<PhaseResult> {
  events?.onPhaseStart?.("synthesize");

  const synthesizer =
    agents.find((agent) => agent.role === "synthesizer") ?? agents[0];
  events?.onAgentStart?.(synthesizer.id, "synthesize", 1);

  const backend = backends.get(synthesizer.id)!;
  const prompt = buildSynthesisPrompt(topic, allMessages, agents);

  const content = await backend.invoke(prompt, {
    systemPrompt: synthesizer.systemPrompt ?? SYNTHESIZER_SYSTEM_PROMPT,
    model: synthesizer.model,
    onStreamReset: () =>
      events?.onMessageStreamStart?.({
        agentId: synthesizer.id,
        phase: "synthesize",
        round: 1,
        timestamp: Date.now(),
      }),
    onChunk: (chunk) =>
      events?.onMessageStreamChunk?.({
        agentId: synthesizer.id,
        phase: "synthesize",
        round: 1,
        chunk,
        timestamp: Date.now(),
      }),
  });

  const message: Message = {
    agentId: synthesizer.id,
    phase: "synthesize",
    round: 1,
    content,
    timestamp: Date.now(),
  };

  events?.onAgentDone?.(synthesizer.id, "synthesize", 1);
  events?.onMessage?.(message);

  return { messages: [message] };
}
