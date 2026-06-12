import type { CliBackend, CliInvokeOptions } from "./types.js";
import { spawnCli } from "./spawn.js";

export class ClaudeBackend implements CliBackend {
  readonly name = "claude";

  async invoke(prompt: string, options?: CliInvokeOptions): Promise<string> {
    const args = [
      "--print",
      "--output-format",
      "text",
      "--no-session-persistence",
    ];
    if (options?.systemPrompt) {
      args.push("--system-prompt", options.systemPrompt);
    }
    const model = options?.model ?? process.env["ANTHROPIC_MODEL"];
    if (model) {
      args.push("--model", model);
    }
    args.push(prompt);

    const result = await spawnCli("claude", args, options?.timeout ?? 180_000);
    if (result.exitCode !== 0) {
      const errMsg = result.stderr || result.stdout || "unknown error";
      throw new Error(`claude failed: ${errMsg.slice(0, 500)}`);
    }
    return result.stdout.trim();
  }

  async isAvailable(): Promise<boolean> {
    try {
      const result = await spawnCli("claude", ["--version"], 5000);
      return result.exitCode === 0;
    } catch {
      return false;
    }
  }
}
