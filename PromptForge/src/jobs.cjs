"use strict";
const {
  H,
  E,
  D,
  L,
  V,
  permitted,
  route,
  compose,
  error,
} = require("./router.cjs");
const { str, number, deny, digest } = require("./accounts.cjs");
const cap = (s, n) => (s.length > n ? s.slice(0, n) + "…" : s);
const minute = 60000;
const {
  formats,
  cleanScript,
  profiles,
  scriptTasks,
  invalidSource,
} = require("./scripts.mjs");
const { unpackFiles, packFiles } = require("./bundle.mjs");
const { clean } = require("./cleanup.mjs");
function validated(d, ctx, prefs, live, env) {
  if (
    Object.keys(d).some(
      (k) =>
        ![
          "script",
          "scriptCount",
          "scriptProfile",
          "scriptTask",
          "allowWait",
          "id",
          "prompt",
          "studio",
          "direction",
          "quality",
          "passes",
          "variations",
          "items",
          "manual",
          "target",
          "format",
          "language",
          "custom",
          "fresh",
          "save",
          "confirmed",
          "authorized",
          "resume",
          "thinking",
          "length",
          "assist",
          "scope",
          "owner",
        ].includes(k),
    )
  )
    deny();
  const f = ctx.features,
    mode = d.quality || "Balanced",
    passes = number(d.passes ?? 1, f.passes, 1);
  if (
    !["Balanced", "Advanced", "Quick", "Professional"].includes(mode) ||
    !["general", "creative", "video", "game"].includes(d.studio)
  )
    deny();
  if (
    (passes > 1 &&
      (mode !== "Professional" || env.AI_MULTIPASS_ENABLED === "false")) ||
    (mode === "Professional" && f.passes < 2) ||
    (mode === "Advanced" && f.priority < 2)
  )
    deny();
  const variation = number(d.variations ?? 1, f.priority >= 4 ? 4 : 1, 1);
  const batch = d.items ?? [d.prompt];
  if (
    !Array.isArray(batch) ||
    !batch.length ||
    batch.length * variation > f.batch
  )
    deny();
  const manual =
    d.manual === undefined && f.manual ? prefs.manual || "" : str(d.manual, 60);
  if (
    manual &&
    (!f.manual || !permitted(ctx.plan).some((m) => m.id === manual))
  )
    deny();
  if (
    (d.custom && f.priority < 2) ||
    (d.thinking && !["low", "medium", "high"].includes(d.thinking)) ||
    (d.thinking && d.thinking !== "low" && f.priority < 4) ||
    (d.length === "Extended" && f.priority < 4)
  )
    deny();
  if (
    d.script !== undefined &&
    (typeof d.script !== "string" ||
      !Object.hasOwn(formats, d.script) ||
      mode !== "Balanced" ||
      passes !== 1 ||
      variation !== 1 ||
      batch.length !== 1)
  )
    throw error(
      422,
      "Choose one supported script format and a single pass.",
      "SCRIPT_FORMAT",
    );
  const scriptCount = d.scriptCount === undefined ? 1 : d.scriptCount;
  const scriptTask = d.scriptTask ?? "create";
  const scriptProfile = d.scriptProfile ?? 0;
  if (
    !Number.isSafeInteger(scriptCount) ||
    scriptCount < 1 ||
    scriptCount > 5 ||
    (!d.script &&
      (d.scriptCount !== undefined ||
        d.scriptTask !== undefined ||
        d.scriptProfile !== undefined)) ||
    (d.script &&
      (typeof scriptTask !== "string" ||
        !Object.hasOwn(scriptTasks, scriptTask) ||
        (scriptTask === "repair" && formats[d.script].ext === "txt") ||
        !Number.isSafeInteger(scriptProfile) ||
        !profiles[d.script].choices[scriptProfile]))
  )
    throw error(422, "Check the script task and target.", "SCRIPT_SETTINGS");
  const spec = {
    ...(d.script
      ? {
          script: d.script,
          scriptProfile,
          scriptTask,
          scriptCount,
          scriptVersion: 36,
        }
      : {}),
    mode,
    passes,
    studio: d.studio,
    manual: passes > 1 ? "" : manual,
    direction: str(d.direction, 500),
    custom: str(d.custom, 2000),
    target: str(d.target, 180),
    language: str(d.language, 80),
    format: str(d.format, 200),
    guidelines: ctx.team?.rules || "",
    length: d.length === "Extended" ? "Extended" : "",
    thinking: d.thinking || "low",
  };
  const tasks = batch.flatMap((x) =>
    Array.from({ length: variation }, (_, variant) => {
      const t = {
        ...spec,
        prompt: str(x, 30000, true).replace(/\r\n/g, "\n"),
        variant,
      };
      const plan = route(t, ctx.plan, live);
      if (
        passes === 1 &&
        !t.script &&
        !manual &&
        f.manual &&
        plan.steps[0] !== L &&
        (ctx.team?.model || prefs.preferred)
      )
        plan.steps[0] = ctx.team?.model || prefs.preferred;
      return { t, plan };
    }),
  );
  if (tasks.reduce((s, x) => s + x.t.prompt.length, 0) > 65000)
    throw error(413, "Shorten this batch.", "BATCH_LIMIT");
  return {
    tasks,
    local: mode === "Quick",
    amount: mode === "Quick" ? 0 : tasks.length * passes,
  };
}
function engine(store, quota, documents, env = process.env) {
  const { context, run, one, all, transaction } = store;
  const active = new Map();
  const cache = env.AI_CACHE_ENABLED !== "false";
  const ttl =
    Math.max(1, Math.min(168, Number(env.AI_CACHE_HOURS) || 24)) * 60 * minute;
  function cleanup() {
    run("DELETE FROM pf_aux WHERE stamp<?", Date.now() - ttl);
    run(
      "UPDATE pf_jobs SET result=NULL WHERE stamp<? AND result IS NOT NULL",
      Date.now() - Math.max(ttl, 86400000),
    );
    run(
      "UPDATE pf_jobs SET partial=NULL WHERE stamp<? AND partial IS NOT NULL",
      Date.now() - 3600000,
    );
  }

  cleanup();
  const checkId = (id) => {
    if (typeof id !== "string" || !/^[a-f0-9-]{36}$/i.test(id))
      throw error(422, "Request ID missing or invalid.", "REQUEST_ID");
    return id;
  };
  function status(id, key, cancel) {
    const job = active.get(id + ":" + checkId(key));
    if (cancel && job) job.controller.abort();
    return {
      phase:
        job?.phase ||
        one("SELECT state FROM pf_jobs WHERE actor=? AND id=?", id, key)
          ?.state ||
        "Waiting",
      active: !!job,
    };
  }
  function getPrefs(user) {
    return JSON.parse(
      one("SELECT prefs FROM router_prefs WHERE account=?", user.id)?.prefs ||
        "{}",
    );
  }
  function prepare(user, d) {
    const ctx = context(user);
    if (
      (d.scope && d.scope !== ctx.scope) ||
      (d.owner && user.name !== d.owner)
    )
      deny();
    if (ctx.team?.role === "Viewer" && d.quality !== "Quick") deny();
    const prefs = getPrefs(user),
      allowed = permitted(ctx.plan).map((m) => m.id);
    for (const k of ["manual", "preferred"])
      if (!allowed.includes(prefs[k]) || !ctx.features.manual) prefs[k] = "";
    const bundle = validated(d, ctx, prefs, quota.live(), env);
    for (const x of bundle.tasks) {
      if (
        cache &&
        !x.t.script &&
        !x.t.manual &&
        x.t.passes === 1 &&
        !ctx.team?.model &&
        !prefs.preferred &&
        ctx.features.priority > 1
      ) {
        const key = digest(
          JSON.stringify([
            D,
            user.id,
            ctx.scope,
            x.t.prompt.slice(0, 2300).trim(),
          ]),
        );
        const decision = one(
          "SELECT body FROM pf_aux WHERE actor=? AND hash=? AND stamp>?",
          user.id,
          key,
          Date.now() - ttl,
        );
        if (decision)
          x.plan = route(
            { ...x.t, classification: JSON.parse(decision.body) },
            ctx.plan,
            quota.live(),
          );
      }
    }
    const hash = digest(
      JSON.stringify([
        3,
        user.id,
        ctx.scope,
        ctx.plan,
        bundle.tasks,
        ctx.team?.team,
        ctx.team?.role,
        prefs.optimization,
      ]),
    );
    let cached =
      cache && d.save !== false && !d.fresh && bundle.amount
        ? one(
            "SELECT result FROM pf_jobs WHERE actor=? AND hash=? AND state='done' AND result IS NOT NULL AND stamp>? ORDER BY stamp DESC LIMIT 1",
            user.id,
            hash,
            Date.now() - ttl,
          )
        : null;
    if (cached) {
      // The hash already binds the exact request, account, plan and scope.
      // A previously successful free fallback is reusable without another call.
      const actual = JSON.parse(cached.result).model.split(" → ");
      const expected = bundle.tasks.flatMap(({ t, plan }) =>
        plan.steps.map((id) => ({ id, pinned: !!t.manual })),
      );
      const allowed = new Set(permitted(ctx.plan).map((m) => m.id));
      if (
        actual.length !== expected.length ||
        expected.some(
          ({ id, pinned }, i) =>
            actual[i] !== id &&
            (pinned ||
              env.AI_AUTO_FALLBACK === "false" ||
              !allowed.has(actual[i])),
        )
      )
        cached = null;
    }
    return { ...bundle, ctx, hash, cached, optimization: prefs.optimization };
  }
  function estimate(user, d) {
    const { amount, ctx, tasks, cached, optimization } = prepare(user, d);
    const state = quota.stats(H);
    const online = quota.ready();
    const models = tasks.map(({ t, plan }) =>
      plan.steps.map((id) =>
        online && !cached
          ? bestRoute(id, ctx.plan, !!t.manual, optimization)
          : id,
      ),
    );
    const unique = [...new Set(models.map((row) => row.join(" → ")))];
    const blocked =
      amount &&
      !cached &&
      online &&
      models.flat().some((id) => !quota.allowed(id));
    const remainingMinute = Math.max(0, state.rpm - state.allMinute.n);
    return {
      credits: cached || ctx.full ? 0 : amount,
      capacity: state.remaining,
      available: !!(online && !blocked && amount),
      requests: cached ? 0 : amount,
      routes: amount ? unique : [],
      retryAt: cached
        ? 0
        : Math.max(0, ...models.flat().map((id) => quota.stats(id).cooldown)),
      remainingMinute,
      minuteRetryAt:
        !cached && amount <= state.rpm && amount > remainingMinute
          ? quota.minuteReadyAt(amount)
          : 0,
      minuteLimit: state.rpm,
      remaining: ctx.remaining,
      steps: amount ? models[0] : ["Local"],
      complexity: tasks[0].plan.complexity,
      cached: !!cached,
    };
  }
  function bestRoute(first, plan, pinned, optimization) {
    const options = [
      first,
      ...(env.AI_AUTO_FALLBACK !== "false" && !pinned
        ? permitted(plan)
            .map((m) => m.id)
            .filter((m) => m !== first)
        : []),
    ];
    const w = {
      fit: Number(env.AI_FIT_WEIGHT) || 6,
      health: Number(env.AI_HEALTH_WEIGHT) || 2,
      latency:
        optimization === "Fastest" ? 6 : Number(env.AI_LATENCY_WEIGHT) || 1,
      capacity: Number(env.AI_CAPACITY_WEIGHT) || 1,
    };
    const rated = options
      .filter(
        (id) => quota.allowed(id) && quota.stats(id).cooldown <= Date.now(),
      )
      .map((id) => {
        const s = quota.stats(id);
        return {
          id,
          score:
            w.fit * Number(id === first) -
            (s.last?.state === "failed" &&
            ["TIMEOUT", "GEMINI_503", "GEMINI_502", "GEMINI_500"].includes(
              s.last.code,
            ) &&
            Date.now() - s.last.at < 900000
              ? w.fit + 2
              : 0) +
            w.capacity * (s.remaining / (s.rpd || 1)) +
            w.health * (s.calls ? s.ok / s.calls : 0) -
            w.latency * Math.min(1, (s.latency || 0) / 20000),
        };
      })
      .sort((a, b) => b.score - a.score);
    return rated[0]?.id || first;
  }
  function choose(first, plan, pinned, left, optimization) {
    const id = bestRoute(first, plan, pinned, optimization);
    quota.check(id, left);
    return id;
  }
  async function execute(user, d, reload) {
    const actor = user.id,
      id = checkId(d.id),
      key = actor + ":" + id;
    const { ctx, tasks, amount, local, cached, hash, optimization } = prepare(
      user,
      d,
    );
    const old = one("SELECT * FROM pf_jobs WHERE actor=? AND id=?", actor, id);
    if (old) {
      if (old.hash !== hash)
        throw error(
          409,
          "Start a new request after editing.",
          "REQUEST_CHANGED",
        );
      if (old.state === "pending" || active.has(key))
        throw error(
          409,
          "Already processing this request.",
          "IN_PROGRESS",
          true,
        );
      if (old.result)
        return {
          ...JSON.parse(old.result),
          replayed: true,
          creditsUsed: 0,
          remaining: ctx.remaining,
        };
      if (
        !d.resume ||
        old.period !== ctx.period ||
        ["done", "cache"].includes(old.state)
      )
        throw error(
          409,
          "Use a new request or resume the interrupted workflow.",
          "REQUEST_CLOSED",
        );
    }
    if (local)
      return {
        text: clean(tasks[0].t.prompt),
        results: tasks.map((x) => clean(x.t.prompt)),
        model: "Local cleanup",
        creditsUsed: 0,
        remaining: ctx.remaining,
      };
    if (cached) {
      const result = {
        ...JSON.parse(cached.result),
        cached: true,
        creditsUsed: 0,
        remaining: ctx.remaining,
      };
      if (!old)
        run(
          "INSERT INTO pf_jobs VALUES(?,?,?,?,?,?,0,0,'cache',?,NULL,?)",
          actor,
          id,
          ctx.scope,
          ctx.period,
          Date.now(),
          hash,
          JSON.stringify(result),
          d.studio,
        );
      return result;
    }
    if (!quota.ready())
      throw error(
        503,
        "AI is off. Ask the owner to verify the free project in Settings.",
        "FREE_ACCESS_REQUIRED",
      );
    if (d.confirmed !== true || d.authorized !== amount)
      throw error(
        422,
        "Confirm the exact credit total and free-tier data notice first.",
        "CONFIRM_REQUIRED",
      );
    const job = {
        phase: "Waiting in queue",
        controller: new AbortController(),
      },
      signal = job.controller.signal;
    const partial = JSON.parse(old?.partial || "[]");
    const liveContext = () => {
      const u = reload();
      if (!u || u.id !== actor)
        throw error(401, "Sign in again.", "SESSION_EXPIRED");
      const c = context(u);
      if (
        c.plan !== ctx.plan ||
        c.period !== ctx.period ||
        c.scope !== ctx.scope ||
        c.full !== ctx.full ||
        c.team?.role !== ctx.team?.role ||
        c.team?.rules !== ctx.team?.rules
      )
        throw error(
          409,
          "Access changed. Reopen the workspace.",
          "ACCESS_CHANGED",
        );
      if (signal.aborted)
        throw error(
          409,
          "Generation cancelled. Your credits are safe.",
          "CANCELLED",
        );
      return c;
    };
    if (amount - partial.length > quota.stats(H).remaining)
      throw error(
        429,
        "Today’s AI capacity has been reached. Your credits are safe. Please try again after the quota resets.",
        "PROVIDER_QUOTA_EXHAUSTED",
        true,
      );
    const charge = ctx.full ? 0 : amount;
    transaction(() => {
      const c = liveContext();
      if (c.remaining < charge)
        throw error(
          429,
          "Insufficient available credits. Try a shorter workflow.",
          "CREDITS",
        );
      if (
        one(
          "SELECT 1 FROM pf_jobs WHERE actor=? AND hash=? AND state='pending'",
          actor,
          hash,
        )
      )
        throw error(409, "This improvement is already running.", "IN_PROGRESS");
      if (old)
        run(
          "UPDATE pf_jobs SET state='pending',stamp=?,amount=? WHERE actor=? AND id=?",
          Date.now(),
          charge,
          actor,
          id,
        );
      else
        run(
          "INSERT INTO pf_jobs VALUES(?,?,?,?,?,?,?,0,'pending',NULL,NULL,?)",
          actor,
          id,
          ctx.scope,
          ctx.period,
          Date.now(),
          hash,
          charge,
          d.studio,
        );
    });
    active.set(key, job);
    try {
      return await quota.enqueue(actor, ctx.features.priority, async () => {
        liveContext();
        let done = 0;
        const results = [],
          models = [];
        for (const { t, plan } of tasks) {
          const prior = [];
          for (let i = 0; i < t.passes; i++) {
            liveContext();
            if (!partial[done]) {
              const need = amount - done;
              const window = quota.stats(H);
              if (tasks.length > 1 && amount > window.rpm) {
                if (window.rpm < t.passes)
                  throw error(
                    429,
                    "Choose fewer passes for the configured rate limit.",
                    "MINUTE_LIMIT",
                  );
                // Longer batches cross a minute window only after explicit authorization.
                if (d.allowWait !== true)
                  throw error(
                    429,
                    "This batch needs more than one minute window. Allow a paced batch or split it.",
                    "MINUTE_LIMIT",
                  );
                while (
                  quota.stats(H).allMinute.n + Math.max(1, t.passes - i) >
                  window.rpm
                ) {
                  job.phase =
                    "Waiting for the next provider minute · " +
                    done +
                    " of " +
                    amount;
                  const { oldest } = quota.stats(H).allMinute;
                  try {
                    await require("node:timers/promises").setTimeout(
                      Math.max(100, oldest + 60100 - Date.now()),
                      null,
                      { signal },
                    );
                  } catch {
                    liveContext();
                  }
                  liveContext();
                }
              }
              let model = choose(
                plan.steps[i],
                ctx.plan,
                !!t.manual,
                tasks.length > 1 && amount > window.rpm ? t.passes - i : need,
                optimization,
              );
              job.phase =
                "Pass " + (done + 1) + " of " + amount + " · " + model;
              const request = compose(t, plan, i, prior, t.variant);
              let reply;
              try {
                reply = await quota.call(
                  actor,
                  model,
                  request,
                  t.studio,
                  signal,
                );
              } catch (e) {
                // A definite missing model can be rerouted once. Never retry 429, ambiguous transport or a pinned model.
                if (
                  t.scriptCount > 1 ||
                  e.providerStatus !== 404 ||
                  t.manual ||
                  env.AI_AUTO_FALLBACK === "false"
                )
                  throw e;
                liveContext();
                const alt = permitted(ctx.plan)
                  .map((m) => m.id)
                  .find((x) => x !== model && quota.allowed(x));
                if (!alt) throw e;
                quota.check(alt, need);
                model = alt;
                reply = await quota.call(
                  actor,
                  model,
                  request,
                  t.studio,
                  signal,
                );
              }
              if (t.script && typeof reply.text === "string")
                reply = { ...reply, text: cleanScript(reply.text) };
              if (t.scriptCount > 1) {
                const files = unpackFiles(
                  reply.text,
                  t.script,
                  t.scriptProfile,
                  t.scriptCount,
                );
                if (!files)
                  throw error(
                    422,
                    "Gemini did not return a complete, valid set of " +
                      t.scriptCount +
                      " files. Try fewer scripts or a narrower brief. No credits charged.",
                    "SCRIPT_SET_INCOMPLETE",
                  );
                reply = { ...reply, text: packFiles(files) };
              } else if (t.script && invalidSource(t.script, reply.text))
                throw error(
                  422,
                  "The response contained mixed or incomplete source files. Request a single file or narrow the task. No credits charged.",
                  "SCRIPT_INCOMPLETE",
                );
              if (!reply.text?.trim() || reply.text.length > 30000)
                throw error(422, "No usable text was returned.", "EMPTY");
              partial.push({ text: reply.text, model });
              if (d.save !== false && amount > 1)
                run(
                  "UPDATE pf_jobs SET partial=? WHERE actor=? AND id=?",
                  JSON.stringify(partial),
                  actor,
                  id,
                );
            }
            const part = partial[done++];
            models.push(part.model);
            if (i === t.passes - 1) results.push(part.text);
            else prior.push(cap(part.text, 4000));
          }
        }
        job.phase = "Saving result";
        return transaction(() => {
          liveContext();
          const result = {
            results,
            text: results[0],
            model: models.join(" → "),
            creditsUsed: charge,
            cached: false,
            reason: tasks[0].plan.role,
          };
          if (
            !run(
              "UPDATE pf_jobs SET state='done',spent=amount,result=?,partial=NULL WHERE actor=? AND id=? AND state='pending'",
              d.save === false ? null : JSON.stringify(result),
              actor,
              id,
            ).changes
          )
            throw error(409, "Reservation expired.", "STALE");
          if (d.save !== false)
            for (const text of results)
              documents.save(actor, {
                kind: "history",
                studio: d.studio,
                prompt: text,
              });
          if (ctx.team)
            store.audit(
              actor,
              "Completed workflow",
              charge + " credits",
              ctx.team.team,
            );
          return { ...result, remaining: context(user).remaining };
        });
      });
    } catch (e) {
      run(
        "UPDATE pf_jobs SET state=? WHERE actor=? AND id=? AND state='pending'",
        signal.aborted ? "cancelled" : "failed",
        actor,
        id,
      );
      throw e;
    } finally {
      active.delete(key);
    }
  }
  async function assist(user, d, reload = () => user) {
    const c = context(user);
    if (d.confirmed !== true || !quota.ready() || c.team?.role === "Viewer")
      deny();
    if (!["classify", "search"].includes(d.kind)) deny();
    const id = d.kind === "classify" ? D : V;
    async function once(text) {
      const current = reload();
      if (
        !current ||
        current.id !== user.id ||
        context(current).scope !== c.scope ||
        context(current).team?.role === "Viewer"
      )
        deny();
      const data = str(text, 2500, true),
        hash = digest(JSON.stringify([id, user.id, c.scope, data]));
      const saved =
        cache &&
        one(
          "SELECT * FROM pf_aux WHERE actor=? AND hash=? AND stamp>?",
          user.id,
          hash,
          Date.now() - ttl,
        );
      if (saved) return JSON.parse(saved.body);
      const { value } = await quota.call(
        user.id,
        id,
        { data },
        d.kind,
        new AbortController().signal,
      );
      if (cache)
        run(
          "INSERT OR REPLACE INTO pf_aux VALUES(?,?,?,?)",
          user.id,
          hash,
          Date.now(),
          JSON.stringify(value),
        );
      return value;
    }
    return quota.enqueue(user.id, c.features.priority, async () => {
      if (id === D) return { category: await once(d.query) };
      const rows = all(
        "SELECT id,title,prompt FROM work_items WHERE account=? AND kind='project' ORDER BY updated DESC LIMIT 4",
        user.id,
      );
      if (!rows.length) return { rows: [] };
      const query = await once(d.query);
      for (const row of rows) {
        const v = await once((row.title + "\n" + row.prompt).slice(0, 2000));
        const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
        row.score =
          dot(v, query) / Math.sqrt(dot(v, v) * dot(query, query) || 1);
        delete row.prompt;
      }
      return { rows: rows.sort((a, b) => b.score - a.score) };
    });
  }
  return { estimate, execute, status, cleanup, assist };
}
module.exports = { engine, validated, clean };
