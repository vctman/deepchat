import type { Phase, AgentConfig } from "../hooks/useDiscussion";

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
  return (
    <header className="header">
      <div className="header-left">
        <h1 className="logo">deepchat</h1>
        {topic && <p className="topic">{topic}</p>}
      </div>
      <div className="header-right">
        <div className="agents-badges">
          {agents.map((a) => (
            <span key={a.id} className="agent-badge">
              {a.name}
              <span className="badge-backend">{a.backend}</span>
            </span>
          ))}
        </div>
        <span className={`phase-tag phase-${phase}`}>
          {phaseLabels[phase]}
        </span>
      </div>
    </header>
  );
}
