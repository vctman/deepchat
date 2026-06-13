import { useEffect, useRef } from "react";
import type { Message, AgentConfig, Phase } from "../hooks/useDiscussion";
import { AgentCard } from "./AgentCard";

interface Props {
  messages: Message[];
  agents: AgentConfig[];
  thinking: Set<string>;
  phase: Phase;
}

const phaseTitle: Record<string, string> = {
  diverge: "Diverge — Independent Exploration",
  converge: "Converge — Critique & Refinement",
  synthesize: "Synthesis — Final Integration",
};

export function MessageFlow({ messages, agents, thinking, phase }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const agentMap = new Map(agents.map((a) => [a.id, a]));
  const colorMap = new Map(agents.map((a, i) => [a.id, i]));
  const streamingAgents = new Set(
    messages
      .filter((message) => message.streaming)
      .map((message) => message.agentId)
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, thinking.size]);

  let lastPhaseKey = "";

  return (
    <div className="timeline">
      {messages.map((msg) => {
        const phaseKey =
          msg.phase === "converge"
            ? `converge-${msg.round}`
            : msg.phase;
        const showHeader = phaseKey !== lastPhaseKey;
        lastPhaseKey = phaseKey;

        const agent = agentMap.get(msg.agentId);
        return (
          <div
            key={`${msg.agentId}-${msg.phase}-${msg.round}`}
            className="timeline-entry fade-in"
          >
            {showHeader && (
              <div className="timeline-phase-header">
                <span className="timeline-phase-dot" />
                <span>
                  {phaseTitle[msg.phase] ?? msg.phase}
                  {msg.phase === "converge" ? ` — Round ${msg.round}` : ""}
                </span>
              </div>
            )}
            <AgentCard
              agentId={msg.agentId}
              agentName={agent?.name ?? msg.agentId}
              backend={agent?.backend ?? ""}
              content={msg.content}
              phase={msg.phase}
              round={msg.round}
              colorIndex={colorMap.get(msg.agentId) ?? 0}
              isThinking={msg.streaming}
              revealContent={msg.revealContent}
            />
          </div>
        );
      })}

      {thinking.size > 0 && (
        <div className="timeline-thinking">
          {[...thinking]
            .filter((agentId) => !streamingAgents.has(agentId))
            .map((agentId) => {
              const agent = agentMap.get(agentId);
              return (
                <AgentCard
                  key={agentId}
                  agentId={agentId}
                  agentName={agent?.name ?? agentId}
                  backend={agent?.backend ?? ""}
                  content=""
                  phase={phase}
                  round={0}
                  colorIndex={colorMap.get(agentId) ?? 0}
                  isThinking
                />
              );
            })}
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
