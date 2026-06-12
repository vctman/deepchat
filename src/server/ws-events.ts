import type { DiscussionEvents, DiscussionState, Phase, AgentConfig } from "../core/types.js";

export type BroadcastFn = (event: WsEvent) => void;

export interface WsEvent {
  type: string;
  payload?: unknown;
}

export function createWsEvents(broadcast: BroadcastFn): DiscussionEvents {
  return {
    onPhaseStart(phase: Phase) {
      broadcast({ type: "phase:start", payload: { phase } });
    },
    onAgentStart(agentId: string, phase: Phase, round: number) {
      broadcast({ type: "agent:start", payload: { agentId, phase, round } });
    },
    onAgentDone(agentId: string, phase: Phase, round: number) {
      broadcast({ type: "agent:done", payload: { agentId, phase, round } });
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
  broadcast({ type: "discussion:start", payload: { topic, agents } });
}

export function broadcastDiscussionComplete(
  broadcast: BroadcastFn,
  state: DiscussionState
) {
  broadcast({ type: "discussion:complete", payload: state });
}

export function mergeEvents(...sources: DiscussionEvents[]): DiscussionEvents {
  return {
    onPhaseStart(phase) {
      sources.forEach((s) => s.onPhaseStart?.(phase));
    },
    onAgentStart(agentId, phase, round) {
      sources.forEach((s) => s.onAgentStart?.(agentId, phase, round));
    },
    onAgentDone(agentId, phase, round) {
      sources.forEach((s) => s.onAgentDone?.(agentId, phase, round));
    },
    onMessage(message) {
      sources.forEach((s) => s.onMessage?.(message));
    },
  };
}
