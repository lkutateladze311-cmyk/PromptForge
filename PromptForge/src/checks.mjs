// Only explicit owner actions start probes. Never retry an attempt here.
const stopCodes = new Set([
  "GEMINI_401",
  "GEMINI_403",
  "GEMINI_429",
  "KEY_INVALID",
  "KEY_BLOCKED",
  "FREE_ACCESS_REQUIRED",
  "MINUTE_LIMIT",
  "PROVIDER_QUOTA_EXHAUSTED",
  "NETWORK",
  "STALE_PAGE",
]);
export async function checkModels(models, request, report, signal) {
  const rows = [];
  for (const model of models) {
    if (signal.aborted) break;
    report([...rows, { model, state: "Checking…" }]);
    const started = Date.now();
    try {
      const reply = await request("admin/probe", { model, confirmed: true });
      if (reply.passed !== true) throw Error("Unexpected check response.");
      rows.push({
        model,
        state: "Passed",
        ms: reply.ms ?? Date.now() - started,
      });
    } catch (err) {
      rows.push({
        model,
        state: [
          "MINUTE_LIMIT",
          "COOLDOWN",
          "PROVIDER_QUOTA_EXHAUSTED",
          "FREE_ACCESS_REQUIRED",
          "STALE_PAGE",
        ].includes(err.code)
          ? "Blocked locally"
          : "Failed",
        message: err.message,
        code: err.code,
        ms: Date.now() - started,
        retryAt: err.retryAt,
      });
      if (!err.code || stopCodes.has(err.code)) break;
    }
  }
  for (const model of models.slice(rows.length))
    rows.push({ model, state: "Skipped" });
  if (!signal.aborted) report(rows);
  return rows;
}

// Only fixed model IDs, local error codes and timings can enter a shareable report.
const knownModels = [
  "gemini-4-hydrogen",
  "gemini-helium",
  "gemini-4-live",
  "gemini-decision-2",
  "gemini-embedding-2",
];
const advice = {
  KEY_INVALID: "Replace the active key, then restart.",
  KEY_BLOCKED:
    "Revoke the blocked key and use a new key from your unbilled project.",
  GEMINI_400: "Check request compatibility. For Live, leave text routing off.",
  GEMINI_401: "Check the key source and restrictions.",
  GEMINI_403: "Check project permissions, region and API access.",
  GEMINI_404: "This endpoint or model was unavailable. Leave this model off.",
  GEMINI_429: "Provider limit reached. Wait for free capacity.",
  GEMINI_500: "Provider error. Retry later.",
  GEMINI_502: "Provider error. Retry later.",
  GEMINI_503: "Service unavailable. Wait before retrying.",
  TIMEOUT: "No timely response. Check the network or try later.",
  LIVE_UNSUPPORTED: "The exact text-only check failed. Keep Live off.",
  LIVE_NETWORK: "Check whether your network allows WebSockets.",
  LIVE_CLOSED: "Live closed before responding. Leave Live off.",
  LIVE_INTERRUPTED: "The Live response was interrupted.",
  LIVE_SETUP: "Check Live permissions and text support.",
  INCOMPLETE_RESULT: "The output did not match the expected response format.",
  MALFORMED_RESPONSE: "Google returned an unreadable reply.",
  PROBE_FAILED: "The reply failed validation.",
  FREE_ACCESS_REQUIRED: "Free access needs to be confirmed.",
  MINUTE_LIMIT: "Local minute budget reached. Wait at least a minute.",
  PROVIDER_QUOTA_EXHAUSTED: "No more free attempts today.",
  NETWORK: "Could not reach Google.",
  COOLDOWN: "Model is cooling down.",
};
export function checkReport(rows, when = new Date()) {
  return (
    [
      "PromptForge 3.6.2 | Gemini diagnostics",
      when.toISOString(),
      ...rows
        .filter((r) => knownModels.includes(r.model))
        .map((r) => {
          const state = [
            "Passed",
            "Failed",
            "Blocked locally",
            "Skipped",
          ].includes(r.state)
            ? r.state
            : "Unconfirmed";
          const code = Object.hasOwn(advice, r.code) ? r.code : "UNKNOWN";
          const ms = Number.isSafeInteger(r.ms) ? " | " + r.ms + " ms" : "";
          const reason =
            state === "Failed" || state === "Blocked locally"
              ? " | " + code + " | " + (advice[code] || "Check local settings.")
              : "";
          const retry =
            Number.isSafeInteger(r.retryAt) &&
            r.retryAt > when.getTime() &&
            r.retryAt < when.getTime() + 86401000
              ? " | Retry after " + new Date(r.retryAt).toISOString()
              : "";
          return r.model + " | " + state + ms + reason + retry;
        }),
      "Skipped and locally blocked checks did not test the model.",
    ].join("\r\n") + "\r\n"
  );
}
