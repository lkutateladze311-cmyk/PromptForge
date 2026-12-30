"use strict";
const { registry, H, E, L, D, V, ids, google, error } = require("./router.cjs");
const day = (ms = Date.now()) =>
  new Date(ms).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });
const exhausted = () =>
  error(
    429,
    "Today’s AI capacity has been reached. Your credits are safe. Please try again after the quota resets.",
    "PROVIDER_QUOTA_EXHAUSTED",
    true,
  );
const group = (id) => ([H, E, L].includes(id) ? "generation" : id);
function createQuota(db, ai, local, env = process.env, adapter = google) {
  db.exec(`CREATE TABLE IF NOT EXISTS pf_calls(id INTEGER PRIMARY KEY,actor INTEGER,model TEXT,bucket TEXT,day TEXT,at INTEGER,estimate INTEGER,state TEXT,ms INTEGER,input INTEGER,output INTEGER,thinking INTEGER,code TEXT,studio TEXT);
 CREATE INDEX IF NOT EXISTS calls_day ON pf_calls(day,bucket);
 CREATE INDEX IF NOT EXISTS calls_time ON pf_calls(at);
 CREATE TABLE IF NOT EXISTS pf_breakers(model TEXT PRIMARY KEY,until_at INTEGER);
`);
  const num = (key, max, min = 1) => {
    const n = Number(env[key] ?? max);
    return Number.isSafeInteger(n) && n <= max && n >= min ? n : min;
  };
  const margin =
    env.AI_RESERVE_PERCENT === undefined
      ? 10
      : num("AI_RESERVE_PERCENT", 99, 0);
  const warnings = (env.AI_WARNING_THRESHOLDS || "50,75,90,100")
    .split(",")
    .map(Number)
    .filter((n) => n > 0 && n <= 100)
    .sort((a, b) => b - a);
  const rate = num("AI_GLOBAL_RPM", 5),
    daily = num("AI_GLOBAL_RPD", 20),
    tokens = num("AI_GLOBAL_TPM", 65000);
  const limits = (id) => {
    const m = registry.find((r) => r.id === id);
    const gen = group(id) === "generation";
    return {
      rpm: gen ? rate : m.rpm,
      rpd: Math.floor(((gen ? daily : m.rpd) * (100 - margin)) / 100),
      tpm: gen ? tokens : m.tpm,
    };
  };
  let approved = "",
    enabled = [],
    liveOK = false;
  const ready = () =>
    !!(
      local &&
      ai.ready &&
      approved === day() &&
      env.AI_ROUTER_ENABLED !== "false" &&
      (!env.AI_MODE || env.AI_MODE === "free") &&
      (!env.ALLOW_PAID_AI || env.ALLOW_PAID_AI === "false") &&
      (!env.AI_PROVIDER || env.AI_PROVIDER === "gemini") &&
      (!env.PF_AI_PROVIDER || env.PF_AI_PROVIDER === "gemini") &&
      Number(env.AI_MONTHLY_BUDGET_USD || 0) === 0 &&
      Number(env.AI_DAILY_BUDGET_USD || 0) === 0
    );
  function confirm(on, models = []) {
    approved = "";
    enabled = [];
    liveOK = false;
    if (!on) return;
    if (!ai.ready || !local)
      throw error(403, "Set a valid local Gemini key first.", "KEY_REQUIRED");
    if (
      !Array.isArray(models) ||
      !models.length ||
      models.some((x) => !ids.includes(x))
    )
      throw error(422, "Select verified free models.", "INVALID_MODELS");
    approved = day();
    enabled = [...new Set(models)];
    if (!ready()) {
      approved = "";
      throw error(
        403,
        "Check for incompatible paid or provider settings. Use the free defaults.",
        "FREE_ONLY",
      );
    }
  }
  const health = (id) =>
    db.prepare("SELECT until_at FROM pf_breakers WHERE model=?").get(id)
      ?.until_at || 0;
  const allowed = (id, probe = false) =>
    ready() && enabled.includes(id) && (id !== L || liveOK || probe);
  function stats(id) {
    const bucket = group(id),
      now = Date.now();
    const today = db
      .prepare("SELECT count(*) n FROM pf_calls WHERE day=? AND bucket=?")
      .get(day(), bucket).n;
    const minute = db
      .prepare(
        "SELECT count(*) n,coalesce(sum(max(estimate,ifnull(input,0))),0) tokens FROM pf_calls WHERE at>? AND bucket=?",
      )
      .get(now - 60000, bucket);
    const allDay = db
      .prepare("SELECT count(*) n FROM pf_calls WHERE day=?")
      .get(day()).n;
    const allMinute = db
      .prepare(
        "SELECT count(*) n,coalesce(sum(max(estimate,ifnull(input,0))),0) tokens,min(at) oldest FROM pf_calls WHERE at>?",
      )
      .get(now - 60000);
    const model = db
      .prepare(
        "SELECT count(*) calls, sum(state='ok') ok, round(avg(ms)) latency, sum(input) input,sum(output) output,sum(thinking) thinking FROM pf_calls WHERE day=? AND model=?",
      )
      .get(day(), id);
    const lim = limits(id);
    return {
      id,
      bucket,
      allDay,
      allMinute,
      allowed: allowed(id),
      selected: enabled.includes(id),
      last: db
        .prepare(
          "SELECT state,code,ms,at FROM pf_calls WHERE day=? AND model=? AND state IN ('ok','failed') ORDER BY id DESC LIMIT 1",
        )
        .get(day(), id),
      cooldown: health(id),
      ...lim,
      today,
      minute: minute.n,
      tokens: minute.tokens,
      remaining: Math.max(0, Math.min(lim.rpd - today, limits(H).rpd - allDay)),
      ...model,
    };
  }
  // Wait until enough attempts leave the moving global window for this job.
  function minuteReadyAt(count = 1) {
    if (count < 1 || count > rate) return 0;
    const row = db
      .prepare(
        "SELECT at FROM pf_calls WHERE at>? ORDER BY at DESC LIMIT 1 OFFSET ?",
      )
      .get(Date.now() - 60000, rate - count);
    return row ? row.at + 60100 : 0;
  }
  function check(id, count = 1, size = 0, probe = false) {
    if (!allowed(id, probe))
      throw error(
        403,
        "AI is paused. The owner must verify free access and enable this model in Settings.",
        "FREE_ACCESS_REQUIRED",
      );
    const s = stats(id);
    if (s.remaining < count) throw exhausted();
    if (
      s.allMinute.n + count > rate ||
      s.allMinute.tokens + size > tokens ||
      s.minute + count > s.rpm ||
      s.tokens + size > s.tpm
    )
      throw Object.assign(
        error(
          429,
          "This workflow exceeds available minute capacity. Wait a minute or choose a shorter single pass. Your credits are safe.",
          "MINUTE_LIMIT",
          true,
        ),
        {
          retryAt:
            s.allMinute.tokens + size > tokens || s.tokens + size > s.tpm
              ? Date.now() + 60000
              : minuteReadyAt(count) || Date.now() + 60000,
          model: id,
        },
      );
    if (s.cooldown > Date.now())
      throw Object.assign(
        error(
          503,
          "This model is cooling down. Retry later or use the local builder.",
          "COOLDOWN",
          true,
        ),
        { retryAt: s.cooldown, model: id },
      );
  }
  const queue = [];
  let busy = false;
  function pump() {
    if (busy || !queue.length) return;
    busy = true;
    const score = (x) => x.priority + Math.floor((Date.now() - x.at) / 3000);
    queue.sort((a, b) => score(b) - score(a) || a.at - b.at);
    const job = queue.shift();
    Promise.resolve()
      .then(job.fn)
      .then(job.resolve, job.reject)
      .finally(() => {
        busy = false;
        pump();
      });
  }
  function enqueue(actor, priority, fn) {
    if (
      queue.length >= 16 ||
      queue.filter((x) => x.actor === actor).length >= 2
    )
      throw error(
        429,
        "Queue busy. Wait for your other request.",
        "QUEUE_FULL",
        true,
      );
    return new Promise((resolve, reject) => {
      queue.push({ actor, priority, fn, resolve, reject, at: Date.now() });
      pump();
    });
  }
  async function call(actor, id, q, studio, signal, probe = false) {
    const size = Buffer.byteLength(JSON.stringify(q)) + 256;
    // A single local server schedules one call at a time. Keep spent attempts across crashes.
    db.exec("BEGIN IMMEDIATE");
    let row;
    try {
      check(id, 1, size, probe);
      row = db
        .prepare(
          "INSERT INTO pf_calls(actor,model,bucket,day,at,estimate,state,studio) VALUES(?,?,?,?,?,?,'active',?)",
        )
        .run(
          actor,
          id,
          group(id),
          day(),
          Date.now(),
          size,
          studio,
        ).lastInsertRowid;
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    const started = Date.now(),
      timer = AbortSignal.timeout(id === L ? 15000 : id === H ? 120000 : 60000);
    let result, err;
    try {
      result = await adapter(id, ai.key, q, AbortSignal.any([signal, timer]));
      if (signal.aborted)
        throw error(409, "Generation cancelled.", "CANCELLED");
      if (probe && id !== L) {
        const valid =
          id === D
            ? result?.value === "technical"
            : id === V
              ? Array.isArray(result?.value) &&
                result.value.length > 0 &&
                result.value.every(Number.isFinite)
              : result?.text?.trim() === "FORGE-READY";
        if (!valid)
          throw error(
            422,
            "The response failed this model’s compatibility check.",
            "PROBE_FAILED",
          );
      }
      if (id === L && probe) {
        liveOK =
          result?.text?.trim() === "FORGE-READY" &&
          Date.now() - started < 12000;
        if (!liveOK)
          throw error(
            422,
            "Live did not pass the text-only check.",
            "LIVE_UNSUPPORTED",
          );
      }
      return result;
    } catch (e) {
      err = signal.aborted
        ? error(409, "Generation cancelled.", "CANCELLED")
        : e.safe
          ? e
          : error(
              503,
              timer.aborted
                ? "Gemini timed out. Check the draft before trying again."
                : "Could not reach Gemini. Your draft is safe.",
              timer.aborted ? "TIMEOUT" : "NETWORK",
              true,
            );
      if (id === L) liveOK = false;
      const consecutive = db
        .prepare(
          "SELECT state FROM pf_calls WHERE model=? AND id<? ORDER BY id DESC LIMIT 2",
        )
        .all(id, row);
      const wait =
        err.providerStatus === 429
          ? Math.max(60000, err.wait || 0)
          : err.code === "TIMEOUT" || err.providerStatus >= 500
            ? Math.max(
                err.wait || 0,
                consecutive.length === 2 &&
                  consecutive.every((x) => x.state !== "ok")
                  ? 180000
                  : 60000,
              )
            : [401, 403, 404].includes(err.providerStatus)
              ? 300000
              : consecutive.length === 2 &&
                  consecutive.every((x) => x.state !== "ok")
                ? 90000
                : 0;
      if (err.providerStatus === 503)
        err.message =
          "Gemini is temporarily unavailable. No automatic retry was sent.";
      err.model = id;
      if (wait) {
        err.retryAt = Date.now() + Math.min(wait, 86400000);
        for (const model of err.providerStatus === 429
          ? ids.filter((x) => group(x) === group(id))
          : [id])
          db.prepare("INSERT OR REPLACE INTO pf_breakers VALUES(?,?)").run(
            model,
            Date.now() + Math.min(wait, 86400000),
          );
      }
      throw err;
    } finally {
      const v = result?.usage || err?.usage || {},
        safe = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : null);
      db.prepare(
        "UPDATE pf_calls SET state=?,ms=?,input=?,output=?,thinking=?,code=? WHERE id=?",
      ).run(
        err ? "failed" : "ok",
        Date.now() - started,
        safe(v.total_input_tokens ?? v.promptTokenCount),
        safe(v.total_output_tokens ?? v.responseTokenCount),
        safe(v.total_thought_tokens ?? v.thoughtsTokenCount),
        err?.code || null,
        row,
      );
    }
  }
  return {
    ready,
    confirm,
    allowed,
    stats,
    minuteReadyAt,
    call,
    check,
    enqueue,
    live: () => allowed(L),
    summary: () => ({
      warnings,
      key: ai.ready,
      keySource: ai.source,
      enabled: ready(),
      live: liveOK,
      waiting: queue.length,
      active: busy,
      models: registry.map((m) => ({ ...m, ...stats(m.id) })),
    }),
  };
}
module.exports = { createQuota, day };
