"use strict";
const fs = require("node:fs"),
  path = require("node:path");
const e = process.env,
  local =
    !e.PUBLIC_ORIGIN && e.NODE_ENV !== "production" && e.PF_OWNER_TOOLS !== "0";
const profile = require("../src/profile.cjs");
const ai = require("../src/ai.cjs").configure(e, local ? profile : null);
const port = Number(e.PORT || 5173);
const origin = local ? "http://127.0.0.1:" + port : "https://configured-origin";
const config = require("../src/signin-config.cjs")(
  profile,
  origin,
  local,
  () => {
    throw Error("Invalid configuration");
  },
);
const mail = config.emailEnv();
const hasMail = !!(
  mail.RESEND_API_KEY?.trim() && mail.EMAIL_FROM?.includes("@")
);
const hasGoogle = !!(
  config.google() ||
  (e.GOOGLE_CLIENT_ID?.endsWith(".apps.googleusercontent.com") &&
    e.GOOGLE_CLIENT_SECRET?.trim()) ||
  (local &&
    !e.GOOGLE_CLIENT_ID &&
    fs.existsSync(path.join(profile, "google-client.json")))
);
const ready =
  Number(process.versions.node.split(".")[0]) >= 24 &&
  fs.existsSync(path.join(__dirname, "../dist/promptforge/index.html"));
console.log("PromptForge 3.6.2 | Offline configuration check");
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
  "Email codes: " +
    (!hasMail
      ? "Missing sender or key"
      : !config.allowEmail()
        ? "Paused - confirm free delivery in Sign-in setup"
        : mail.EMAIL_FROM?.endsWith("@resend.dev")
          ? "Configured for the Resend account inbox only"
          : "Configured, delivery untested"),
);
console.log(
  "Google sign-in: " +
    (config.googleMismatch()
      ? "Reimport client for this port"
      : hasGoogle
        ? "Client present, login untested"
        : "Missing Web application client"),
);
if (local)
  console.log("Google return address: " + origin + "/auth/google/callback");
console.log("Gemini key source: " + ai.source);
console.log(
  "No network calls. Verify the exact project has no billing attached in Google AI Studio. This check cannot determine provider billing, quota or key validity.",
);
if (!ready) process.exitCode = 1;
