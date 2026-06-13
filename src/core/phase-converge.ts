import type {
  AgentConfig,
  AgentBackend,
  DiscussionEvents,
  Message,
  PhaseResult,
} from "./types.js";
import { buildConvergePrompt } from "./prompts.js";

export async function runConvergePhase(
  topic: string,
  agents: AgentConfig[],
  backends: Map<string, AgentBackend>,
  priorMessages: Message[],
  rounds: number,
  events?: DiscussionEvents
): Promise<PhaseResult> {
  events?.onPhaseStart?.("converge");
  const allMessages: Message[] = [];

  for (let round = 1; round <= rounds; round++) {
    const contextMessages = [...priorMessages, ...allMessages];

    const roundResults = await Promise.all(
      agents.map(async (agent) => {
        events?.onAgentStart?.(agent.id, "converge", round);
        const backend = backends.get(agent.id)!;

        const myPrevious = contextMessages.filter(
          (m) => m.agentId === agent.id
        );
        const others = contextMessages.filter(
          (m) => m.agentId !== agent.id
        );

        const prompt = buildConvergePrompt(
          topic,
          myPrevious,
          others,
          agents,
          round,
          rounds
        );

        const content = await backend.invoke(prompt, {
          systemPrompt: agent.systemPrompt,
          model: agent.model,
          onStreamReset: () =>
            events?.onMessageStreamStart?.({
              agentId: agent.id,
              phase: "converge",
              round,
              timestamp: Date.now(),
            }),
          onChunk: (chunk) =>
            events?.onMessageStreamChunk?.({
              agentId: agent.id,
              phase: "converge",
              round,
              chunk,
              timestamp: Date.now(),
            }),
        });

        const message: Message = {
          agentId: agent.id,
          phase: "converge",
          round,
          content,
          timestamp: Date.now(),
        };
        events?.onAgentDone?.(agent.id, "converge", round);
        events?.onMessage?.(message);
        return message;
      })
    );

    allMessages.push(...roundResults);
  }

  return { messages: allMessages };
}
