import type { CliBackend, CliInvokeOptions } from "./types.js";
import { spawnCli } from "./spawn.js";

export class CodexBackend implements CliBackend {
  readonly name = "codex";

  async invoke(prompt: string, options?: CliInvokeOptions): Promise<string> {
    const tmpFile = `/tmp/deepchat-codex-${Date.now()}.txt`;
    const args = [
      "exec",
      "--output-last-message",
      tmpFile,
      "--skip-git-repo-check",
    ];
    if (options?.model) {
      args.push("--model", options.model);
    }
    const fullPrompt = options?.systemPrompt
      ? `[System context: ${options.systemPrompt}]\n\n${prompt}`
      : prompt;
    args.push(fullPrompt);

    const result = await spawnCli("codex", args, options?.timeout ?? 180_000);
    if (result.exitCode !== 0) {
      const errMsg = result.stderr || result.stdout || "unknown error";
      throw new Error(`codex failed: ${errMsg.slice(0, 500)}`);
    }

    try {
      const { readFile, unlink } = await import("node:fs/promises");
      const content = await readFile(tmpFile, "utf-8");
      await unlink(tmpFile).catch(() => {});
      return content.trim();
    } catch {
      return result.stdout.trim();
    }
  }

  async isAvailable(): Promise<boolean> {
    try {
      const result = await spawnCli("codex", ["--version"], 5000);
      return result.exitCode === 0;
    } catch {
      return false;
    }
  }
}
