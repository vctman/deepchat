import { useState, type FormEvent } from "react";

interface Props {
  onSubmit: (topic: string) => void;
  disabled?: boolean;
}

export function TopicInput({ onSubmit, disabled }: Props) {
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
      <button type="submit" className="topic-btn" disabled={!value.trim() || disabled}>
        Start Discussion
      </button>
    </form>
  );
}
