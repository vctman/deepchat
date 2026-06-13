import { spawn, execSync } from "node:child_process";
import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  createWriteStream,
} from "node:fs";
import { join } from "node:path";

export interface SpawnResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface SpawnOptions {
  timeout?: number;
  /** Short label (usually the agent/backend name) used in log file + lines. */
  label?: string;
  onStdout?: (chunk: string) => void;
}

/** Default per-agent timeout. Override via DEEPCHAT_AGENT_TIMEOUT_MS. */
export const DEFAULT_TIMEOUT = Number(
  process.env["DEEPCHAT_AGENT_TIMEOUT_MS"] ?? 300_000
);
/** Grace period after SIGTERM before SIGKILL. */
const KILL_GRACE_MS = 5_000;
/** Heartbeat cadence so a slow agent is visible in the log. */
const HEARTBEAT_MS = 15_000;

export function spawnCli(
  command: string,
  args: string[],
  timeoutOrOpts: number | SpawnOptions = DEFAULT_TIMEOUT
): Promise<SpawnResult> {
  const opts: SpawnOptions =
    typeof timeoutOrOpts === "number"
      ? { timeout: timeoutOrOpts }
      : timeoutOrOpts;
  const timeout = opts.timeout ?? DEFAULT_TIMEOUT;
  const label = opts.label ?? command;
  const log = openLog(label);

  return new Promise((resolve, reject) => {
    const env = buildEnv();
    const startedAt = Date.now();
    log.line(`spawn ${command} ${args.length} args (timeout ${timeout}ms)`);

    const child = spawn(command, args, {
      stdio: ["ignore", "pipe", "pipe"],
      env,
    });

    let stdout = "";
    let stderr = "";
    let killed = false;

    child.stdout.on("data", (chunk: Buffer) => {
      const s = chunk.toString();
      stdout += s;
      log.write("out", s);
      opts.onStdout?.(s);
    });
    child.stderr.on("data", (chunk: Buffer) => {
      const s = chunk.toString();
      stderr += s;
      log.write("err", s);
    });

    const heartbeat = setInterval(() => {
      const secs = Math.round((Date.now() - startedAt) / 1000);
      log.line(`...alive ${secs}s, ${stdout.length}B out / ${stderr.length}B err`);
    }, HEARTBEAT_MS);

    let sigkill: NodeJS.Timeout | undefined;
    const timer = setTimeout(() => {
      killed = true;
      log.line(`timeout after ${timeout}ms, sending SIGTERM`);
      child.kill("SIGTERM");
      sigkill = setTimeout(() => {
        log.line("still alive, sending SIGKILL");
        child.kill("SIGKILL");
      }, KILL_GRACE_MS);
    }, timeout);

    const cleanup = () => {
      clearTimeout(timer);
      clearInterval(heartbeat);
      if (sigkill) clearTimeout(sigkill);
    };

    child.on("close", (code) => {
      cleanup();
      const secs = ((Date.now() - startedAt) / 1000).toFixed(1);
      if (killed) {
        log.line(`killed after ${secs}s (timeout)`);
        log.close();
        reject(new Error(`${command} timed out after ${timeout}ms`));
      } else {
        log.line(`exit ${code} in ${secs}s`);
        log.close();
        resolve({ stdout, stderr, exitCode: code ?? 1 });
      }
    });

    child.on("error", (err) => {
      cleanup();
      log.line(`error: ${err.message}`);
      log.close();
      reject(new Error(`Failed to spawn ${command}: ${err.message}`));
    });
  });
}

interface AgentLog {
  line(msg: string): void;
  write(stream: "out" | "err", chunk: string): void;
  close(): void;
}

function openLog(label: string): AgentLog {
  try {
    const dir = join(process.cwd(), "data", "logs");
    mkdirSync(dir, { recursive: true });
    const ts = new Date().toISOString().replace(/[:.]/g, "-");
    const file = join(dir, `${label}-${ts}.log`);
    const ws = createWriteStream(file, { flags: "a" });
    return {
      line: (msg) => ws.write(`[${new Date().toISOString()}] ${msg}\n`),
      write: (s, chunk) => ws.write(chunk.replace(/^/gm, `${s}| `)),
      close: () => ws.end(),
    };
  } catch {
    const noop: AgentLog = { line() {}, write() {}, close() {} };
    return noop;
  }
}

function buildEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [key, val] of Object.entries(process.env)) {
    if (val !== undefined) {
      env[key] = val;
    }
  }
  env["NO_COLOR"] = "1";

  if (!env["SSL_CERT_FILE"]) {
    const caBundle = ensureCaBundle();
    if (caBundle) {
      env["SSL_CERT_FILE"] = caBundle;
      env["REQUESTS_CA_BUNDLE"] = caBundle;
    }
  }

  return env;
}

let _cachedCaBundle: string | null | undefined;

function ensureCaBundle(): string | null {
  if (_cachedCaBundle !== undefined) return _cachedCaBundle;

  const enterpriseCert =
    "/Library/Application Support/starpoint/CertManager/certificate.crt";
  if (!existsSync(enterpriseCert)) {
    _cachedCaBundle = null;
    return null;
  }

  const bundlePath = "/tmp/deepchat-ca-bundle.pem";
  if (existsSync(bundlePath)) {
    _cachedCaBundle = bundlePath;
    return bundlePath;
  }

  try {
    const systemCerts = execSync(
      "security find-certificate -a -p /Library/Keychains/System.keychain /System/Library/Keychains/SystemRootCertificates.keychain",
      { encoding: "utf-8", timeout: 5000 }
    );
    const entCert = readFileSync(enterpriseCert, "utf-8");
    writeFileSync(bundlePath, systemCerts + "\n" + entCert);
    _cachedCaBundle = bundlePath;
    return bundlePath;
  } catch {
    _cachedCaBundle = null;
    return null;
  }
}
