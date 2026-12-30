"use strict";
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const crypto = require("node:crypto");
const readline = require("node:readline/promises");
const { spawnSync } = require("node:child_process");
const { join, resolve, dirname, relative, isAbsolute } = path;
const readJson = (p) =>
  JSON.parse(fs.readFileSync(p, "utf8").replace(/^\uFEFF/, ""));
const hash = (b) => crypto.createHash("sha256").update(b).digest("hex");
const exists = (p) => fs.existsSync(p);
const pack = resolve(__dirname, "..");
const isInside = (dir, p) => {
  const x = relative(dir, p);
  return (
    x === "" || (!isAbsolute(x) && x !== ".." && !x.startsWith(".." + path.sep))
  );
};
function safe(dir, file) {
  if (
    !file ||
    file.includes("\\") ||
    file.includes(":") ||
    file.split("/").some((x) => !x || x === "." || x === "..")
  )
    throw Error("Unexpected project path.");
  const out = resolve(dir, file);
  if (!isInside(dir, out)) throw Error("File is outside the Week 14 folder.");
  for (let cur = out; cur !== dir; cur = dirname(cur)) {
    if (fs.lstatSync(cur, { throwIfNoEntry: false })?.isSymbolicLink())
      throw Error("Please use a regular folder instead of a link: " + cur);
  }
  return out;
}
function looksLikeWeek(dir) {
  try {
    return (
      readJson(join(dir, "package.json")).name === "week-14" &&
      ["index.html", "vite.config.js", "src/main.jsx"].every((f) =>
        fs.statSync(join(dir, f)).isFile(),
      )
    );
  } catch {
    return false;
  }
}
function detect() {
  const home = process.env.USERPROFILE || os.homedir();
  const roots = [
    process.env.OneDrive,
    process.env.OneDriveConsumer,
    join(home, "OneDrive"),
    home,
  ].filter(Boolean);
  const choices = [process.cwd(), dirname(pack)];
  for (const base of roots)
    for (const name of ["week 14", "week-14"])
      choices.push(join(base, "Desktop", name));
  const paths = choices
    .filter(looksLikeWeek)
    .map((p) => fs.realpathSync(p))
    .filter((p) => p !== pack);
  const unique = [...new Set(paths)];
  return unique.length === 1 ? unique[0] : "";
}
function write(p, b) {
  fs.mkdirSync(dirname(p), { recursive: true });
  const tmp = p + ".pf-" + crypto.randomUUID() + ".tmp";
  try {
    fs.writeFileSync(tmp, b, { flag: "wx" });
    fs.renameSync(tmp, p);
  } finally {
    if (exists(tmp)) fs.unlinkSync(tmp);
  }
}
function original(p) {
  const info = fs.lstatSync(p, { throwIfNoEntry: false });
  if (!info) return null;
  if (!info.isFile()) throw Error("Expected a regular file at " + p);
  return fs.readFileSync(p);
}
function combine(name, now, next) {
  if (!now) return next;
  if (name === "package.json") {
    const local = JSON.parse(now.toString().replace(/^\uFEFF/, "")),
      app = JSON.parse(next);
    if (
      local.name !== "week-14" ||
      local.type !== "module" ||
      !local.dependencies?.react ||
      !local.dependencies?.["react-dom"]
    )
      throw Error("Select the React week-14 starter folder.");
    if (
      [
        "2.5.0",
        "3.0.0",
        "3.1.0",
        "3.2.0",
        "3.3.0",
        "3.4.0",
        "3.5.0",
        "3.6.0",
        "3.6.1",
      ].includes(local.version)
    )
      local.version = app.version;
    local.scripts = { ...local.scripts, ...app.scripts };
    return Buffer.from(JSON.stringify(local, null, 2) + "\n");
  }
  if (name === ".gitignore") {
    const lines = now.toString().split(/\r?\n/);
    const more = [
      ".env",
      "gemini.env",
      ".env.*",
      "!.env.example",
      "*.sqlite*",
      "google-client.json",
      "sign-in.json",
      "client_secret*.json",
    ].filter((t) => !lines.includes(t));
    return more.length
      ? Buffer.from(
          now.toString() +
            "\n# PromptForge private files\n" +
            more.join("\n") +
            "\n",
        )
      : now;
  }
  return next;
}
function makePlan(target) {
  if (!looksLikeWeek(target))
    throw Error(
      "Choose the week 14 folder containing package.json, vite.config.js and src/main.jsx.",
    );
  if (isInside(pack, target) || isInside(target, pack))
    throw Error(
      "Extract this update outside your week 14 folder first, for example in Downloads.",
    );
  const previous = readJson(join(__dirname, "week14-v2.json"));
  const recent = readJson(join(__dirname, "week14-v21.json"));
  const v22 = readJson(join(__dirname, "week14-v22.json"));
  const v23 = readJson(join(__dirname, "week14-v23.json"));
  const v361 = readJson(join(__dirname, "week14-v361.json"));
  const v36 = readJson(join(__dirname, "week14-v36.json"));
  const v35 = readJson(join(__dirname, "week14-v35.json"));
  const v34 = readJson(join(__dirname, "week14-v34.json"));
  const v33 = readJson(join(__dirname, "week14-v33.json"));
  const v32 = readJson(join(__dirname, "week14-v32.json"));
  const v31 = readJson(join(__dirname, "week14-v31.json"));
  const v30 = readJson(join(__dirname, "week14-v30.json"));
  const v25 = readJson(join(__dirname, "week14-v25.json"));
  const v24 = readJson(join(__dirname, "week14-v24.json"));
  const existing = exists(join(target, "server.cjs"));
  if (existing && !exists(join(target, "PROMPTFORGE.md")))
    throw Error(
      "The selected folder has a different server. Run the new standalone copy instead.",
    );
  const plan = [];
  for (const [file, expected] of Object.entries(
    readJson(join(__dirname, "files.json")),
  )) {
    if (
      [
        "public/favicon.svg",
        "public/icons.svg",
        ".vscode/launch.json",
      ].includes(file) &&
      exists(join(target, file))
    )
      continue;
    const source = fs.readFileSync(safe(pack, file));
    if (hash(source) !== expected)
      throw Error(
        "Incomplete update file: " + file + ". Extract the ZIP again.",
      );
    const dest = safe(target, file);
    const before = original(dest);
    if (before && (file === "README.md" || file === "package-lock.json")) {
      // Preserve local documentation and device-specific lockfiles unless untouched.
      if (
        !existing ||
        ![
          v361,
          v36,
          v35,
          v34,
          v33,
          v32,
          v31,
          v30,
          v25,
          v24,
          v23,
          v22,
          recent,
          previous,
        ].some((m) => m[file] === hash(before))
      )
        continue;
    }
    const after = combine(file, before, source);
    if (before?.equals(after)) continue;
    if (
      existing &&
      before &&
      !file.startsWith("dist/promptforge/") &&
      !["package.json", ".gitignore"].includes(file) &&
      ![
        hash(before),
        hash(Buffer.from(before.toString().replace(/\r\n/g, "\n"))),
      ].some(
        (digest) =>
          digest === previous[file] ||
          digest === recent[file] ||
          digest === v22[file] ||
          digest === v23[file] ||
          digest === v361[file] ||
          digest === v36[file] ||
          digest === v35[file] ||
          digest === v34[file] ||
          digest === v33[file] ||
          digest === v32[file] ||
          digest === v31[file] ||
          digest === v30[file] ||
          digest === v25[file] ||
          digest === v24[file],
      )
    )
      throw Error(
        "Existing changes found in " +
          file +
          ". Nothing was written. Use the standalone copy and merge your custom edits manually.",
      );
    plan.push({ file, dest, before, after });
  }
  return plan;
}
function apply(target, plan) {
  const base = join(
    process.env.LOCALAPPDATA || join(os.homedir(), ".local", "share"),
    "PromptForge",
    "Week14-backups",
  );
  if (isInside(target, base) || isInside(base, target))
    throw Error("Choose a project outside the backup folder.");
  fs.mkdirSync(base, { recursive: true });
  const backup = fs.mkdtempSync(
    join(base, new Date().toISOString().replace(/[:.]/g, "-") + "-"),
  );
  for (const { file, before } of plan)
    if (before) write(safe(join(backup, "before"), file), before);
  const records = plan.map(({ file, before, after }) => ({
    file,
    existed: before !== null,
    after: hash(after),
  }));
  write(
    join(backup, "changes.json"),
    JSON.stringify({ target, records }, null, 2),
  );
  fs.copyFileSync(__filename, join(backup, "restore.cjs"));
  write(
    join(backup, "Restore Week 14.cmd"),
    '@echo off\r\nnode "%~dp0restore.cjs" --restore\r\npause\r\n',
  );
  console.log("Backup and restore tool:\n" + backup);
  const changed = [];
  try {
    for (const item of plan) {
      const current = original(item.dest);
      if (
        current === null
          ? item.before !== null
          : !item.before || !current.equals(item.before)
      )
        throw Error("A file changed during setup: " + item.file);
      write(item.dest, item.after);
      changed.push(item);
    }
  } catch (error) {
    let failed = false;
    for (const { dest, before } of changed.reverse()) {
      try {
        if (before) write(dest, before);
        else fs.unlinkSync(dest);
      } catch {
        failed = true;
      }
    }
    throw Error(
      error.message +
        (failed
          ? "\nInspect the backup before continuing."
          : "\nProject file changes rolled back."),
    );
  }
  console.log(
    "PromptForge installed in " +
      target +
      "\nOpen that same folder in VS Code and use npm run dev.",
  );
  return backup;
}
function restore() {
  const { target, records } = readJson(join(__dirname, "changes.json"));
  if (!exists(target) || fs.realpathSync(target) !== target)
    throw Error("Original project folder not found.");
  const restoreList = [];
  for (const r of records) {
    const dest = safe(target, r.file);
    const current = original(dest);
    const before = r.existed
      ? fs.readFileSync(safe(join(__dirname, "before"), r.file))
      : null;
    if (
      (current === null && before === null) ||
      (before && current && before.equals(current))
    )
      continue;
    if (
      current &&
      hash(current) !== r.after &&
      !r.file.startsWith("dist/promptforge/")
    )
      throw Error(
        "The file " +
          r.file +
          " has been edited. Copy your work elsewhere and restore its original manually from the before folder. Nothing changed.",
      );
    if (current && hash(current) !== r.after) continue;
    restoreList.push({ dest, before });
  }
  for (const { dest, before } of restoreList) {
    if (before) write(dest, before);
    else fs.unlinkSync(dest);
  }
  console.log(
    "Restored the original Week 14 project. Unrelated files and new build outputs were kept.",
  );
}
async function main() {
  if (Number(process.versions.node.split(".")[0]) < 24)
    throw Error("Use Node.js 24 or later.");
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  let target;
  try {
    if (process.argv.includes("--restore")) {
      const { target: folder } = readJson(join(__dirname, "changes.json"));
      console.log(
        "Stop the app first. Restore original project files in " + folder,
      );
      if (
        (await rl.question("Type RESTORE to continue: ")).trim() === "RESTORE"
      )
        restore();
      return;
    }
    const found = detect();
    console.log(
      "PromptForge for Week 14\nSave your work and stop Vite with Ctrl+C in VS Code first.\nThis updates the React project and backs up replaced files. Your private .env stays in place.",
    );
    if (found) console.log("\nDetected project:\n" + found);
    const input = (
      await rl.question(
        found
          ? "Press Enter to install here, or paste another Week 14 folder path: "
          : "Paste the full path to week 14, then press Enter: ",
      )
    )
      .trim()
      .replace(/^"|"$/g, "");
    if (!input && !found) return;
    target = fs.realpathSync(input || found);
    if (!looksLikeWeek(target))
      throw Error(
        "Select the original week 14 folder in VS Code. Copy its full folder path and try again.",
      );
    const plan = makePlan(target);
    if (!plan.length) {
      console.log("Already up to date.");
      return;
    }
    console.log(
      "Selected folder: " +
        target +
        "\nThe update replaces or adds " +
        plan.length +
        " project files.",
    );
    if (
      (
        await rl.question(
          "Type UPDATE to back up and install, or press Enter to cancel: ",
        )
      ).trim() !== "UPDATE"
    )
      return;
    apply(target, plan);
  } finally {
    rl.close();
  }
  if (process.argv.includes("--start")) {
    const env = { ...process.env, PF_OPEN_DASHBOARD: "1" };
    const result = spawnSync(
      process.execPath,
      exists(join(target, ".env"))
        ? ["--env-file=.env", "server.cjs"]
        : ["server.cjs"],
      { cwd: target, env, stdio: "inherit" },
    );
    if (result.error) throw result.error;
    process.exitCode = result.status ?? 1;
  }
}
if (require.main === module)
  main().catch((e) => {
    console.error("\n" + e.message);
    process.exitCode = 1;
  });
module.exports = { detect, makePlan, apply, restore };
