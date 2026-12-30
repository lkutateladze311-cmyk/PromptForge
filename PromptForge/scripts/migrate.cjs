"use strict";
const { createInterface } = require("node:readline/promises");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const fs = require("node:fs");
const profile = require("../src/profile.cjs");

async function main() {
  const file = path.join(profile, "accounts.sqlite");
  if (!fs.existsSync(file))
    throw Error(
      "No previous accounts found for this Windows user. For a new account, start PromptForge and choose Create account.",
    );
  const { DatabaseSync } = require("node:sqlite");
  const db = new DatabaseSync(file, { readOnly: true });
  let rows;
  try {
    const upgraded = db
      .prepare(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='pf_legacy'",
      )
      .get();
    rows = db
      .prepare(
        "SELECT name FROM accounts " +
          (upgraded ? "JOIN pf_legacy ON pf_legacy.account=accounts.id " : "") +
          "ORDER BY name",
      )
      .all();
  } finally {
    db.close();
  }
  if (!rows.length) throw Error("No old accounts need an email address.");
  console.log(
    "PromptForge 2.3 | Owner only\nStop the old server and back up the PromptForge data folder first.",
  );
  console.log(
    "A verified mailbox will have access to the selected account, its projects and plan.",
  );
  console.log(
    "Migrate only people whose identities and email addresses you have confirmed.",
  );
  console.log(
    "\nAvailable older accounts\n" +
      rows.map((row) => "  " + row.name).join("\n"),
  );
  const io = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const name = (
      await io.question("\nOld account name (Enter to cancel) > ")
    ).trim();
    if (!name) return;
    if (!rows.some((row) => row.name.toLowerCase() === name.toLowerCase()))
      throw Error("Use an account name shown above.");
    const address = (
      await io.question("Email that will receive verification codes > ")
    )
      .trim()
      .toLowerCase();
    if (
      !address ||
      (await io.question("Retype that email to confirm > "))
        .trim()
        .toLowerCase() !== address
    )
      throw Error("Addresses don't match. No changes made.");
    console.log("Assign " + address + " to " + name + "?");
    if ((await io.question("Type YES to continue > ")).trim() !== "YES") return;
    const run = spawnSync(
      process.execPath,
      [
        path.join(__dirname, "..", "server.cjs"),
        "migrate-email",
        name,
        address,
      ],
      { stdio: "inherit", shell: false },
    );
    if (run.error) throw run.error;
    process.exitCode = run.status || 0;
  } finally {
    io.close();
  }
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
