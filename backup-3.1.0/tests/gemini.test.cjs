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
