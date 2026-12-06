import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";

function prefixStream(stream, label, colorCode, target) {
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      target.write(`\x1b[${colorCode}m[${label}]\x1b[0m ${line}\n`);
    }
  });
  stream.on("end", () => {
    if (buffer) {
      target.write(`\x1b[${colorCode}m[${label}]\x1b[0m ${buffer}\n`);
    }
  });
}

function launch(label, colorCode, workspace) {
  const child = spawn(`${npmCmd} --workspace=${workspace} run dev`, {
    cwd: rootDir,
    env: process.env,
    shell: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  prefixStream(child.stdout, label, colorCode, process.stdout);
  prefixStream(child.stderr, label, colorCode, process.stderr);
  return child;
}

console.log("Starting Smart Expense Tracker (API + Web)...");
console.log("  Web UI: http://localhost:5173");
console.log("  API:    http://localhost:3001");
console.log("  Press Ctrl+C to stop both services.\n");

const apiProc = launch("api", "36", "apps/api");
const webProc = launch("web", "35", "apps/web");

let shuttingDown = false;
function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const proc of [apiProc, webProc]) {
    if (proc && !proc.killed) {
      if (process.platform === "win32" && proc.pid) {
        spawn("taskkill", ["/pid", String(proc.pid), "/t", "/f"], { stdio: "ignore" });
      } else {
        proc.kill("SIGTERM");
      }
    }
  }
  setTimeout(() => process.exit(exitCode), 250);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

apiProc.on("exit", (code) => {
  if (!shuttingDown) {
    console.error(`[api] exited with code ${code ?? 0}`);
    shutdown(code ?? 1);
  }
});

webProc.on("exit", (code) => {
  if (!shuttingDown) {
    console.error(`[web] exited with code ${code ?? 0}`);
    shutdown(code ?? 1);
  }
});
