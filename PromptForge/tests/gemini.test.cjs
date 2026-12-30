"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict"),
  { randomUUID } = require("node:crypto"),
  { DatabaseSync } = require("node:sqlite");
const {
  H,
  E,
  L,
  D,
  V,
  ids,
  route,
  google,
  error,
} = require("../src/router.cjs");
const { configure } = require("../src/ai.cjs");
const { init } = require("../src/accounts.cjs"),
  { engine } = require("../src/jobs.cjs"),
  { createQuota } = require("../src/quota.cjs");
const plans = require("../src/plans.json"),
  { library } = require("../src/library.cjs");
const { platform } = require("../src/platform.cjs");
const actor = { id: 1, name: "sample" },
  second = { id: 2, name: "case2" };
const samples = {
  general: "Make my business email more professional and persuasive.",
  creative:
    "A midnight blue sports car in a rainy city at night with cinematic realistic lighting.",
  video:
    "Create a 15-second cinematic automotive detailing advertisement with realistic camera movement.",
  game: "Create a professional original open-world Roblox fighting RPG with unique spirit companions, combat, quests, bosses, progression and multiplayer PvP.",
};
const req = (other = {}) => ({
  studio: "general",
  id: randomUUID(),
  confirmed: true,
  authorized: 1,
  prompt: samples.general,
  ...other,
});
function setup(t, plan = "Free", adapter, env = {}) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(
    "CREATE TABLE accounts(id INTEGER PRIMARY KEY,name TEXT UNIQUE,plan TEXT,expires TEXT); CREATE TABLE generations(account,period,status);CREATE TABLE router_prefs(account,prefs);CREATE TABLE sessions(token_hash,account,expires);",
  );
  for (let i = 1; i <= 8; i++)
    db.prepare("INSERT INTO accounts VALUES(?,?,?,'2999-01-01')").run(
      i,
      i === 1 ? "sample" : "case" + i,
      i === 1 ? plan : "Free",
    );
  const billing = { paidPlan: () => null, info: () => ({ enabled: [] }) },
    transaction = (work) => {
      db.exec("BEGIN IMMEDIATE");
      try {
        const r = work();
        db.exec("COMMIT");
        return r;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    };
  const a = init(db, billing, transaction),
    docs = require("../src/workspace.cjs")(db, (n, msg) => {
      throw error(n, msg, "WORK");
    });
  const ai = { ready: true, key: "fixture-only-never-sent" },
    calls = [];
  const quota = createQuota(db, ai, true, env, async (id, key, q, signal) => {
    calls.push(id);
    if (adapter) return adapter(id, q, signal);
    const payload = JSON.parse(q.data);
    return {
      text: payload.draft + " Include acceptance tests.",
      usage: {
        total_input_tokens: 5,
        total_output_tokens: 10,
        total_thought_tokens: 2,
      },
    };
  });
  quota.confirm(true, ids);
  const jobs = engine(a, quota, docs, env);
  const exec = (r, user = actor) => jobs.execute(user, r, () => user);
  return {
    a,
    db,
    docs,
    ai,
    quota,
    jobs,
    exec,
    calls,
    platform: () => platform(db, billing, transaction, ai, true, docs),
  };
}
for (const [i, p] of Object.keys(plans).entries()) {
  for (const [studio, prompt] of Object.entries(samples))
    test(
      p +
        " · " +
        studio +
        " · model order, preservation, settlement and replay",
      async (t) => {
        const { exec, calls, a } = setup(t, p);
        const passes = plans[p].passes,
          visual = ["creative", "video"].includes(studio);
        const r = req({
          studio,
          prompt,
          passes,
          quality: passes > 1 ? "Professional" : "Balanced",
          authorized: passes,
        });
        const result = await exec(r);
        const expected = (visual && i > 0 ? [E, H, E, H] : [H, E, H, E]).slice(
          0,
          passes,
        );
        assert.deepEqual(calls, expected);
        assert(result.text.includes(prompt));
        assert.equal(result.creditsUsed, passes);
        assert.equal((await exec(r)).replayed, true);
        assert.equal((await exec({ ...r, id: randomUUID() })).creditsUsed, 0);
        assert.equal(a.context(actor).remaining, plans[p].limit - passes);
        assert.equal(calls.length, passes);
      },
    );
}
test("free-only startup ignores legacy keys, malformed input and no confirmation", async (t) => {
  const { validKey } = require("../src/ai.cjs");
  assert(
    !configure({
      PF_AI_PROVIDER: "openai",
      OPENAI_API_KEY: "sk-dummy-fake-12345678",
    }).ready,
  );
  assert(!validKey("gemini", "space invalid example"));
  const { quota, exec, calls } = setup(t);
  quota.confirm(false);
  await assert.rejects(exec(req()), { code: "FREE_ACCESS_REQUIRED" });
  assert.throws(() => quota.confirm(true, ["unlisted"]), {
    code: "INVALID_MODELS",
  });
  quota.confirm(true, [H]);
  await assert.rejects(exec(req({ confirmed: false })), {
    code: "CONFIRM_REQUIRED",
  });
  await assert.rejects(exec(req({ manual: E })), { status: 403 });
  await assert.rejects(exec(req({ passes: 4 })), { status: 422 });
  assert.equal(
    (await exec(req({ quality: "Quick", prompt: "the the ocean" }))).text,
    "the ocean",
  );
  assert.equal(calls.length, 0);
});
test("automatic classification respects studio, premium, live and technical restrictions", () => {
  assert.equal(
    route({ studio: "general", prompt: "a poem" }, "Premium").steps[0],
    E,
  );
  assert.equal(
    route({ studio: "game", prompt: "create narrative lore" }, "Premium")
      .steps[0],
    E,
  );
  assert.equal(
    route({ studio: "general", prompt: "fix server code" }, "Business", true)
      .steps[0],
    H,
  );
  assert.equal(
    route({ studio: "general", prompt: "edit my letter" }, "Free", true)
      .steps[0],
    L,
  );
  assert.equal(
    route({ studio: "general", prompt: "edit my letter" }, "Free").steps[0],
    H,
  );
});
test("Interactions payload is stateless and omits unrelated data and reasoning", async () => {
  const reply = await google(
    H,
    "test-key",
    { instruction: "Improve", data: "brief", limit: 600 },
    new AbortController().signal,
    async (url, options) => {
      assert.equal(
        url,
        "https://generativelanguage.googleapis.com/v1beta/interactions",
      );
      assert.equal(options.headers["x-goog-api-key"], "test-key");
      const body = JSON.parse(options.body);
      assert.equal(body.store, false);
      assert.equal(body.model, H);
      assert(!options.body.includes("test-key"));
      return Response.json({
        status: "completed",
        steps: [
          { type: "thought", content: [{ text: "hidden" }] },
          {
            type: "model_output",
            content: [{ type: "text", text: " usable " }],
          },
        ],
      });
    },
  );
  assert.equal(reply.text, "usable");
  for (const data of [
    {},
    { status: "incomplete" },
    { status: "completed", steps: [] },
    {
      status: "completed",
      steps: [
        { type: "model_output", content: [{ type: "text", text: "  " }] },
      ],
    },
  ])
    await assert.rejects(
      google(E, "fixture", {}, undefined, async () => Response.json(data)),
      { code: "INCOMPLETE_RESULT" },
    );
  await assert.rejects(
    google(E, "fixture", {}, undefined, async () => new Response("invalid")),
    { code: "MALFORMED_RESPONSE" },
  );
  for (const code of [400, 401, 403, 404, 429, 500, 502, 503])
    await assert.rejects(
      google(
        E,
        "fixture",
        {},
        undefined,
        async () => new Response("secret", { status: code }),
      ),
      (e) => e.code === "GEMINI_" + code && !e.message.includes("secret"),
    );
});
test("separate classification and embedding responses, scoped vector cache", async (t) => {
  for (const [id, data, out] of [
    [D, { answers: { task: { choice: "technical" } } }, "technical"],
    [V, { embedding: { values: [1, 0] } }, [1, 0]],
  ]) {
    const r = await google(
      id,
      "dummy",
      { data: "my draft" },
      undefined,
      async (url) => {
        assert(url.endsWith(id === V ? ":embedContent" : "decisions"));
        return Response.json(data);
      },
    );
    assert.deepEqual(r.value, out);
  }
  const { jobs, docs, calls } = setup(t, "Premium", () => ({ value: [1, 0] }));
  docs.save(1, {
    kind: "project",
    studio: "general",
    title: "Blue",
    prompt: "ocean",
  });
  const ask = { kind: "search", query: "water", confirmed: true };
  assert.equal((await jobs.assist(actor, ask)).rows[0].score, 1);
  await jobs.assist(actor, ask);
  assert.equal(calls.length, 2);
  assert.equal((await jobs.assist(second, ask)).rows.length, 0);
});
test("concurrent reservations, duplicate protection and no cross-account reuse", async (t) => {
  const { a, exec, calls } = setup(t);
  a.run("INSERT INTO pf_grants VALUES(?,?,?)", 1, a.context(actor).period, -14);
  const r = req(),
    p = exec(r);
  assert.equal(a.context(actor).pending, 1);
  await assert.rejects(exec({ ...r }), { code: "IN_PROGRESS" });
  await assert.rejects(exec(req({ prompt: "other" })), { code: "CREDITS" });
  await p;
  await exec({ ...r, id: randomUUID() }, second);
  assert.equal(calls.length, 2);
  assert.equal(a.context(actor).remaining, 0);
  a.run("UPDATE pf_jobs SET period='2020-01'");
  a.run("DELETE FROM pf_grants");
  assert.equal(a.context(actor).remaining, 15);
});
test("interrupted multi-pass work refunds all credits and reuses successful checkpoints", async (t) => {
  let n = 0;
  const { exec, calls, a, quota } = setup(t, "Business", () => {
    if (++n === 2) throw Error("fixture");
    return { text: "Resumed answer" };
  });
  const r = req({ quality: "Professional", passes: 2, authorized: 2 });
  await assert.rejects(exec(r), { code: "NETWORK" });
  assert.equal(a.context(actor).remaining, 400);
  assert.equal(quota.stats(H).today, 2);
  await exec({ ...r, resume: true });
  assert.deepEqual(calls, [H, E, E]);
  assert.equal(a.context(actor).remaining, 398);
});
test("batch, fresh, variations and over-budget guards", async (t) => {
  const { exec, a, calls } = setup(t, "Ultra");
  await assert.rejects(exec(req({ items: ["a", "b"] })), {
    code: "CONFIRM_REQUIRED",
  });
  await assert.rejects(
    exec(
      req({
        items: ["a", "b"],
        passes: 4,
        quality: "Professional",
        authorized: 8,
      }),
    ),
    { code: "MINUTE_LIMIT" },
  );
  const r = await exec(
    req({ items: ["one", "two"], variations: 2, authorized: 4 }),
  );
  assert.equal(r.results.length, 4);
  assert.equal(a.context(actor).remaining, 1496);
  assert.equal(calls.length, 4);
  await exec(req({ fresh: true }));
  await assert.rejects(exec(req({ fresh: true })), { code: "MINUTE_LIMIT" });
});
test("429 pauses shared capacity without spending customer credits or falling back", async (t) => {
  const { exec, calls, quota, a } = setup(t, "Ultra", () => {
    throw Object.assign(error(429, "Limited", "GEMINI_429"), {
      providerStatus: 429,
      wait: 95000,
    });
  });
  await assert.rejects(exec(req()), { code: "GEMINI_429" });
  await assert.rejects(exec(req({ manual: E })), { code: "COOLDOWN" });
  assert.deepEqual(calls, [H]);
  assert(quota.stats(E).cooldown > Date.now() + 90000);
  assert.equal(a.context(actor).remaining, 1500);
});
test("only explicit unavailable route may fall back once to another allowed text model", async (t) => {
  const { exec, calls } = setup(t, "Business", (m) => {
    if (m === H)
      throw Object.assign(error(502, "Missing", "GEMINI_404"), {
        providerStatus: 404,
      });
    return { text: "alternate" };
  });
  assert.equal((await exec(req())).model, E);
  assert.deepEqual(calls, [H, E]);
});
test("provider day limit survives recreation and owner does not bypass it", async (t) => {
  const { exec, db, ai, a } = setup(t, "Free", undefined, {
    AI_GLOBAL_RPD: "1",
    AI_RESERVE_PERCENT: "0",
  });
  const owner = { ...actor, admin: true };
  await exec(req(), owner);
  assert.equal(a.context(owner).used, 0);
  await assert.rejects(exec(req({ fresh: true }), owner), {
    code: "PROVIDER_QUOTA_EXHAUSTED",
  });
  const q = createQuota(db, ai, true, {});
  assert.equal(q.stats(E).today, 1);
  assert(!q.ready());
});
test("all five plan catalogs with locked records withheld and 50+ unique briefs per studio", () => {
  for (const [plan, config] of Object.entries(plans)) {
    const list = library(plan);
    assert.equal(list.filter((t) => t.record).length, config.templates ?? 330);
    assert(list.every((x) => (x.locked ? !x.record : !!x.record)));
  }
  const list = library("Ultra");
  for (const studio of Object.keys(samples))
    assert(
      new Set(
        list
          .filter((t) => t.studio === studio)
          .map((t) => t.record.goal || t.record.subject),
      ).size >= 50,
    );
});
test("workspace invitation binding, role checks, shared credits, spending caps and removal", async (t) => {
  const { a, exec } = setup(t, "Astra Enterprise");
  a.teams(actor, { action: "create", name: "Design" });
  const { invite } = a.teams(actor, {
    action: "invite",
    name: second.name,
    role: "Editor",
  });
  assert.throws(() => a.teams({ id: 3 }, { action: "accept", code: invite }), {
    status: 403,
  });
  a.teams(second, { action: "accept", code: invite });
  assert.throws(
    () => a.teams(second, { action: "member", id: 2, role: "Administrator" }),
    { status: 403 },
  );
  a.teams(actor, { action: "member", id: 2, role: "Editor", cap: 1 });
  await exec(req(), second);
  assert.equal(a.context(actor).remaining, 2999);
  await assert.rejects(exec(req({ fresh: true }), second), { code: "CREDITS" });
  a.teams(actor, { action: "member", id: 2, role: "Viewer" });
  assert.throws(() => a.teams(second, { action: "share", body: "hello" }), {
    status: 403,
  });
  a.teams(actor, { action: "remove", id: 2 });
  assert.equal(a.context(second).plan, "Free");
  assert(!a.teams(second).m);
});
test("owner step-up and previews preserve subscriptions, suspended users blocked, projects and versions isolated", (t) => {
  const { platform, a } = setup(t);
  const p = platform();
  assert.throws(() => p.admin(actor, { action: "suspend", id: 2 }), {
    status: 403,
  });
  p.unlock(actor, "session");
  const owner = p.identify(actor, "session");
  assert.equal(p.info(owner).plan, "Astra Enterprise");
  assert.equal(a.personal(1).plan, "Free");
  assert.equal(p.info({ ...owner, preview: "Ultra" }).plan, "Ultra");
  const d = { studio: "general", kind: "project", prompt: "My work" };
  const first = p.save(actor, d);
  for (let i = 0; i < 4; i++) p.save(actor, d);
  assert.throws(() => p.save(actor, d), { code: "PROJECT_LIMIT" });
  p.save(owner, { ...d, ...first, prompt: "New version" });
  assert(a.one("SELECT * FROM pf_versions WHERE account=1"));
  p.admin(owner, { action: "suspend", id: 2 });
  assert.equal(p.identify(second, "other"), undefined);
});
test("free-only policy rejects legacy paid configuration and Live probes without confirmation", (t) => {
  const { db, ai } = setup(t);
  for (const conf of [
    { PF_AI_PROVIDER: "openai" },
    { ALLOW_PAID_AI: "true" },
    { AI_MODE: "paid" },
    { AI_MONTHLY_BUDGET_USD: "1" },
  ]) {
    const q = createQuota(db, ai, true, conf);
    assert.throws(() => q.confirm(true, [H]), { code: "FREE_ONLY" });
  }
  const q = createQuota(db, ai, true, {});
  q.confirm(true, [H, L]);
  assert(!q.live());
  assert.throws(() => q.check(L), { status: 403 });
});
test("timed scenes, Roblox guidance and heuristic scoring are deterministic", () => {
  const { build } = require("../src/prompts.mjs"),
    { assess } = require("../src/quality.mjs");
  const v = build("video", samples.video, { scenes: "3", duration: "15" });
  assert.match(v, /Scene 3 · 10–15 s/);
  const g = build("game", samples.game);
  assert.match(g, /RemoteEvents/);
  assert.match(g, /DataStore/);
  assert(assess("game", g).score > assess("game", "a game").score);
});

test("cancellation after dispatch releases the credit but retains the attempt", async (t) => {
  let release;
  const { jobs, exec, a, quota } = setup(
    t,
    "Free",
    () =>
      new Promise((resolve) => {
        release = resolve;
      }),
  );
  const r = req();
  const task = exec(r);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(jobs.status(1, r.id, false).active, true);
  assert.equal(jobs.status(2, r.id, true).active, false);
  jobs.status(1, r.id, true);
  release({ text: "candidate" });
  await assert.rejects(task, { code: "CANCELLED" });
  assert.equal(a.context(actor).remaining, 15);
  assert.equal(quota.stats(H).today, 1);
});
test("shared cap includes helper calls, previews and owner checks, including failed attempts", async (t) => {
  const { quota, exec } = setup(t, "Free", () => ({ value: "technical" }), {
    AI_GLOBAL_RPD: "1",
    AI_RESERVE_PERCENT: "0",
  });
  await quota.call(
    2,
    D,
    { data: "help" },
    "classify",
    new AbortController().signal,
  );
  await assert.rejects(exec(req(), { ...actor, admin: true }), {
    code: "PROVIDER_QUOTA_EXHAUSTED",
  });
  assert.equal(quota.stats(H).remaining, 0);
});
test("Live text is never eligible before an exact successful probe, and confirmation resets it", async (t) => {
  const { quota } = setup(t, "Free", () => ({ text: "FORGE-READY" }));
  assert.equal(quota.live(), false);
  await quota.call(
    1,
    L,
    { data: "probe" },
    "check",
    new AbortController().signal,
    true,
  );
  assert.equal(quota.live(), true);
  quota.confirm(true, [H, L]);
  assert.equal(quota.live(), false);
});
test("duplicate fresh calls finish once, project limit and plan changes cannot mint free credits", async (t) => {
  const { exec, a, calls } = setup(t);
  const p = exec(req({ fresh: true }));
  await assert.rejects(exec(req({ fresh: true })), { code: "IN_PROGRESS" });
  await p;
  const admin = { id: 2, admin: true };
  a.admin(admin, { action: "trial", plan: "Ultra", id: 1 });
  assert.equal(a.context(actor).remaining, 1499);
  a.admin(admin, { action: "trial", plan: "Free", id: 1 });
  assert.equal(a.context(actor).remaining, 14);
  assert.equal(calls.length, 1);
});
test("Google denied credentials, no history and zero-cost quick editing", async (t) => {
  const { exec, a } = setup(t, "Free", () => {
    throw Object.assign(error(502, "Key rejected", "GEMINI_403"), {
      providerStatus: 403,
    });
  });
  await assert.rejects(exec(req()), { code: "GEMINI_403" });
  assert.equal(a.context(actor).remaining, 15);
  assert.equal(a.one("SELECT count(*) n FROM work_items").n, 0);
});
test("no-history mode leaves no reply body and cannot replay a completed call", async (t) => {
  const { exec, a, calls } = setup(t);
  const r = req({ save: false });
  await exec(r);
  await assert.rejects(exec(r), { code: "REQUEST_CLOSED" });
  assert.equal(a.one("SELECT result FROM pf_jobs").result, null);
  assert.equal(a.one("SELECT count(*) n FROM work_items").n, 0);
  assert.equal(calls.length, 1);
});
test("seat limit, active membership, admin and editor permission boundaries", (t) => {
  const { a } = setup(t, "Astra Enterprise");
  a.teams(actor, { action: "create", name: "A" });
  for (let i = 2; i <= 5; i++) {
    const { invite } = a.teams(actor, {
      action: "invite",
      name: "case" + i,
      role: i === 2 ? "Administrator" : "Editor",
    });
    a.teams({ id: i }, { action: "accept", code: invite });
  }
  assert.throws(
    () => a.teams(actor, { action: "invite", name: "case6", role: "Editor" }),
    { status: 403 },
  );
  assert.throws(() => a.teams(second, { action: "remove", id: 1 }), {
    status: 403,
  });
  a.teams(second, { action: "rules", rules: "Reference names", model: E });
  assert.equal(a.context({ id: 4 }).team.rules, "Reference names");
  assert.throws(
    () => a.teams({ id: 4 }, { action: "rules", rules: "Override", model: H }),
    { status: 403 },
  );
  assert.equal(a.teams({ id: 6 }).m, undefined);
});
test("exact saved work is available with AI paused and no new data consent", async (t) => {
  const { exec, quota, jobs, calls, a } = setup(t, "Ultra");
  const request = req({ quality: "Professional", passes: 4, authorized: 4 });
  await exec(request);
  quota.confirm(false);
  const reuse = {
    ...request,
    id: randomUUID(),
    confirmed: false,
    authorized: 0,
  };
  const estimate = jobs.estimate(actor, reuse);
  assert.equal(estimate.cached, true);
  assert.equal(estimate.credits, 0);
  assert.equal(estimate.requests, 0);
  assert.equal((await exec(reuse)).cached, true);
  assert.equal(calls.length, 4);
  assert.equal(a.context(actor).remaining, 1496);
  await assert.rejects(
    exec({ ...reuse, prompt: "other work", id: randomUUID() }),
    { code: "FREE_ACCESS_REQUIRED" },
  );
});
test("an expired free reuse quote cannot trigger a new generation", async (t) => {
  const { exec, jobs, a, calls } = setup(t);
  await exec(req());
  assert.equal(jobs.estimate(actor, req()).cached, true);
  a.run("UPDATE pf_jobs SET result=NULL");
  await assert.rejects(exec(req({ authorized: 0, confirmed: false })), {
    code: "CONFIRM_REQUIRED",
  });
  assert.equal(calls.length, 1);
  assert.equal(a.context(actor).remaining, 14);
});
test("estimates cover every route for a mixed batch without spending capacity", (t) => {
  const { jobs, calls } = setup(t, "Ultra");
  const q = jobs.estimate(
    actor,
    req({ items: ["Fix my API code", "Write a poem"], variations: 2 }),
  );
  assert.equal(q.requests, 4);
  assert.deepEqual(q.routes, [H, E]);
  assert.equal(q.credits, 4);
  assert.equal(q.capacity, 18);
  assert.equal(q.remainingMinute, 5);
  assert.deepEqual(calls, []);
});
test("explicit automatic selection overrides a previously saved manual preference", (t) => {
  const { jobs, a } = setup(t, "Business");
  a.run(
    "INSERT INTO router_prefs(account,prefs) VALUES(?,?)",
    1,
    JSON.stringify({ manual: E }),
  );
  const base = req({ prompt: "Debug this TypeScript function" });
  assert.deepEqual(jobs.estimate(actor, base).steps, [E]);
  assert.deepEqual(jobs.estimate(actor, { ...base, manual: "" }).steps, [H]);
});
test("a pinned unavailable model does not silently reroute, automatic estimate uses approved models", (t) => {
  const { quota, jobs, calls } = setup(t, "Business");
  quota.confirm(true, [E]);
  const base = req({ prompt: "Fix the API server" });
  const manual = jobs.estimate(actor, { ...base, manual: H });
  assert.equal(manual.available, false);
  assert.deepEqual(manual.steps, [H]);
  assert.deepEqual(jobs.estimate(actor, base).steps, [E]);
  assert.deepEqual(calls, []);
});
test("503 starts a persistent model cooldown without a second dispatch", async (t) => {
  const { exec, quota, calls, jobs, a } = setup(t, "Business", (id) => {
    if (id === H)
      throw Object.assign(error(502, "Unavailable", "GEMINI_503", true), {
        providerStatus: 503,
      });
    return { text: "ready" };
  });
  const request = req({ prompt: "Fix server code" });
  await assert.rejects(
    exec(request),
    (e) => e.retryAt > Date.now() && e.code === "GEMINI_503" && e.model === H,
  );
  assert.equal(quota.stats(H).last.code, "GEMINI_503");
  assert.deepEqual(calls, [H]);
  assert.equal(a.context(actor).remaining, 400);
  assert.deepEqual(jobs.estimate(actor, request).steps, [E]);
  await assert.rejects(exec(req({ manual: H })), { code: "COOLDOWN" });
  assert.equal((await exec(req({ prompt: "Fix server code" }))).model, E);
  assert.deepEqual(calls, [H, E]);
});
test("free account cannot use Helium to bypass a Hydrogen cooldown", async (t) => {
  const { exec, quota, calls } = setup(t, "Free", () => {
    throw Object.assign(error(502, "Busy", "GEMINI_503", true), {
      providerStatus: 503,
    });
  });
  await assert.rejects(exec(req()), { code: "GEMINI_503" });
  await assert.rejects(exec(req()), { code: "COOLDOWN" });
  assert.equal(quota.stats(H).remaining, 17);
  assert.deepEqual(calls, [H]);
});
test("an exact automatic free fallback is cached even while AI is paused", async (t) => {
  const { exec, quota, jobs, calls } = setup(t, "Business", (id) => {
    if (id === H)
      throw Object.assign(error(502, "Missing", "GEMINI_404"), {
        providerStatus: 404,
      });
    return { text: "Alternate result" };
  });
  await exec(req());
  quota.confirm(false);
  const reuse = req({ confirmed: false, authorized: 0 });
  assert.equal(jobs.estimate(actor, reuse).cached, true);
  assert.equal((await exec(reuse)).cached, true);
  assert.deepEqual(calls, [H, E]);
  assert.equal(jobs.estimate(actor, req({ manual: H })).cached, false);
});
test("local preview reports minute window without dispatching to the provider", async (t) => {
  const { exec, jobs, calls } = setup(t, "Free", undefined, {
    AI_GLOBAL_RPM: "1",
  });
  await exec(req());
  const q = jobs.estimate(actor, req({ prompt: "Different prompt" }));
  assert.equal(q.remainingMinute, 0);
  assert(q.minuteRetryAt > Date.now());
  assert.deepEqual(calls, [H]);
  assert.equal(jobs.estimate(actor, req()).minuteRetryAt, 0);
});
test("code requests produce raw single-file scripts distinct from improved prompts", async (t) => {
  const { exec, calls, jobs, a } = setup(t, "Business", (model, q) => {
    if (JSON.parse(q.data).script) {
      assert.match(q.instruction, /Explorer location/);
      assert.doesNotMatch(q.instruction, /never execute the task/);
      return { text: "```luau\nprint(42)\n```" };
    }
    return { text: "improved brief" };
  });
  const brief = { studio: "game", prompt: "Roblox server script" };
  await exec(req(brief));
  const script = req({ ...brief, script: "luau" });
  assert.equal(jobs.estimate(actor, script).cached, false);
  assert.equal((await exec(script)).text, "print(42)");
  assert.equal((await exec(req({ ...brief, script: "luau" }))).cached, true);
  assert.equal(a.context(actor).remaining, 398);
  assert.deepEqual(calls, [H, H]);
});
test("video writing respects creative routing and free plan limits", async (t) => {
  const { exec, calls } = setup(t, "Premium", (model, q) => {
    assert.match(q.instruction, /timed shooting script/);
    assert.equal(JSON.parse(q.data).draft, "15 seconds");
    return { text: "0–15  Sunrise" };
  });
  await exec(req({ script: "video", prompt: "15 seconds" }));
  assert.deepEqual(calls, [E]);
  const free = setup(t);
  await free.exec(req({ script: "video" }));
  assert.deepEqual(free.calls, [H]);
});
test("invalid formats, batch scripts and local script requests never dispatch", async (t) => {
  const { exec, calls } = setup(t, "Ultra");
  for (const values of [
    { script: "__proto__" },
    { script: "exe" },
    { script: "py", quality: "Quick" },
    { script: "js", variations: 2 },
    { script: "cs", passes: 2, quality: "Professional" },
  ])
    await assert.rejects(exec(req(values)), { code: "SCRIPT_FORMAT" });
  assert.equal(calls.length, 0);
});
test("multi-pass cooldown waits for enough slots, not just the first one", async (t) => {
  const { exec, jobs, a } = setup(t, "Ultra");
  await exec(req());
  await exec(req({ fresh: true }));
  const now = Date.now();
  a.run("UPDATE pf_calls SET at=? WHERE id=1", now - 50000);
  a.run("UPDATE pf_calls SET at=? WHERE id=2", now - 20000);
  const estimate = jobs.estimate(
    actor,
    req({ quality: "Professional", passes: 4 }),
  );
  assert.equal(estimate.minuteRetryAt, now + 10100);
  await exec(req({ fresh: true }));
  assert.equal(
    jobs.estimate(actor, req({ quality: "Professional", passes: 4 }))
      .minuteRetryAt,
    now + 40100,
  );
});
test("each format gets its selected environment, task and complete file contract", () => {
  const { profiles, scriptRequest } = require("../src/scripts.mjs");
  for (const [script, profile] of Object.entries(profiles)) {
    profile.choices.forEach((value, i) => {
      const request = scriptRequest({
        script,
        scriptProfile: i,
        scriptTask: "refine",
        prompt: "preserve input",
        direction: "keep public names",
      });
      assert.match(request.instruction, /Revise the supplied/);
      if (i) assert.ok(request.instruction.includes(value));
      if (script === "js")
        assert.ok(
          request.instruction.includes(
            "PromptForgeScript." + ["js", "js", "mjs", "cjs"][i],
          ),
        );
      if (value === "Voice-over")
        assert.doesNotMatch(request.instruction, /with scene headings/);
      assert.equal(JSON.parse(request.data).draft, "preserve input");
      assert.equal(JSON.parse(request.data).direction, "keep public names");
    });
  }
});
test("repair, revision and runtime cannot hit each other's cached answer", async (t) => {
  const { exec, jobs, calls } = setup(t, "Business", (model, q) => {
    assert.equal(model, H);
    assert.match(q.instruction, /Repair the supplied/);
    assert.match(q.instruction, /LocalScript/);
    return { text: "print(10)" };
  });
  const values = {
    script: "luau",
    scriptProfile: 2,
    scriptTask: "repair",
    prompt: "print(10",
  };
  await exec(req(values));
  assert.equal(jobs.estimate(actor, req(values)).cached, true);
  for (const change of [
    { scriptTask: "create" },
    { scriptTask: "refine" },
    { scriptProfile: 1 },
    { direction: "another bug" },
  ])
    assert.equal(
      jobs.estimate(actor, req({ ...values, ...change })).cached,
      false,
    );
  assert.equal(calls.length, 1);
});
test("mixed fenced scripts release credits and do not enter history", async (t) => {
  const { exec, a, calls } = setup(t, "Free", () => ({
    text: "```lua\nprint('A')\n```\n```lua\nprint('B')\n```",
  }));
  await assert.rejects(exec(req({ script: "luau" })), {
    code: "SCRIPT_INCOMPLETE",
  });
  assert.equal(a.context(actor).remaining, 15);
  assert.equal(a.one("SELECT count(*) n FROM work_items").n, 0);
  assert.equal(calls.length, 1);
});
test("only validated script choices can reach the provider", async (t) => {
  const { exec, calls } = setup(t, "Free");
  for (const data of [
    { scriptProfile: 1 },
    { script: "js", scriptTask: "constructor" },
    { script: "py", scriptProfile: 10 },
    { script: "luau", scriptProfile: "1" },
    { script: "gd", scriptProfile: -1 },
    { script: "video", scriptTask: "repair" },
  ]) {
    await assert.rejects(exec(req(data)), { code: "SCRIPT_SETTINGS" });
  }
  assert.equal(calls.length, 0);
});
test("local inspection flags script context and timing problems without executing code", () => {
  const { inspectScript, cleanScript } = require("../src/scripts.mjs");
  assert.match(
    inspectScript("luau", "local p = game.Players.LocalPlayer", 1)[0],
    /LocalPlayer/,
  );
  assert.match(
    inspectScript("luau", "game:GetService('DataStoreService')", 2)[0],
    /server-only/,
  );
  assert.match(
    inspectScript("js", "document.querySelector('p')", 2)[0],
    /browser globals/,
  );
  assert.deepEqual(
    inspectScript("video", "00:00–00:05 Street\n00:05–00:15 Dawn", 1),
    [],
  );
  assert.ok(inspectScript("video", "00:00-00:05\n00:06-00:15", 1).length);
  assert.ok(inspectScript("video", "00:00-00:22", 1).length);
  assert.equal(cleanScript("~~~python\nprint('hello')\n~~~"), "print('hello')");
});
test("script suggestions respect the studio and avoid partial word matches", () => {
  const { suggestFormat } = require("../src/scripts.mjs");
  assert.equal(suggestFormat("video", "", "Roblox game trailer"), "video");
  assert.equal(
    suggestFormat("general", "", "Write a community meeting scene"),
    "dialogue",
  );
  assert.equal(suggestFormat("game", "Godot / GDScript", "City"), "gd");
  assert.equal(suggestFormat("general", "", "Fix this JS file"), "js");
});

const { packFiles, unpackFiles } = require("../src/bundle.mjs");
const pair = [
  { name: "Gate.server.luau", text: "-- ServerScriptService\nprint('ready')" },
  { name: "Panel.client.luau", text: "-- StarterGui\nprint('ready')" },
];
test("a linked set costs one pass and is cached separately from other counts", async (t) => {
  const { exec, jobs, calls, a } = setup(t, "Free", (m, q) => {
    assert.equal(m, H);
    assert.match(q.instruction, /exactly 2 separate/);
    return { text: packFiles(pair) };
  });
  const task = { script: "luau", scriptCount: 2 };
  const result = await exec(req(task));
  assert.equal(result.creditsUsed, 1);
  assert.deepEqual(unpackFiles(result.text, "luau", 0, 2), pair);
  assert.equal((await exec(req(task))).cached, true);
  assert.equal(jobs.estimate(actor, req({ script: "luau" })).cached, false);
  assert.equal(
    jobs.estimate(actor, req({ ...task, scriptCount: 3 })).cached,
    false,
  );
  assert.equal(calls.length, 1);
  assert.equal(a.context(actor).remaining, 14);
});
test("an incomplete set never settles credits or writes history", async (t) => {
  const { exec, calls, a } = setup(t, "Free", () => ({
    text: packFiles(pair),
  }));
  await assert.rejects(exec(req({ script: "luau", scriptCount: 3 })), {
    code: "SCRIPT_SET_INCOMPLETE",
  });
  assert.equal(calls.length, 1);
  assert.equal(a.context(actor).remaining, 15);
  assert.equal(a.one("SELECT count(*) n FROM work_items").n, 0);
});
test("script count is bounded and only available for script requests", async (t) => {
  const { exec, calls } = setup(t);
  for (const n of [0, -1, 6, 1.1, "2", null, false])
    await assert.rejects(exec(req({ script: "js", scriptCount: n })), {
      code: "SCRIPT_SETTINGS",
    });
  await assert.rejects(exec(req({ scriptCount: 3 })), {
    code: "SCRIPT_SETTINGS",
  });
  assert.equal(calls.length, 0);
});
test("project parser rejects unsafe names, duplicates, mixed files and truncated blocks", () => {
  const source = packFiles(pair);
  for (const name of [
    "../Gate.luau",
    "CON.luau",
    "a.js",
    "a.exe",
    "dir/file.luau",
    "panel.CLIENT.luau",
    "panel.client.luau",
    "a\\b.luau",
  ])
    assert.equal(
      unpackFiles(source.replace(pair[0].name, name), "luau", 0, 2),
      null,
      name,
    );
  for (const v of [
    source.slice(0, -4),
    source + "\nExplanation",
    source.replace(pair[1].text, ""),
    source.replace("print", "~~~js\nprint"),
  ])
    assert.equal(unpackFiles(v, "luau", 0, 2), null);
});
test("all supported project formats round-trip with matching runtime extensions", () => {
  const { profiles, scriptExtension } = require("../src/scripts.mjs");
  for (const [fmt, spec] of Object.entries(profiles))
    for (const [i] of spec.choices.entries()) {
      const files = Array.from({ length: 5 }, (_, k) => ({
        name: "Part" + k + "." + scriptExtension(fmt, i),
        text: "UTF-8 ✓ " + k,
      }));
      assert.deepEqual(unpackFiles(packFiles(files), fmt, i, 5), files);
    }
});
test("model tests check the response type before recording success", async (t) => {
  const { quota } = setup(t, "Free", (m) =>
    m === V
      ? { value: [0.1, 0.2] }
      : m === D
        ? { value: "technical" }
        : { text: m === E ? "wrong" : "FORGE-READY" },
  );
  for (const m of [H, D, V])
    await quota.call(
      1,
      m,
      { data: "test" },
      "check",
      new AbortController().signal,
      true,
    );
  await assert.rejects(
    quota.call(
      1,
      E,
      { data: "test" },
      "check",
      new AbortController().signal,
      true,
    ),
    { code: "PROBE_FAILED" },
  );
  assert.equal(quota.stats(E).last.state, "failed");
  for (const m of [H, D, V]) assert.equal(quota.stats(m).last.state, "ok");
});

test("local checks use actual project filenames and allow import-only Python modules", () => {
  const { inspectScript } = require("../src/scripts.mjs");
  assert.deepEqual(
    inspectScript("cs", "public class Door : MonoBehaviour {}", 0, "Door.cs"),
    [],
  );
  assert.match(
    inspectScript(
      "cs",
      "public class Door : MonoBehaviour {}",
      0,
      "Gate.cs",
    )[0],
    /Gate.cs/,
  );
  assert.deepEqual(
    inspectScript("py", "def settings(): return {}", 0, "config.py"),
    [],
  );
});
test("owner checks run once per model and stop when a shared quota or key fails", async () => {
  const { checkModels } = require("../src/checks.mjs");
  for (const code of [
    "GEMINI_429",
    "KEY_BLOCKED",
    "MINUTE_LIMIT",
    "GEMINI_503",
  ]) {
    const calls = [];
    const result = await checkModels(
      ids,
      async (route, r) => {
        assert.equal(route, "admin/probe");
        assert.equal(r.confirmed, true);
        calls.push(r.model);
        if (r.model === E) throw Object.assign(Error("test"), { code });
        return { passed: true };
      },
      () => {},
      new AbortController().signal,
    );
    assert.deepEqual(calls, code === "GEMINI_503" ? ids : ids.slice(0, 2));
    assert.equal(
      result[1].state,
      code === "MINUTE_LIMIT" ? "Blocked locally" : "Failed",
    );
    assert.equal(result[2].state, code === "GEMINI_503" ? "Passed" : "Skipped");
  }
});
test("Google key diagnostics redact provider payloads", async () => {
  for (const [message, code] of [
    ["API key not valid. private sample", "KEY_INVALID"],
    ["Your API key was reported as leaked. private sample", "KEY_BLOCKED"],
  ]) {
    await assert.rejects(
      google(H, "fixture", {}, undefined, async () =>
        Response.json({ error: { message } }, { status: 403 }),
      ),
      (e) => e.code === code && !e.message.includes("private sample"),
    );
  }
});

test("live checks use each configured route exactly once and charge only the shared limit", async (t) => {
  const { probe } = require("../src/probe.cjs");
  const { quota, calls, a } = setup(t, "Free", (id) =>
    id === V
      ? { value: [1, 2] }
      : id === D
        ? { value: "technical" }
        : { text: "FORGE-READY" },
  );
  for (const id of ids) assert.equal((await probe(quota, 0, id)).passed, true);
  assert.deepEqual(calls, ids);
  assert.equal(quota.stats(H).allDay, 5);
  assert.equal(a.context(actor).remaining, 15);
  await assert.rejects(probe(quota, 0, H), { code: "MINUTE_LIMIT" });
});
test("embedding request contains the model resource and structured content", async () => {
  const result = await google(
    V,
    "not-used",
    { data: "Sample" },
    undefined,
    async (url, init) => {
      assert.equal(
        url,
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2:embedContent",
      );
      assert.deepEqual(JSON.parse(init.body), {
        model: "models/gemini-embedding-2",
        content: { parts: [{ text: "Sample" }] },
      });
      return Response.json({ embedding: { values: [1, 2] } });
    },
  );
  assert.deepEqual(result.value, [1, 2]);
});
test("shareable report discards provider strings, unrecognized IDs and nonnumeric timings", () => {
  const { checkReport } = require("../src/checks.mjs");
  const r = checkReport([
    {
      state: "Failed",
      model: H,
      code: "KEY_INVALID",
      message: "private response",
      ms: "private timing",
    },
    { state: "private", code: "private", model: E },
    { state: "Passed", model: "private" },
  ]);
  assert.ok(r.includes("KEY_INVALID") && !r.includes("private"));
});
test("a Live capacity error never unlocks text routing and reports quota status", async (t) => {
  const before = global.WebSocket;
  t.after(() => {
    global.WebSocket = before;
  });
  global.WebSocket = class {
    constructor() {
      queueMicrotask(() =>
        this.onmessage({
          data: JSON.stringify({ error: { code: 429, message: "redacted" } }),
        }),
      );
    }
    close() {}
  };
  await assert.rejects(
    google(L, "dummy", { data: "text" }, new AbortController().signal),
    (e) =>
      e.code === "GEMINI_429" &&
      e.providerStatus === 429 &&
      !e.message.includes("redacted"),
  );
});
