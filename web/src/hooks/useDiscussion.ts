import { useState, useEffect, useRef, useCallback } from "react";

export interface AgentConfig {
  id: string;
  name: string;
  backend: string;
  provider?: string;
  model?: string;
  baseURL?: string;
  apiKeyEnv?: string;
  apiKey?: string;
  systemPrompt?: string;
  role?: "participant" | "synthesizer";
}

export interface Message {
  agentId: string;
  phase: string;
  round: number;
  content: string;
  timestamp: number;
  streaming?: boolean;
  revealContent?: boolean;
}

export type Phase = "waiting" | "diverge" | "converge" | "synthesize" | "complete";
export type View = "home" | "discussing" | "review";

export interface DiscussionSummary {
  id: string;
  topic: string;
  agents: AgentConfig[];
  startedAt: number;
  completedAt?: number;
}

export interface DiscussionState {
  view: View;
  topic: string;
  agents: AgentConfig[];
  phase: Phase;
  messages: Message[];
  thinking: Set<string>;
  history: DiscussionSummary[];
  reviewMessages: Message[];
  reviewTopic: string;
  connections: { backend: string; ok: boolean }[];
  error: string | null;
}

const initial: DiscussionState = {
  view: "home",
  topic: "",
  agents: [],
  phase: "waiting",
  messages: [],
  thinking: new Set(),
  history: [],
  reviewMessages: [],
  reviewTopic: "",
  connections: [],
  error: null,
};

function messageKey(
  message: Pick<Message, "agentId" | "phase" | "round">
): string {
  return `${message.agentId}:${message.phase}:${message.round}`;
}

function upsertMessage(messages: Message[], nextMessage: Message): Message[] {
  const key = messageKey(nextMessage);
  const index = messages.findIndex((message) => messageKey(message) === key);
  if (index === -1) {
    return [...messages, nextMessage];
  }

  const next = [...messages];
  next[index] = nextMessage;
  return next;
}

export function useDiscussion() {
  const [state, setState] = useState<DiscussionState>(initial);
  const wsRef = useRef<WebSocket | null>(null);

  const send = useCallback((type: string, payload?: unknown) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type, payload }));
    }
  }, []);

  const submitTopic = useCallback((topic: string, agents?: AgentConfig[]) => {
    send("topic:submit", { topic, agents });
    setState((prev) => ({
      ...prev,
      view: "discussing",
      phase: "waiting",
      messages: [],
      thinking: new Set(),
      connections: [],
      topic,
      error: null,
    }));
  }, [send]);

  const loadHistory = useCallback(() => {
    send("history:list");
  }, [send]);

  const loadRecord = useCallback((id: string) => {
    send("history:load", { id });
  }, [send]);

  const goHome = useCallback(() => {
    setState((prev) => ({
      ...prev,
      view: "home",
      phase: "waiting",
      messages: [],
      thinking: new Set(),
      topic: "",
      reviewMessages: [],
      reviewTopic: "",
    }));
    loadHistory();
  }, [loadHistory]);

  const handleEvent = useCallback((event: MessageEvent) => {
    const data = JSON.parse(event.data);
    const { type, payload } = data;

    setState((prev) => {
      switch (type) {
        case "discussion:start":
          return {
            ...prev,
            view: "discussing",
            topic: payload.topic,
            agents: payload.agents,
            phase: "waiting",
            messages: [],
            thinking: new Set(),
            connections: [],
          };

        case "preflight":
          return {
            ...prev,
            connections: [
              ...prev.connections.filter((c) => c.backend !== payload.backend),
              { backend: payload.backend, ok: payload.ok },
            ],
          };

        case "phase:start":
          return { ...prev, phase: payload.phase };

        case "agent:start":
          return { ...prev, thinking: new Set(prev.thinking).add(payload.agentId) };

        case "agent:done": {
          const next = new Set(prev.thinking);
          next.delete(payload.agentId);
          return { ...prev, thinking: next };
        }

        case "message:stream:start": {
          const draft: Message = {
            agentId: payload.agentId,
            phase: payload.phase,
            round: payload.round,
            content: "",
            timestamp: payload.timestamp,
            streaming: true,
          };
          return { ...prev, messages: upsertMessage(prev.messages, draft) };
        }

        case "message:stream:chunk": {
          const key = messageKey(payload);
          const index = prev.messages.findIndex(
            (message) => messageKey(message) === key
          );
          const draft: Message = {
            agentId: payload.agentId,
            phase: payload.phase,
            round: payload.round,
            content: payload.chunk,
            timestamp: payload.timestamp,
            streaming: true,
          };

          if (index === -1) {
            return { ...prev, messages: [...prev.messages, draft] };
          }

          const next = [...prev.messages];
          next[index] = {
            ...next[index],
            content: next[index].content + payload.chunk,
            timestamp: payload.timestamp,
            streaming: true,
          };
          return { ...prev, messages: next };
        }

        case "message":
          {
            const existing = prev.messages.find(
              (message) => messageKey(message) === messageKey(payload)
            );
            return {
              ...prev,
              messages: upsertMessage(prev.messages, {
                ...payload,
                streaming: false,
                revealContent: !existing,
              }),
            };
          }

        case "discussion:complete":
          return {
            ...prev,
            phase: "complete",
            topic: payload.topic ?? prev.topic,
            agents: payload.agents ?? prev.agents,
            messages: payload.messages ?? prev.messages,
          };

        case "history:list":
          return { ...prev, history: payload };

        case "history:load":
          return {
            ...prev,
            view: "review",
            reviewMessages: payload.messages,
            reviewTopic: payload.topic,
            agents: payload.agents,
          };

        case "error":
          return { ...prev, error: payload.message };

        default:
          return prev;
      }
    });
  }, []);

  useEffect(() => {
    const protocol = location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${protocol}//${location.host}`);
    wsRef.current = ws;

    ws.addEventListener("open", () => {
      ws.send(JSON.stringify({ type: "history:list" }));
    });
    ws.addEventListener("message", handleEvent);
    ws.addEventListener("close", () => {
      setTimeout(() => {
        const retry = new WebSocket(`${protocol}//${location.host}`);
        retry.addEventListener("message", handleEvent);
        retry.addEventListener("open", () => {
          retry.send(JSON.stringify({ type: "history:list" }));
        });
        wsRef.current = retry;
      }, 2000);
    });

    return () => ws.close();
  }, [handleEvent]);

  return { state, submitTopic, loadHistory, loadRecord, goHome };
}
