import type { Phase, AgentConfig } from "../hooks/useDiscussion";
import { backendLabel } from "../config/agents";

interface Props {
  topic: string;
  phase: Phase;
  agents: AgentConfig[];
}

const phaseLabels: Record<Phase, string> = {
  waiting: "Waiting...",
  diverge: "Phase 1: Diverge",
  converge: "Phase 2: Converge",
  synthesize: "Phase 3: Synthesize",
  complete: "Complete",
};

export function Header({ topic, phase, agents }: Props) {
  const participants = agents.filter((agent) => agent.role !== "synthesizer");
  const synthesizer = agents.find((agent) => agent.role === "synthesizer");

  return (
    <header className="header">
      <div className="header-left">
        <h1 className="logo">deepchat</h1>
        {topic && <p className="topic">{topic}</p>}
      </div>
      <div className="header-right">
        <div className="agents-badges">
          {participants.map((a) => (
            <span key={a.id} className="agent-badge">
              {a.name}
              <span className="badge-backend">{backendLabel(a)}</span>
            </span>
          ))}
          {synthesizer && (
            <span key={synthesizer.id} className="agent-badge">
              {synthesizer.name}
              <span className="badge-backend">{backendLabel(synthesizer)}</span>
            </span>
          )}
        </div>
        <span className={`phase-tag phase-${phase}`}>
          {phaseLabels[phase]}
        </span>
      </div>
    </header>
  );
}
