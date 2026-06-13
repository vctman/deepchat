type ChunkHandler = (chunk: string) => void;

interface JsonLineParser {
  push(chunk: string): void;
  finish(): string;
}

export function createClaudeStreamParser(onChunk?: ChunkHandler): JsonLineParser {
  let buffer = "";
  let accumulated = "";
  let result = "";

  const emitFromFullText = (text: string) => {
    if (!text) return;
    if (text.startsWith(accumulated)) {
      const delta = text.slice(accumulated.length);
      accumulated = text;
      if (delta) onChunk?.(delta);
      return;
    }

    accumulated += text;
    onChunk?.(text);
  };

  const handleLine = (line: string) => {
    if (!line.trim().startsWith("{")) return;
    let event: any;
    try {
      event = JSON.parse(line);
    } catch {
      return;
    }

    if (event.type === "assistant" && Array.isArray(event.message?.content)) {
      const text = event.message.content
        .filter((part: any) => part?.type === "text" && typeof part.text === "string")
        .map((part: any) => part.text)
        .join("");
      emitFromFullText(text);
    }

    if (event.type === "result" && typeof event.result === "string") {
      result = event.result;
      emitFromFullText(result);
    }
  };

  return {
    push(chunk: string) {
      buffer += chunk;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) handleLine(line);
    },
    finish() {
      if (buffer) {
        handleLine(buffer);
        buffer = "";
      }
      return (result || accumulated).trim();
    },
  };
}

export function createCodexJsonParser(onChunk?: ChunkHandler): JsonLineParser {
  let buffer = "";
  let accumulated = "";
  let result = "";

  const emitFromFullText = (text: string) => {
    if (!text) return;
    if (text.startsWith(accumulated)) {
      const delta = text.slice(accumulated.length);
      accumulated = text;
      if (delta) onChunk?.(delta);
      return;
    }

    accumulated += text;
    onChunk?.(text);
  };

  const emitDelta = (delta: string) => {
    if (!delta) return;
    accumulated += delta;
    onChunk?.(delta);
  };

  const handleLine = (line: string) => {
    if (!line.trim().startsWith("{")) return;
    let event: any;
    try {
      event = JSON.parse(line);
    } catch {
      return;
    }

    const directDelta = findString(
      event.delta,
      event.text_delta,
      event.item?.delta,
      event.item?.text_delta,
      event.item?.content_delta,
      event.message?.delta,
      event.message?.text_delta
    );
    if (directDelta) {
      emitDelta(directDelta);
      return;
    }

    if (
      event.type === "item.completed" &&
      event.item?.type === "agent_message" &&
      typeof event.item.text === "string"
    ) {
      result = event.item.text;
      emitFromFullText(result);
    }
  };

  return {
    push(chunk: string) {
      buffer += chunk;
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) handleLine(line);
    },
    finish() {
      if (buffer) {
        handleLine(buffer);
        buffer = "";
      }
      return (result || accumulated).trim();
    },
  };
}

function findString(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === "string") return value;
  }
  return undefined;
}
