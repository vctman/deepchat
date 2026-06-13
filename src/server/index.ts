import express from "express";
import { createServer } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { BroadcastFn, WsEvent } from "./ws-events.js";
import { runFromWeb, isRunning } from "./runner.js";
import { listDiscussions, loadDiscussion } from "../store/index.js";
import type { AgentConfig } from "../core/types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

export interface ServerHandle {
  broadcast: BroadcastFn;
  close: () => void;
  port: number;
}

export function startServer(port = 3210): Promise<ServerHandle> {
  return new Promise((resolve) => {
    const app = express();

    const webDist = join(__dirname, "../../web/dist");
    app.use(express.static(webDist));
    app.use((_req, res) => {
      res.sendFile(join(webDist, "index.html"));
    });

    const server = createServer(app);
    const wss = new WebSocketServer({ server });

    const clients = new Set<WebSocket>();
    const eventLog: string[] = [];

    wss.on("connection", (ws) => {
      clients.add(ws);
      for (const data of eventLog) {
        ws.send(data);
      }

      ws.on("message", (raw) => {
        try {
          const msg = JSON.parse(raw.toString());
          handleClientMessage(msg, ws, broadcast);
        } catch (err) {
          const message = err instanceof Error ? err.message : "Invalid message";
          ws.send(JSON.stringify({ type: "error", payload: { message } }));
        }
      });

      ws.on("close", () => clients.delete(ws));
    });

    const broadcast: BroadcastFn = (event: WsEvent) => {
      const data = JSON.stringify(event);
      eventLog.push(data);
      for (const client of clients) {
        if (client.readyState === WebSocket.OPEN) {
          client.send(data);
        }
      }
    };

    server.listen(port, () => {
      resolve({
        broadcast,
        port,
        close: () => {
          wss.close();
          server.close();
        },
      });
    });

    function handleClientMessage(msg: { type: string; payload?: any }, ws: WebSocket, broadcast: BroadcastFn) {
      switch (msg.type) {
        case "topic:submit": {
          if (isRunning()) {
            ws.send(JSON.stringify({ type: "error", payload: { message: "A discussion is already running" } }));
            return;
          }
          const topic = msg.payload?.topic;
          if (!topic || typeof topic !== "string") {
            ws.send(JSON.stringify({ type: "error", payload: { message: "Topic is required" } }));
            return;
          }
          eventLog.length = 0;
          const agents = parseAgentsOverride(msg.payload?.agents);
          runFromWeb(topic, broadcast, agents).catch((err) => {
            broadcast({ type: "error", payload: { message: err.message } });
          });
          break;
        }

        case "history:list": {
          const list = listDiscussions();
          ws.send(JSON.stringify({ type: "history:list", payload: list }));
          break;
        }

        case "history:load": {
          const id = msg.payload?.id;
          if (!id) {
            ws.send(JSON.stringify({ type: "error", payload: { message: "Discussion ID required" } }));
            return;
          }
          const record = loadDiscussion(id);
          if (!record) {
            ws.send(JSON.stringify({ type: "error", payload: { message: "Discussion not found" } }));
            return;
          }
          ws.send(JSON.stringify({ type: "history:load", payload: record }));
          break;
        }
      }
    }
  });
}

function parseAgentsOverride(value: unknown): AgentConfig[] | undefined {
  if (value === undefined) return undefined;
  if (!Array.isArray(value)) {
    throw new Error("Agents must be an array");
  }

  const agents = value.map((agent, index) => {
    if (
      !agent ||
      typeof agent !== "object" ||
      typeof (agent as AgentConfig).id !== "string" ||
      typeof (agent as AgentConfig).name !== "string" ||
      typeof (agent as AgentConfig).backend !== "string"
    ) {
      throw new Error(`Invalid agent config at index ${index}`);
    }
    return agent as AgentConfig;
  });

  if (agents.length === 0) {
    throw new Error("At least one agent is required");
  }

  return agents;
}
