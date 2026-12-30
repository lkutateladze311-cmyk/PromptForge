"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { parseEnv } = require("node:util");
const models = require("./models.json");

function validKey(provider, key) {
  if (typeof key !== "string") return false;
  // AI Studio issues both standard and authorization keys. Don't assume
  // a single prefix. Never forward a recognizable key for another service.
  return (
    provider === "gemini" &&
    /^[!-~]{16,500}$/.test(key) &&
    !/^(sk-|re_|GOCSPX-|Bearer|GEMINI_API_KEY=|https?:|YOUR_|PASTE_)/i.test(key)
  );
}

function configure(env, localProfile = null) {
  const provider = "gemini",
    variable = "GEMINI_API_KEY";
  let key = (env[variable] || "").trim();
  const source = key
    ? "Server environment or project .env"
    : "Private profile (gemini.env)";
  if (!key && localProfile) {
    const file = path.join(localProfile, "gemini.env");
    try {
      const saved = parseEnv(
        fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""),
      );
      key = (saved.GEMINI_API_KEY || "").trim();
    } catch (error) {
      if (error.code !== "ENOENT")
        console.warn("Could not read gemini.env. Check Set up Gemini.cmd.");
    }
  }
  return {
    provider,
    variable,
    source: key ? source : "Missing",
    key,
    name: "Gemini",
    ready: validKey(provider, key),
    models: models.filter((m) => m.kind === "text"),
  };
}

module.exports = { configure, validKey };
