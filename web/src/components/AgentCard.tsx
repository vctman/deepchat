import { useEffect, useMemo, useState } from "react";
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
  revealContent?: boolean;
}

export function AgentCard({
  agentName,
  backend,
  content,
  phase,
  round,
  colorIndex,
  isThinking,
  revealContent,
}: Props) {
  const bg = COLORS[colorIndex % COLORS.length];
  const [visibleContent, setVisibleContent] = useState(content);

  useEffect(() => {
    if (!revealContent || !content) {
      setVisibleContent(content);
      return;
    }

    let cancelled = false;
    let index = 0;
    setVisibleContent("");

    const timer = setInterval(() => {
      if (cancelled) return;
      index = Math.min(index + 48, content.length);
      setVisibleContent(content.slice(0, index));
      if (index >= content.length) {
        clearInterval(timer);
      }
    }, 24);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [content, revealContent]);

  const html = useMemo(() => marked.parse(visibleContent) as string, [visibleContent]);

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
      {(isThinking || visibleContent.length < content.length) && (
        <div className="thinking-indicator">
          <span className="dot" />
          <span className="dot" />
          <span className="dot" />
        </div>
      )}
    </div>
  );
}
