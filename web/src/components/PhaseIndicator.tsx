import type { Phase } from "../hooks/useDiscussion";

const phases: { key: Phase; label: string }[] = [
  { key: "diverge", label: "Diverge" },
  { key: "converge", label: "Converge" },
  { key: "synthesize", label: "Synthesize" },
];

interface Props {
  current: Phase;
}

export function PhaseIndicator({ current }: Props) {
  const currentIdx = phases.findIndex((p) => p.key === current);
  const isComplete = current === "complete";

  return (
    <div className="phase-indicator">
      {phases.map((p, i) => {
        let status = "pending";
        if (isComplete || i < currentIdx) status = "done";
        else if (i === currentIdx) status = "active";

        return (
          <div key={p.key} className={`phase-step phase-step-${status}`}>
            <div className="phase-dot" />
            <span className="phase-label">{p.label}</span>
            {i < phases.length - 1 && <div className="phase-line" />}
          </div>
        );
      })}
    </div>
  );
}
