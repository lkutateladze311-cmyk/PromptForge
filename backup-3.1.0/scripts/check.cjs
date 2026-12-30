"use strict";
const fs = require("node:fs"),
  path = require("node:path"),
  { execFileSync } = require("node:child_process");
for (const dir of [".", "src", "public", "scripts", "tests"])
  for (const file of fs.readdirSync(dir)) {
    if (/\.(js|cjs)$/.test(file))
      execFileSync(process.execPath, ["--check", path.join(dir, file)], {
        stdio: "inherit",
      });
  }
