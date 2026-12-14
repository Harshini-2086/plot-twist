import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const frontendDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backendDir = resolve(frontendDir, "..", "backend");
const backendPython = join(backendDir, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
const nextBin = join(frontendDir, "node_modules", "next", "dist", "bin", "next");
const envFile = join(frontendDir, ".env.local");

function configuredApiUrl() {
  if (!existsSync(envFile)) return "http://localhost:8000";
  const match = readFileSync(envFile, "utf8").match(/^NEXT_PUBLIC_API_URL=(.+)$/m);
  return match?.[1]?.trim() || "http://localhost:8000";
}

async function healthy(url) {
  try {
    const response = await fetch(`${url}/health`, { signal: AbortSignal.timeout(1000) });
    return response.ok && (await response.json()).ok === true;
  } catch {
    return false;
  }
}

async function pageReady() {
  try {
    const response = await fetch("http://127.0.0.1:3000", { signal: AbortSignal.timeout(1000) });
    return response.ok;
  } catch {
    return false;
  }
}

const apiUrl = configuredApiUrl();
const localApi = /^https?:\/\/(localhost|127\.0\.0\.1):8000\/?$/.test(apiUrl);
const healthUrl = localApi ? "http://127.0.0.1:8000" : apiUrl;
let backend;
let next;
let stopping = false;

function stop() {
  if (stopping) return;
  stopping = true;
  next?.kill();
  backend?.kill();
}

process.on("SIGINT", stop);
process.on("SIGTERM", stop);

try {
  if (localApi && !(await healthy(healthUrl))) {
    if (!existsSync(backendPython)) {
      throw new Error(`Backend environment is missing. From ${backendDir}, run:\n  python -m venv .venv\n  .venv\\Scripts\\pip install -r requirements.txt`);
    }
    console.log("Starting Plot Twist API on http://127.0.0.1:8000 …");
    const args = ["-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"];
    if (existsSync(join(backendDir, ".env"))) args.push("--env-file", ".env");
    backend = spawn(backendPython, args, { cwd: backendDir, stdio: "inherit" });
    for (let attempt = 0; attempt < 50 && !(await healthy(healthUrl)); attempt++) {
      if (backend.exitCode !== null) break;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    if (!(await healthy(healthUrl))) throw new Error("Plot Twist API did not start. Check the backend error above.");
  }

  console.log(`Plot Twist API ready at ${apiUrl}`);
  if (!existsSync(nextBin)) throw new Error("Frontend packages are missing. Run npm install in frontend.");
  backend?.on("exit", (code) => {
    if (!stopping) {
      console.error(`Plot Twist API stopped unexpectedly (${code ?? "unknown"}).`);
      stop();
      process.exitCode = 1;
    }
  });
  if (process.argv.length === 2 && (await pageReady())) {
    console.log("Using the existing Next.js server at http://localhost:3000");
  } else {
    next = spawn(process.execPath, [nextBin, "dev", ...process.argv.slice(2)], { cwd: frontendDir, stdio: "inherit" });
    next.on("exit", (code) => {
      stop();
      process.exitCode = code ?? 0;
    });
  }
} catch (error) {
  console.error(error.message);
  stop();
  process.exitCode = 1;
}
