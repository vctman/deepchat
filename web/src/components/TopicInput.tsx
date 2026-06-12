import { useState, type FormEvent } from "react";

interface Props {
  onSubmit: (topic: string) => void;
}

export function TopicInput({ onSubmit }: Props) {
  const [value, setValue] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const topic = value.trim();
    if (topic) {
      onSubmit(topic);
      setValue("");
    }
  };

  return (
    <form className="topic-input" onSubmit={handleSubmit}>
      <input
        type="text"
        className="topic-field"
        placeholder="Enter a topic for multi-agent discussion..."
        value={value}
        onChange={(e) => setValue(e.target.value)}
        autoFocus
      />
      <button type="submit" className="topic-btn" disabled={!value.trim()}>
        Start Discussion
      </button>
    </form>
  );
}
