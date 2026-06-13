import type { CliBackend, CliInvokeOptions } from "./types.js";
import { spawnCli } from "./spawn.js";
import { withRetry } from "./retry.js";
import { createClaudeStreamParser } from "./stream-json.js";

export class ClaudeBackend implements CliBackend {
  readonly name = "claude";

  invoke(prompt: string, options?: CliInvokeOptions): Promise<string> {
    return withRetry("claude", () => {
      options?.onStreamReset?.();
      return this.attempt(prompt, options);
    });
  }

  private async attempt(prompt: string, options?: CliInvokeOptions): Promise<string> {
    const parser = createClaudeStreamParser(options?.onChunk);
    const args = [
      "--print",
      "--verbose",
      "--output-format",
      "stream-json",
      "--include-partial-messages",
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

    const result = await spawnCli("claude", args, {
      timeout: options?.timeout,
      label: "claude",
      onStdout: (chunk) => parser.push(chunk),
    });
    if (result.exitCode !== 0) {
      const errMsg = result.stderr || result.stdout || "unknown error";
      throw new Error(`claude failed: ${errMsg.slice(0, 500)}`);
    }
    const out = parser.finish();
    // Empty / meta acknowledgements ("no content", "holding for next phase")
    // are treated as failures so withRetry gets another attempt.
    if (!out || /^\(?no content\)?$|^acknowledged\b|holding for/i.test(out)) {
      throw new Error(`claude returned empty/meta output: ${out.slice(0, 80)}`);
    }
    return out;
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
