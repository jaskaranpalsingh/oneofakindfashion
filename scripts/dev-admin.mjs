import { spawn, exec } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PORT = 3002;
const ADMIN_URL = `http://localhost:${PORT}/admin`;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host: "127.0.0.1" }, () => {
      socket.end();
      resolve(true);
    });
    socket.on("error", () => resolve(false));
  });
}

function openAdmin() {
  const command =
    process.platform === "win32"
      ? `start "" "${ADMIN_URL}"`
      : process.platform === "darwin"
        ? `open "${ADMIN_URL}"`
        : `xdg-open "${ADMIN_URL}"`;
  exec(command);
}

async function waitForPort(port, timeoutMs = 90_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isPortOpen(port)) return true;
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  return false;
}

if (await isPortOpen(PORT)) {
  console.log(`Admin already running on :${PORT}`);
  console.log(`Opening admin → ${ADMIN_URL}`);
  openAdmin();
  process.exit(0);
}

console.log(`Starting admin on http://localhost:${PORT}/admin`);
const child = spawn(
  "npm",
  ["run", "dev:admin", "--prefix", "apps/web"],
  {
    cwd: root,
    stdio: "inherit",
    shell: true,
    env: {
      ...process.env,
      // Keep a separate Next cache so :3000 frontend and :3002 admin can run together
      NEXT_DIST_DIR: ".next-admin",
    },
  }
);

child.on("exit", (code) => process.exit(code ?? 0));

if (await waitForPort(PORT)) {
  console.log(`Opening admin → ${ADMIN_URL}`);
  openAdmin();
} else {
  console.error(`Timed out waiting for http://localhost:${PORT}`);
}
