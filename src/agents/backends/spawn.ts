import { spawn, execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

export interface SpawnResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export function spawnCli(
  command: string,
  args: string[],
  timeout = 120_000
): Promise<SpawnResult> {
  return new Promise((resolve, reject) => {
    const env = buildEnv();
    const child = spawn(command, args, {
      stdio: ["ignore", "pipe", "pipe"],
      env,
    });

    let stdout = "";
    let stderr = "";
    let killed = false;

    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    const timer = setTimeout(() => {
      killed = true;
      child.kill("SIGTERM");
    }, timeout);

    child.on("close", (code) => {
      clearTimeout(timer);
      if (killed) {
        reject(new Error(`${command} timed out after ${timeout}ms`));
      } else {
        resolve({ stdout, stderr, exitCode: code ?? 1 });
      }
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      reject(new Error(`Failed to spawn ${command}: ${err.message}`));
    });
  });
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
