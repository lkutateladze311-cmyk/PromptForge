"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { createLocalAuth } = require("../src/local-auth.cjs");
const { once } = require("node:events");
const { spawn } = require("node:child_process");
const path = require("node:path"),
  os = require("node:os"),
  fs = require("node:fs");
const user = "Forest";
const credentials = (password, username = user) => ({
  username,
  password,
  confirmation: password,
});
const first = credentials("forest elderberry telescope");
const next = credentials("walnut orchard mountain");
function fixture(t, enabled = true) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(`CREATE TABLE accounts(id INTEGER PRIMARY KEY, name TEXT UNIQUE COLLATE NOCASE, code_hash TEXT, plan TEXT DEFAULT 'Free');
  CREATE TABLE sessions(account INTEGER,token_hash TEXT);
  INSERT INTO accounts(name,plan) VALUES('older','Premium');`);
  const fail = (status, msg) => {
    throw Object.assign(Error(msg), { status });
  };
  const transaction = (fn) => {
    db.exec("BEGIN");
    try {
      const result = fn();
      db.exec("COMMIT");
      return result;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  };
  const auth = createLocalAuth(db, transaction, fail, enabled);
  const act = (action, data, owner, issue = () => {}) =>
    auth.act(action, data, () => owner, issue);
  return { db, act };
}
test("legacy accounts cannot be claimed and local registration is atomic", async (t) => {
  const { db, act } = fixture(t);
  await assert.rejects(act("register", { ...first, username: "OLDER" }), {
    status: 409,
  });
  await assert.rejects(act("login", { ...first, username: "older" }), {
    status: 401,
  });
  await assert.rejects(
    act("register", first, undefined, () => {
      throw Error("test rollback");
    }),
    /rollback/,
  );
  const results = await Promise.allSettled([
    act("register", first),
    act("register", { ...first, username: "forest" }),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(results.find((r) => r.status === "rejected").reason.status, 409);
  assert.equal(db.prepare("SELECT count(*) n FROM accounts").get().n, 2);
  assert.equal(
    db.prepare("SELECT plan FROM accounts WHERE name='older'").get().plan,
    "Premium",
  );
});
test("reset keys work once, rotate with the password and revoke every existing session", async (t) => {
  const { db, act } = fixture(t);
  const created = await act("register", first);
  const row = db.prepare("SELECT * FROM pf_passwords").get();
  assert.equal(row.salt.length, 16);
  assert.equal(row.verifier.length, 64);
  assert.equal(row.recovery.length, 32);
  assert.ok(!JSON.stringify(row).includes(first.password));
  assert.ok(!JSON.stringify(row).includes(created.recovery));
  db.prepare("INSERT INTO sessions VALUES(?,?)").run(created.id, "test");
  const updated = await act("reset", { ...next, recovery: created.recovery });
  assert.equal(db.prepare("SELECT count(*) n FROM sessions").get().n, 0);
  assert.notEqual(updated.recovery, created.recovery);
  await assert.rejects(act("reset", { ...first, recovery: created.recovery }), {
    status: 401,
  });
  await assert.rejects(act("login", first), { status: 401 });
  const signed = await act("login", next);
  assert.equal(signed.id, created.id);
  assert.equal(signed.recovery, undefined);
  const owner = { name: first.username, id: created.id };
  await assert.rejects(
    act("change", { ...first, owner: owner.name, previous: "wrong" }, owner),
    { status: 401 },
  );
  await act(
    "change",
    { ...first, owner: owner.name, previous: next.password },
    owner,
  );
  await assert.rejects(act("reset", { ...next, recovery: updated.recovery }), {
    status: 401,
  });
  assert.equal((await act("login", first)).id, created.id);
});
test("password checks, username rules and server-side local mode restriction", async (t) => {
  const { act } = fixture(t);
  for (const form of [
    credentials("short"),
    { ...first, confirmation: "wrong" },
    { ...first, username: "one@two.com" },
    credentials("x".repeat(257)),
  ])
    await assert.rejects(act("register", form), { status: 422 });
  const disabled = fixture(t, false);
  await assert.rejects(disabled.act("register", first), { status: 404 });
});
test(
  "fresh installation supports private projects, server restarts and explicit sign-out without provider keys",
  { timeout: 30000 },
  async (t) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pf-passwords-"));
    const server = require("node:net").createServer().listen(0, "127.0.0.1");
    await once(server, "listening");
    const port = server.address().port;
    await new Promise((done) => server.close(done));
    const origin = "http://127.0.0.1:" + port;
    let token, child;
    const stop = async () => {
      if (child && child.exitCode === null && !child.signalCode) {
        const ended = once(child, "exit");
        child.kill();
        await ended;
      }
    };
    t.after(async () => {
      await stop();
      fs.rmSync(dir, { recursive: true, force: true });
    });
    async function launch(extra = {}) {
      const env = {
        ...process.env,
        PORT: String(port),
        LOCALAPPDATA: dir,
        USERPROFILE: dir,
        HOME: dir,
        NODE_ENV: "test",
        PF_OWNER_TOOLS: "0",
        PF_LOCAL_ACCOUNTS: "1",
        PF_OPEN_DASHBOARD: "0",
        PUBLIC_ORIGIN: "",
        GOOGLE_CLIENT_ID: "",
        GOOGLE_CLIENT_SECRET: "",
        RESEND_API_KEY: "",
        EMAIL_FROM: "",
        OPENAI_API_KEY: "",
        GEMINI_API_KEY: "",
        PF_AI_PROVIDER: "gemini",
        PADDLE_API_KEY: "",
        PADDLE_ENV: "sandbox",
        PADDLE_CLIENT_TOKEN: "",
        PADDLE_WEBHOOK_SECRET: "",
        ...extra,
      };
      child = spawn(
        process.execPath,
        [path.join(__dirname, "..", "server.cjs")],
        { env, stdio: ["ignore", "pipe", "pipe"] },
      );
      await Promise.race([
        once(child.stdout, "data"),
        once(child, "exit").then(() => {
          throw Error("startup failed");
        }),
      ]);
      token = (await (await fetch(origin)).text()).match(
        /name="local-ticket" content="([^"]+)"/,
      )[1];
    }
    const api = async (route, data, cookie = "", headers = {}) => {
      const r = await fetch(origin + "/api/" + route, {
        method: data ? "POST" : "GET",
        headers: {
          "Content-Type": "application/json",
          Origin: origin,
          "X-PromptForge-Token": token,
          Cookie: cookie,
          ...headers,
        },
        body: data ? JSON.stringify(data) : undefined,
      });
      const full = r.headers.get("set-cookie") || "";
      return {
        status: r.status,
        data: await r.json(),
        full,
        cookie: full.split(";")[0],
      };
    };
    await launch();
    const settings = (await api("settings")).data;
    assert.equal(settings.localReady, true);
    assert.equal(settings.emailReady, false);
    assert.equal(settings.googleReady, false);
    assert.equal(
      (
        await api("auth/register", first, "", {
          Origin: "https://thirdparty.example",
        })
      ).status,
      403,
    );
    const a = await api("auth/register", {
      ...first,
      plan: "Ultra",
      remember: true,
    });
    assert.equal(a.status, 200);
    assert.equal(a.data.account.plan, "Free");
    assert.match(a.full, /HttpOnly; SameSite=Strict; Max-Age=2592000/);
    const p = await api(
      "work",
      {
        kind: "project",
        studio: "game",
        prompt: "Climb the mountain",
        title: "Summit",
        owner: user,
      },
      a.cookie,
    );
    assert.equal(p.status, 200);
    const other = await api("auth/register", { ...next, username: "River" });
    assert.doesNotMatch(other.full, /Max-Age/);
    assert.equal(
      (await api("work?id=" + p.data.id, null, other.cookie)).status,
      404,
    );
    await stop();
    await launch();
    assert.equal((await api("settings", null, a.cookie)).data.name, user);
    assert.equal(
      (await api("work", null, a.cookie)).data[0].prompt,
      "Climb the mountain",
    );
    const again = await api("auth/login", { ...first, username: "FOREST" });
    assert.notEqual(again.cookie, a.cookie);
    assert.equal((await api("logout", {}, a.cookie)).status, 200);
    assert.equal((await api("work", null, a.cookie)).status, 401);
    assert.equal((await api("work", null, again.cookie)).status, 200);
    const newLogin = await api("auth/reset", {
      ...next,
      recovery: a.data.recovery,
    });
    assert.equal(newLogin.status, 200);
    assert.equal((await api("work", null, again.cookie)).status, 401);
    assert.equal(
      (await api("work", null, newLogin.cookie)).data[0].studio,
      "game",
    );
    await api("logout-all", {}, newLogin.cookie);
    assert.equal(
      (await api("settings", null, newLogin.cookie)).data.signedIn,
      false,
    );
    assert.equal(
      (await api("settings", null, other.cookie)).data.signedIn,
      true,
    );
    for (let i = 0; i < 8; i++)
      assert.equal(
        (await api("auth/login", { username: "Typer", password: "" })).status,
        422,
      );
    assert.equal(
      (await api("auth/login", { username: "Typer", password: "" })).status,
      429,
    );
    await stop();
    await launch({ PF_LOCAL_ACCOUNTS: "0" });
    assert.equal(
      (await api("settings", null, other.cookie)).data.signedIn,
      false,
    );
    assert.equal((await api("auth/login", first)).status, 404);
  },
);
