import type { DiscussionSummary } from "../hooks/useDiscussion";

interface Props {
  items: DiscussionSummary[];
  onSelect: (id: string) => void;
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleDateString("zh-CN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

function formatDuration(start: number, end?: number): string {
  if (!end) return "—";
  const s = Math.round((end - start) / 1000);
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`;
}

export function HistoryList({ items, onSelect }: Props) {
  if (items.length === 0) {
    return <p className="history-empty">No discussions yet. Start one above.</p>;
  }

  return (
    <div className="history-list">
      <h3 className="history-title">Recent Discussions</h3>
      {items.map((item) => (
        <button key={item.id} className="history-item" onClick={() => onSelect(item.id)}>
          <div className="history-item-main">
            <span className="history-topic">{item.topic}</span>
            <span className="history-meta">
              {formatDate(item.startedAt)} · {formatDuration(item.startedAt, item.completedAt)}
            </span>
          </div>
          <div className="history-agents">
            {item.agents.map((a) => (
              <span key={a.id} className="history-agent-badge">{a.name}</span>
            ))}
          </div>
        </button>
      ))}
    </div>
  );
}
