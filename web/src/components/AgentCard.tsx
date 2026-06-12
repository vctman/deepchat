import { useMemo } from "react";
import { marked } from "marked";

const COLORS = ["#e8f4fd", "#e8fdf0", "#fdf3e8", "#f0e8fd", "#fde8ee"];

interface Props {
  agentId: string;
  agentName: string;
  backend: string;
  content: string;
  phase: string;
  round: number;
  colorIndex: number;
  isThinking?: boolean;
}

export function AgentCard({
  agentName,
  backend,
  content,
  phase,
  round,
  colorIndex,
  isThinking,
}: Props) {
  const bg = COLORS[colorIndex % COLORS.length];
  const html = useMemo(() => marked.parse(content) as string, [content]);

  return (
    <div className="agent-card" style={{ borderLeftColor: bg.replace("fd", "90").replace("e8", "60") }}>
      <div className="agent-card-header" style={{ backgroundColor: bg }}>
        <span className="agent-name">{agentName}</span>
        <span className="agent-meta">
          {backend} &middot; {phase}
          {phase === "converge" ? ` R${round}` : ""}
        </span>
      </div>
      <div
        className="agent-card-body"
        dangerouslySetInnerHTML={{ __html: html }}
      />
      {isThinking && (
        <div className="thinking-indicator">
          <span className="dot" />
          <span className="dot" />
          <span className="dot" />
        </div>
      )}
    </div>
  );
}
