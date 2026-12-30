// Load private settings if present, then launch the Node server with its CLI.
const fs = require("node:fs");
const { spawn } = require("node:child_process");
if (fs.existsSync(".env")) process.loadEnvFile(".env");
const p = spawn(process.execPath, ["server.cjs"], { stdio: "inherit" });
p.on("exit", (code) => (process.exitCode = code ?? 0));
process.on("exit", () => p.kill());
