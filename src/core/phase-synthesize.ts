import type {
  AgentConfig,
  AgentBackend,
  DiscussionEvents,
  Message,
  PhaseResult,
} from "./types.js";
import { buildSynthesisPrompt } from "./prompts.js";

const SYNTHESIZER_SYSTEM_PROMPT =
  "You are a discussion synthesizer. Produce a balanced, comprehensive summary that integrates the best insights from all participants. Structure it clearly with key agreements, disagreements, and actionable conclusions.";

export async function runSynthesizePhase(
  topic: string,
  agents: AgentConfig[],
  backends: Map<string, AgentBackend>,
  allMessages: Message[],
  events?: DiscussionEvents
): Promise<PhaseResult> {
  events?.onPhaseStart?.("synthesize");

  const synthesizer = agents[0];
  events?.onAgentStart?.(synthesizer.id, "synthesize", 1);

  const backend = backends.get(synthesizer.id)!;
  const prompt = buildSynthesisPrompt(topic, allMessages, agents);

  const content = await backend.invoke(prompt, {
    systemPrompt: SYNTHESIZER_SYSTEM_PROMPT,
    model: synthesizer.model,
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
