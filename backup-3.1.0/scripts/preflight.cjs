"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const e = process.env,
  local =
    !e.PUBLIC_ORIGIN && e.NODE_ENV !== "production" && e.PF_OWNER_TOOLS !== "0";
const profile = require("../src/profile.cjs");
const ai = require("../src/ai.cjs").configure(e, local ? profile : null);
const ready =
  Number(process.versions.node.split(".")[0]) >= 24 &&
  fs.existsSync(path.join(__dirname, "../dist/promptforge/index.html"));
console.log("PromptForge 3.1 | Offline configuration check");
console.log(
  "Local app: " +
    (ready
      ? "Ready"
      : "Use Node 24+ and run npm run build if the compiled app is missing."),
);
console.log(
  "Owner tools: " +
    (local ? "Local sign-in and terminal code required" : "Off"),
);
console.log(
  "Gemini key format: " + (ai.ready ? "Present" : "Missing or invalid"),
);
console.log(
  "Local drafts: Free | Gemini: Free only, paused at startup | Paid AI and live checkout: Disabled",
);
console.log(
  "Sandbox: " +
    (e.BILLING_MODE === "sandbox" && local && e.PADDLE_ENV !== "live"
      ? "Requested. Check the dashboard for active prices."
      : "Disabled"),
);
console.log(
  "Email delivery gate: " +
    (e.PF_FREE_EMAIL_CONFIRMED === "1" ? "Owner confirmed" : "Closed"),
);
console.log(
  "No network calls. Verify the exact project has no billing attached in Google AI Studio. This check cannot determine provider billing, quota or key validity.",
);
if (!ready) process.exitCode = 1;
