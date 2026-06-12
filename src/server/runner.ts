import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { AgentConfig, DiscussionState } from "../core/types.js";
import { runDiscussion } from "../core/discussion.js";
import { createWsEvents, broadcastDiscussionStart, broadcastDiscussionComplete } from "./ws-events.js";
import { saveDiscussion } from "../store/index.js";
import type { BroadcastFn } from "./ws-events.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEFAULT_AGENTS_PATH = join(__dirname, "../../configs/default-agents.json");

let running = false;

export function isRunning(): boolean {
  return running;
}

export async function runFromWeb(
  topic: string,
  broadcast: BroadcastFn,
  agentsOverride?: AgentConfig[]
): Promise<DiscussionState> {
  if (running) {
    throw new Error("A discussion is already in progress");
  }

  running = true;
  try {
    const agents = agentsOverride ?? loadDefaultAgents();
    broadcastDiscussionStart(broadcast, topic, agents);

    const events = createWsEvents(broadcast);
    const state = await runDiscussion(
      { topic, agents, convergeRounds: 2 },
      events
    );

    saveDiscussion(state);
    broadcastDiscussionComplete(broadcast, state);
    return state;
  } finally {
    running = false;
  }
}

function loadDefaultAgents(): AgentConfig[] {
  const raw = readFileSync(DEFAULT_AGENTS_PATH, "utf-8");
  return JSON.parse(raw);
}
