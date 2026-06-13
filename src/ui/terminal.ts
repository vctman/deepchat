import chalk from "chalk";
import ora, { type Ora } from "ora";
import type { AgentConfig, DiscussionEvents, Phase } from "../core/types.js";

export function createTerminalUI(
  agents: AgentConfig[],
  verbose: boolean
): DiscussionEvents {
  const agentNames = new Map(agents.map((a) => [a.id, a.name]));
  let spinner: Ora | null = null;

  return {
    onPreflight(backend: string, ok: boolean) {
      spinner?.stop();
      if (ok) {
        console.log(chalk.green(`  ✓ ${backend} connected`));
      } else {
        console.log(chalk.red(`  ✗ ${backend} unavailable`));
      }
    },

    onPhaseStart(phase: Phase) {
      spinner?.stop();
      const label = phaseLabel(phase);
      console.log("");
      console.log(chalk.bold.blue(`━━━ ${label} ━━━`));
      console.log("");
    },

    onAgentStart(agentId: string, phase: Phase, round: number) {
      spinner?.stop();
      const name = agentNames.get(agentId) ?? agentId;
      const roundInfo = phase === "converge" ? ` (round ${round})` : "";
      spinner = ora({
        text: chalk.dim(`${name} is thinking${roundInfo}...`),
        color: "cyan",
      }).start();
    },

    onAgentDone(agentId: string, _phase: Phase, _round: number) {
      const name = agentNames.get(agentId) ?? agentId;
      spinner?.succeed(chalk.green(`${name} responded`));
      spinner = null;
    },

    onMessage(message) {
      if (verbose) {
        const name = agentNames.get(message.agentId) ?? message.agentId;
        console.log("");
        console.log(chalk.yellow(`┌─ ${name}`));
        console.log(chalk.dim("│"));
        const indented = message.content
          .split("\n")
          .map((line) => chalk.dim("│ ") + line)
          .join("\n");
        console.log(indented);
        console.log(chalk.dim("└─"));
      }
    },
  };
}

function phaseLabel(phase: Phase): string {
  switch (phase) {
    case "diverge":
      return "Phase 1: Diverge — Independent Exploration";
    case "converge":
      return "Phase 2: Converge — Critique & Refinement";
    case "synthesize":
      return "Phase 3: Synthesize — Final Integration";
    default:
      return phase;
  }
}
