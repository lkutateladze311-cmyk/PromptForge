"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const { parseEnv } = require("node:util");
const { DatabaseSync } = require("node:sqlite");
const { configure } = require("../src/ai.cjs");
const { ids, H } = require("../src/router.cjs");
const { createQuota } = require("../src/quota.cjs");
const { probe } = require("../src/probe.cjs");
const { checkModels, checkReport } = require("../src/checks.mjs");
const profile = require("../src/profile.cjs");
function localEnv(dir) {
  const file = path.join(dir, ".env");
  const saved = fs.existsSync(file)
    ? parseEnv(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""))
    : {};
  return { ...saved, ...process.env };
}
async function main() {
  const dir = process.argv[2]
    ? path.resolve(process.argv[2])
    : path.resolve(__dirname, "..");
  const env = localEnv(dir);
  if (
    env.NODE_ENV === "production" ||
    env.PUBLIC_ORIGIN ||
    env.PF_OWNER_TOOLS === "0"
  )
    throw Error();
  const ai = configure(env, profile);
  console.log("PromptForge | Live Gemini checks\nKey source: " + ai.source);
  if (!ai.ready) {
    console.log(
      "No usable key found. Run Set up Gemini.cmd in the PromptForge folder.\nIf your existing key is in another .env, drag the folder containing that file onto Test Gemini.cmd.",
    );
    process.exitCode = 1;
    return;
  }
  console.log(ids.join("\n"));
  console.log(
    "These five checks send only sample data. Up to five shared requests. No customer credits.\nKeep billing disconnected. Do not proceed unless all five models have free access on this key's project.",
  );
  const rl = require("node:readline/promises").createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  let answer;
  try {
    answer = await rl.question(
      "If you verified free access and no billing, type FREE and press Enter. Otherwise press Enter to cancel. ",
    );
  } finally {
    rl.close();
  }
  if (answer.trim().toUpperCase() !== "FREE") {
    console.log("Cancelled. No requests sent.");
    return;
  }
  fs.mkdirSync(profile, { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(path.join(profile, "accounts.sqlite"), {
    timeout: 4000,
  });
  try {
    const quota = createQuota(db, ai, true, env);
    quota.confirm(true, ids);
    const available = quota.stats(H);
    console.log("Shared attempts remaining today: " + available.remaining);
    const rows = await checkModels(
      ids,
      (_path, { model }) => probe(quota, 0, model),
      (list) => {
        const active = list.at(-1);
        if (active.state === "Checking…")
          console.log("Checking " + active.model + " ...");
      },
      new AbortController().signal,
    );
    const report = checkReport(rows);
    console.log("\n" + report);
    const output = path.resolve(
      __dirname,
      "..",
      "..",
      "Gemini-check-" + Date.now() + ".txt",
    );
    try {
      fs.writeFileSync(output, report, { flag: "wx", mode: 0o600 });
      console.log(
        "Shareable report beside the launcher: " + path.basename(output),
      );
    } catch {
      console.log("Could not save a report. Copy only the diagnostics above.");
    }
    if (rows.some((x) => x.state !== "Passed")) process.exitCode = 1;
  } finally {
    db.close();
  }
}
if (require.main === module)
  main().catch(() => {
    console.error(
      "Test stopped. Check the key source, free-only settings, and local database access. Close other copies of PromptForge before testing.",
    );
    process.exitCode = 1;
  });
