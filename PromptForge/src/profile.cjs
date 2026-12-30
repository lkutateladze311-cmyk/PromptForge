"use strict";
const os = require("node:os");
const path = require("node:path");
module.exports = path.join(
  process.platform === "win32"
    ? process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local")
    : path.join(os.homedir(), ".config"),
  "PromptForge",
);
