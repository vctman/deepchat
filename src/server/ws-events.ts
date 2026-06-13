import type { DiscussionEvents, DiscussionState, Phase, AgentConfig } from "../core/types.js";
import { sanitizeAgents } from "../core/agents.js";

export type BroadcastFn = (event: WsEvent) => void;

export interface WsEvent {
  type: string;
  payload?: unknown;
}

export function createWsEvents(broadcast: BroadcastFn): DiscussionEvents {
  return {
    onPreflight(backend: string, ok: boolean) {
      broadcast({ type: "preflight", payload: { backend, ok } });
    },
    onPhaseStart(phase: Phase) {
      broadcast({ type: "phase:start", payload: { phase } });
    },
    onAgentStart(agentId: string, phase: Phase, round: number) {
      broadcast({ type: "agent:start", payload: { agentId, phase, round } });
    },
    onAgentDone(agentId: string, phase: Phase, round: number) {
      broadcast({ type: "agent:done", payload: { agentId, phase, round } });
    },
    onMessageStreamStart(message) {
      broadcast({ type: "message:stream:start", payload: message });
    },
    onMessageStreamChunk(chunk) {
      broadcast({ type: "message:stream:chunk", payload: chunk });
    },
    onMessage(message) {
      broadcast({ type: "message", payload: message });
    },
  };
}

export function broadcastDiscussionStart(
  broadcast: BroadcastFn,
  topic: string,
  agents: AgentConfig[]
) {
  broadcast({ type: "discussion:start", payload: { topic, agents: sanitizeAgents(agents) } });
}

export function broadcastDiscussionComplete(
  broadcast: BroadcastFn,
  state: DiscussionState
) {
  broadcast({ type: "discussion:complete", payload: state });
}

export function mergeEvents(...sources: DiscussionEvents[]): DiscussionEvents {
  return {
    onPreflight(backend, ok) {
      sources.forEach((s) => s.onPreflight?.(backend, ok));
    },
    onPhaseStart(phase) {
      sources.forEach((s) => s.onPhaseStart?.(phase));
    },
    onAgentStart(agentId, phase, round) {
      sources.forEach((s) => s.onAgentStart?.(agentId, phase, round));
    },
    onAgentDone(agentId, phase, round) {
      sources.forEach((s) => s.onAgentDone?.(agentId, phase, round));
    },
    onMessageStreamStart(message) {
      sources.forEach((s) => s.onMessageStreamStart?.(message));
    },
    onMessageStreamChunk(chunk) {
      sources.forEach((s) => s.onMessageStreamChunk?.(chunk));
    },
    onMessage(message) {
      sources.forEach((s) => s.onMessage?.(message));
    },
  };
}
