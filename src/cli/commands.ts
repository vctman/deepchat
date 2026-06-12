import { Command } from "commander";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import chalk from "chalk";
import type { AgentConfig, DiscussionEvents } from "../core/types.js";
import { runDiscussion } from "../core/discussion.js";
import { generateReport } from "../report/markdown.js";
import { createTerminalUI } from "../ui/terminal.js";
import { writeFile, mkdir } from "node:fs/promises";

const DEFAULT_AGENTS_PATH = new URL(
  "../../configs/default-agents.json",
  import.meta.url
).pathname;

export function createCli(): Command {
  const program = new Command();

  program
    .name("deepchat")
    .description("Multi-agent discussion CLI — diverge, converge, synthesize")
    .version("0.1.0");

  program
    .command("discuss")
    .description("Start a multi-agent discussion on a topic")
    .argument("<topic>", "The topic to discuss")
    .option("-a, --agents <file>", "Path to agents config JSON")
    .option("-d, --diverge-rounds <n>", "Number of diverge rounds", "1")
    .option("-c, --converge-rounds <n>", "Number of converge rounds", "2")
    .option("-o, --output <dir>", "Output directory for report", "./output")
    .option("--verbose", "Show full agent responses in terminal")
    .option("--no-report", "Skip report generation")
    .option("--web", "Open Web UI in browser for real-time viewing")
    .option("--port <n>", "Web UI server port", "3210")
    .action(async (topic, opts) => {
      const agents = await loadAgents(opts.agents);
      const verbose = opts.verbose ?? false;
      const useWeb = opts.web ?? false;

      console.log("");
      console.log(chalk.bold("deepchat"));
      console.log(chalk.dim(`Topic: ${topic}`));
      console.log(
        chalk.dim(
          `Agents: ${agents.map((a) => a.name).join(", ")}`
        )
      );
      console.log(
        chalk.dim(
          `Phases: diverge(${opts.divergeRounds}) → converge(${opts.convergeRounds}) → synthesize`
        )
      );

      const terminalEvents = createTerminalUI(agents, verbose);
      let events: DiscussionEvents = terminalEvents;
      let serverHandle: { close: () => void } | undefined;

      if (useWeb) {
        const { startServer } = await import("../server/index.js");
        const {
          createWsEvents,
          mergeEvents,
          broadcastDiscussionStart,
          broadcastDiscussionComplete,
        } = await import("../server/ws-events.js");

        const port = parseInt(opts.port);
        const handle = await startServer(port);
        serverHandle = handle;

        const wsEvents = createWsEvents(handle.broadcast);
        events = mergeEvents(terminalEvents, wsEvents);

        const url = `http://localhost:${handle.port}`;
        console.log(chalk.cyan(`  Web UI: ${url}`));

        const open = (await import("open")).default;
        await open(url);

        // Give the browser a moment to connect
        await new Promise((r) => setTimeout(r, 1500));
        broadcastDiscussionStart(handle.broadcast, topic, agents);

        // Store handle for cleanup
        (events as { _serverHandle?: typeof handle })._serverHandle = handle;
        (events as { _broadcast?: typeof handle.broadcast })._broadcast =
          handle.broadcast;
      }

      try {
        const state = await runDiscussion(
          {
            topic,
            agents,
            divergeRounds: parseInt(opts.divergeRounds),
            convergeRounds: parseInt(opts.convergeRounds),
            verbose,
          },
          events
        );

        if (useWeb && (events as { _broadcast?: Function })._broadcast) {
          const { broadcastDiscussionComplete } = await import(
            "../server/ws-events.js"
          );
          broadcastDiscussionComplete(
            (events as { _broadcast: Function })._broadcast as any,
            state
          );
        }

        if (opts.report !== false) {
          const report = generateReport(state);
          const outputDir = resolve(opts.output);
          await mkdir(outputDir, { recursive: true });

          const filename = `${state.id}-${slugify(topic)}.md`;
          const filepath = resolve(outputDir, filename);
          await writeFile(filepath, report, "utf-8");

          console.log("");
          console.log(chalk.bold.green("✓ Discussion complete"));
          console.log(chalk.dim(`  Report: ${filepath}`));
        } else {
          console.log("");
          console.log(chalk.bold.green("✓ Discussion complete"));
        }

        const duration = state.completedAt
          ? Math.round((state.completedAt - state.startedAt) / 1000)
          : 0;
        console.log(chalk.dim(`  Duration: ${duration}s`));

        if (useWeb) {
          console.log(
            chalk.dim("  Web UI still running. Press Ctrl+C to exit.")
          );
          // Keep process alive for web viewing
          await new Promise(() => {});
        }

        console.log("");
      } catch (err) {
        serverHandle?.close();
        console.error("");
        console.error(
          chalk.red("✗ Discussion failed:"),
          err instanceof Error ? err.message : err
        );
        process.exit(1);
      }
    });

  program
    .command("serve")
    .description("Start Web UI server — discuss topics from the browser")
    .option("--port <n>", "Server port", "3210")
    .action(async (opts) => {
      const { startServer } = await import("../server/index.js");
      const port = parseInt(opts.port);
      const handle = await startServer(port);
      const url = `http://localhost:${handle.port}`;

      console.log("");
      console.log(chalk.bold("deepchat serve"));
      console.log(chalk.cyan(`  → ${url}`));
      console.log(chalk.dim("  Open in browser to start discussions."));
      console.log(chalk.dim("  Press Ctrl+C to stop."));
      console.log("");

      const open = (await import("open")).default;
      await open(url);

      await new Promise(() => {});
    });

  program
    .command("init")
    .description("Create a default agents config file in current directory")
    .action(async () => {
      const content = await readFile(DEFAULT_AGENTS_PATH, "utf-8");
      const dest = resolve("deepchat-agents.json");
      await writeFile(dest, content, "utf-8");
      console.log(chalk.green(`✓ Created ${dest}`));
      console.log(chalk.dim("  Edit this file to customize your agents."));
    });

  return program;
}

async function loadAgents(agentsPath?: string): Promise<AgentConfig[]> {
  const path = agentsPath ? resolve(agentsPath) : DEFAULT_AGENTS_PATH;
  const raw = await readFile(path, "utf-8");
  const agents: AgentConfig[] = JSON.parse(raw);
  if (!Array.isArray(agents) || agents.length === 0) {
    throw new Error("Agents config must be a non-empty array");
  }
  return agents;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}
