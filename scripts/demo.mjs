// Starts the dev server on the demo library (./demo-data) instead of the real one.
import { spawn } from "node:child_process";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const next = path.join(root, "node_modules", "next", "dist", "bin", "next");
const port = process.env.PORT || "3002";

spawn(process.execPath, [next, "dev", "--port", port], {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, DATA_DIR: path.join(root, "demo-data") },
}).on("exit", (code) => process.exit(code ?? 0));
