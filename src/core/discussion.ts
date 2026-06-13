import { nanoid } from "nanoid";
import type {
  AgentBackend,
  DiscussionEvents,
  DiscussionOptions,
  DiscussionState,
} from "./types.js";
import { createBackend } from "../agents/backend.js";
import { sanitizeAgents } from "./agents.js";
import { runDivergePhase } from "./phase-diverge.js";
import { runConvergePhase } from "./phase-converge.js";
import { runSynthesizePhase } from "./phase-synthesize.js";

export async function runDiscussion(
  options: DiscussionOptions,
  events?: DiscussionEvents
): Promise<DiscussionState> {
  const state: DiscussionState = {
    id: nanoid(10),
    topic: options.topic,
    agents: sanitizeAgents(options.agents),
    messages: [],
    phase: "diverge",
    startedAt: Date.now(),
  };

  const backends = new Map<string, AgentBackend>();
  for (const agent of options.agents) {
    backends.set(agent.id, createBackend(agent));
  }

  const participantAgents = options.agents.filter(
    (agent) => agent.role !== "synthesizer"
  );
  if (participantAgents.length === 0) {
    throw new Error("At least one participant agent is required");
  }

  // Preflight: confirm each distinct backend CLI is reachable before starting.
  const probed = new Map<string, AgentBackend>();
  for (const agent of options.agents) {
    if (!probed.has(agent.backend)) {
      probed.set(agent.backend, backends.get(agent.id)!);
    }
  }
  await Promise.all(
    [...probed].map(async ([name, backend]) => {
      let ok = false;
      try {
        ok = await backend.isAvailable();
      } catch {
        ok = false;
      }
      events?.onPreflight?.(name, ok);
    })
  );

  // Phase 1: Diverge
  const divergeResult = await runDivergePhase(
    state.topic,
    participantAgents,
    backends,
    events
  );
  state.messages.push(...divergeResult.messages);

  // Phase 2: Converge
  state.phase = "converge";
  const convergeResult = await runConvergePhase(
    state.topic,
    participantAgents,
    backends,
    state.messages,
    options.convergeRounds ?? 2,
    events
  );
  state.messages.push(...convergeResult.messages);

  // Phase 3: Synthesize
  state.phase = "synthesize";
  const synthesizeResult = await runSynthesizePhase(
    state.topic,
    state.agents,
    backends,
    state.messages,
    events
  );
  state.messages.push(...synthesizeResult.messages);

  state.phase = "complete";
  state.completedAt = Date.now();
  return state;
}
