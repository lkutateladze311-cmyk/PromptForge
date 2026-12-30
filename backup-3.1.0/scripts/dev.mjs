import { existsSync } from "node:fs";
import { spawn } from "node:child_process";
if (existsSync(".env")) process.loadEnvFile(".env");
if (process.env.PUBLIC_ORIGIN || process.env.NODE_ENV === "production")
  throw Error("Run npm start for configured hosting.");

// Vite sets NODE_ENV when building. Keep the local server's original environment.
const localEnv = { ...process.env };
const tools = ["vite", "@vitejs/plugin-react", "react-dom", "react"];
const canWatch = tools.every((name) =>
  existsSync("node_modules/" + name + "/package.json"),
);
function startServer(watch) {
  const child = spawn(process.execPath, ["server.cjs"], {
    stdio: "inherit",
    env: { ...localEnv, PF_WATCH: watch ? "1" : "0" },
  });
  process.on("exit", () => child.kill());
  child.on("exit", (code) => process.exit(code ?? 0));
}
if (!canWatch) {
  console.log(
    "Using the included build. For live editing, stop with Ctrl+C, run npm install, then npm run dev.",
  );
  startServer(false);
} else {
  const { build } = await import("vite");
  const watcher = await build({ build: { watch: {}, minify: false } });
  let started = false;
  watcher.on("event", (e) => {
    if (e.code === "ERROR") console.error(e.error);
    if (e.code === "END" && !started) {
      started = true;
      startServer(true);
    }
  });
}
