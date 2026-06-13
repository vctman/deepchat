import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import type { DiscussionState, AgentConfig } from "../core/types.js";
import { generateReport } from "../report/markdown.js";

export interface DiscussionSummary {
  id: string;
  topic: string;
  agents: AgentConfig[];
  startedAt: number;
  completedAt?: number;
}

const DATA_DIR = join(process.cwd(), "data", "discussions");

function ensureDir() {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function saveDiscussion(state: DiscussionState): void {
  ensureDir();
  writeFileSync(
    join(DATA_DIR, `${state.id}.json`),
    JSON.stringify(state, null, 2),
    "utf-8"
  );
  const report = generateReport(state);
  writeFileSync(join(DATA_DIR, `${state.id}.md`), report, "utf-8");
}

export function loadDiscussion(id: string): DiscussionState | null {
  const path = join(DATA_DIR, `${id}.json`);
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, "utf-8"));
}

export function listDiscussions(): DiscussionSummary[] {
  ensureDir();
  const files = readdirSync(DATA_DIR).filter((f) => f.endsWith(".json"));
  const summaries: DiscussionSummary[] = [];

  for (const file of files) {
    try {
      const raw = readFileSync(join(DATA_DIR, file), "utf-8");
      const state: DiscussionState = JSON.parse(raw);
      summaries.push({
        id: state.id,
        topic: state.topic,
        agents: state.agents.map((a) => ({
          id: a.id,
          name: a.name,
          backend: a.backend,
          provider: a.provider,
          model: a.model,
          role: a.role,
        })),
        startedAt: state.startedAt,
        completedAt: state.completedAt,
      });
    } catch {
      // skip malformed files
    }
  }

  return summaries.sort((a, b) => b.startedAt - a.startedAt);
}
