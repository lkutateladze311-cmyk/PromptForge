"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { DatabaseSync } = require("node:sqlite");
const { createIdentity } = require("../src/identity.cjs");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const env = { RESEND_API_KEY: "fixture", EMAIL_FROM: "test@example.org" };
const fail = (status, message) => {
  throw Object.assign(Error(message), { status });
};
const schema = `CREATE TABLE accounts(id INTEGER PRIMARY KEY,name TEXT UNIQUE,code_hash TEXT NOT NULL UNIQUE,plan TEXT DEFAULT 'Free',expires TEXT);
 CREATE TABLE sessions(token_hash TEXT PRIMARY KEY, account INTEGER, expires INTEGER);
 CREATE TABLE google_ids(subject TEXT PRIMARY KEY,account INTEGER UNIQUE);`;
function fixture(t, options = {}) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(schema);
  const transaction = (fn) => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const result = fn();
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  };
  const messages = [];
  const send = async (url, data) => {
    assert.equal(url, "https://api.resend.com/emails");
    messages.push(JSON.parse(data.body));
    return Response.json({ id: "delivery" });
  };
  let clock = Date.now();
  options.before?.(db);
  const build = () =>
    createIdentity(
      db,
      transaction,
      fail,
      options.env || env,
      options.send || send,
      () => clock,
    );
  const auth = build();
  const code = () => messages.at(-1).text.match(/[0-9]{8}/)[0];
  const verify = (token, value = code()) => auth.verify(token, value, () => {});
  const google = (info, id) => transaction(() => auth.google(info, id));
  return {
    auth,
    db,
    google,
    messages,
    code,
    verify,
    build,
    advance: (n) => (clock += n),
  };
}

test("email requires mailbox and browser proof, commits failures and consumes a valid challenge once", async (t) => {
  const { auth, db, code, verify, messages } = fixture(t);
  const token = await auth.start(" Person@Example.org ");
  const row = db.prepare("SELECT * FROM pf_challenge").get();
  assert.equal(messages[0].to[0], "person@example.org");
  assert.notEqual(row.handle, token);
  assert.notEqual(row.proof, code());
  assert.equal(db.prepare("SELECT count(*) AS n FROM accounts").get().n, 0);
  assert.throws(() => verify("different"), { status: 401 });
  assert.throws(() => verify(token, "invalid"), { status: 401 });
  assert.equal(
    db.prepare("SELECT attempts FROM pf_challenge").get().attempts,
    1,
  );
  const id = verify(token);
  assert.equal(auth.address(id), "person@example.org");
  assert.throws(() => verify(token), { status: 401 });
});
test("stops after five incorrect guesses and rejects expired or superseded codes", async (t) => {
  const { auth, advance, code, verify } = fixture(t);
  const address = "owner@example.org",
    token = await auth.start(address);
  for (let i = 0; i < 5; i++)
    assert.throws(
      () => verify(token, code() === "11111111" ? "22222222" : "11111111"),
      { status: 401 },
    );
  assert.throws(() => verify(token), { status: 401 });
  advance(60001);
  const old = await auth.start(address),
    oldCode = code();
  advance(60001);
  const fresh = await auth.start(address, old);
  assert.throws(() => verify(old, oldCode), { status: 401 });
  advance(600001);
  assert.throws(() => verify(fresh), { status: 401 });
});
test("concurrent email requests reserve one delivery and equivalent Gmail aliases use one account", async (t) => {
  const { auth, verify, messages, advance } = fixture(t);
  const requests = await Promise.allSettled([
    auth.start("hello.world+alias@gmail.com"),
    auth.start("helloworld@googlemail.com"),
  ]);
  assert.equal(messages.length, 1);
  assert.equal(requests[1].reason.status, 429);
  const id = verify(requests[0].value);
  advance(60001);
  assert.equal(verify(await auth.start("helloworld@gmail.com")), id);
});
test("no provider, malformed address or failed delivery never creates an account", async (t) => {
  const missing = fixture(t, { env: {} });
  await assert.rejects(missing.auth.start("a@example.org"), { status: 503 });
  const { db, auth } = fixture(t, {
    send: async () => new Response("", { status: 403 }),
  });
  await assert.rejects(auth.start("first@example.org,second@example.org"), {
    status: 422,
  });
  await assert.rejects(auth.start("first@example.org"), { status: 502 });
  assert.equal(db.prepare("SELECT count(*) AS n FROM pf_challenge").get().n, 0);
  assert.equal(db.prepare("SELECT count(*) AS n FROM accounts").get().n, 0);
});
test("Google registers directly, checks verification and stable subject, and never merges by email", async (t) => {
  const { auth, google, verify } = fixture(t);
  const info = {
    sub: "subject-1",
    email: "person@gmail.com",
    email_verified: true,
  };
  assert.throws(() => google({ ...info, email_verified: false }), {
    status: 403,
  });
  const id = google(info);
  assert.equal(auth.address(id), info.email);
  assert.equal(google({ ...info, email: "changed@gmail.com" }), id);
  assert.throws(() => google({ ...info, sub: "subject-2" }), { status: 409 });
  const user = verify(await auth.start("second@example.org"));
  assert.throws(() => google(info, user), { status: 409 });
  const other = { ...info, sub: "subject-2", email: "second@example.org" };
  assert.throws(() => google(other), { status: 409 });
  assert.throws(() => google({ ...other, email: "else@example.org" }, user), {
    status: 409,
  });
  assert.equal(google(other, user), user);
  assert.equal(google(other), user);
  const external = google({
    ...info,
    email: "external@example.org",
    sub: "subject-3",
  });
  assert.equal(auth.address(external), null);
});
test("upgrading invalidates old sessions once and preserves old owner, Google mapping and plan", async (t) => {
  const { auth, db, verify, google, build } = fixture(t, {
    before: (db) =>
      db.exec(`
    INSERT INTO accounts VALUES(44,'luka','old-secret','Business','2099-01-01');
    INSERT INTO sessions VALUES('old-session',44,9999999999999);
    INSERT INTO google_ids VALUES('legacy',44);`),
  });
  assert.equal(db.prepare("SELECT count(*) AS n FROM sessions").get().n, 0);
  assert.notEqual(
    db.prepare("SELECT code_hash FROM accounts").get().code_hash,
    "old-secret",
  );
  assert.equal(
    google({ sub: "legacy", email: "old@example.com", email_verified: true }),
    44,
  );
  auth.migrate(44, "luka@example.org");
  assert.equal(auth.address(44), null);
  assert.throws(() => auth.migrate(44, "someone@example.org"), { status: 409 });
  const id = verify(await auth.start("luka@example.org"));
  assert.equal(id, 44);
  assert.equal(
    db.prepare("SELECT plan FROM accounts WHERE id=?").get(id).plan,
    "Business",
  );
  db.exec("INSERT INTO sessions VALUES('new-session',44,9999999999999)");
  build();
  assert.equal(db.prepare("SELECT count(*) AS n FROM sessions").get().n, 1);
});
test("production launch requires HTTPS and configured sign-in methods", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pf-prod-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  function launch(origin) {
    return spawnSync(
      process.execPath,
      [path.join(__dirname, "..", "server.cjs")],
      {
        timeout: 3000,
        encoding: "utf8",
        env: {
          ...process.env,
          HOME: dir,
          USERPROFILE: dir,
          LOCALAPPDATA: dir,
          NODE_ENV: "production",
          PUBLIC_ORIGIN: origin,
          GOOGLE_CLIENT_ID: "",
          GOOGLE_CLIENT_SECRET: "",
          EMAIL_FROM: "",
          RESEND_API_KEY: "",
        },
      },
    );
  }
  const a = launch(""),
    b = launch("https://app.example.org");
  assert.equal(a.status, 1);
  assert.match(a.stderr, /HTTPS/);
  assert.equal(b.status, 1);
  assert.match(b.stderr, /Google and email/);
});

test("owner migration keeps an original project and plan, and an address cannot be reassigned", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pf-upgrade-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const profile = path.join(
    dir,
    ...(process.platform === "win32" ? [] : [".config"]),
    "PromptForge",
  );
  fs.mkdirSync(profile, { recursive: true });
  const file = path.join(profile, "accounts.sqlite"),
    old = new DatabaseSync(file);
  old.exec(schema);
  old.exec(`INSERT INTO accounts VALUES(1,'luka','old-1','Premium','2099-01-01'),(2,'other','old-2','Free',NULL);
     INSERT INTO sessions VALUES('prior-session',1,9999999999999);`);
  const project = require("../src/workspace.cjs")(old, fail).save(1, {
    prompt: "Keep my project",
    kind: "project",
    studio: "creative",
  });
  old.close();
  function call(...args) {
    return spawnSync(
      process.execPath,
      [path.join(__dirname, "..", "server.cjs"), ...args],
      {
        encoding: "utf8",
        env: {
          ...process.env,
          HOME: dir,
          USERPROFILE: dir,
          LOCALAPPDATA: dir,
          PORT: "5173",
          PUBLIC_ORIGIN: "",
          NODE_ENV: "test",
          PADDLE_ENV: "sandbox",
          PADDLE_PORTAL_URL: "",
          GOOGLE_CLIENT_ID: "",
          GOOGLE_CLIENT_SECRET: "",
        },
      },
    );
  }
  const migrate = call("migrate-email", "luka", "reader@example.org");
  assert.equal(migrate.status, 0, migrate.stderr);
  assert.equal(call("migrate-email", "other", "reader@example.org").status, 1);
  assert.equal(call("invite", "other").status, 1);
  assert.equal(call("rotate", "luka").status, 1);
  const db = new DatabaseSync(file);
  try {
    assert.equal(
      db
        .prepare("SELECT account FROM pf_email WHERE email=?")
        .get("reader@example.org").account,
      1,
    );
    assert.equal(
      db.prepare("SELECT plan FROM accounts WHERE id=1").get().plan,
      "Premium",
    );
    assert.equal(
      db
        .prepare("SELECT prompt FROM work_items WHERE id=? AND account=1")
        .get(project.id).prompt,
      "Keep my project",
    );
    assert.equal(db.prepare("SELECT count(*) AS n FROM sessions").get().n, 0);
  } finally {
    db.close();
  }
});

test("offline configuration check reveals no provider secrets", (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pf-check-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const value = "private-fixture-1234";
  const result = spawnSync(
    process.execPath,
    [path.join(__dirname, "..", "scripts", "preflight.cjs")],
    {
      encoding: "utf8",
      env: {
        ...process.env,
        HOME: dir,
        USERPROFILE: dir,
        LOCALAPPDATA: dir,
        PUBLIC_ORIGIN: "https://example.org",
        NODE_ENV: "production",
        PF_AI_PROVIDER: "gemini",
        GEMINI_API_KEY: value,
        RESEND_API_KEY: value,
        EMAIL_FROM: "sender@example.org",
        GOOGLE_CLIENT_ID: "fixture.apps.googleusercontent.com",
        GOOGLE_CLIENT_SECRET: value,
        PADDLE_ENV: "live",
        PADDLE_CLIENT_TOKEN: "live_" + value,
        PADDLE_WEBHOOK_SECRET: value,
        PADDLE_API_KEY: value,
        PADDLE_PORTAL_URL: "https://example.paddle.com/customer",
        PADDLE_PRICE_PREMIUM: "pri_one",
        PADDLE_PRICE_BUSINESS: "pri_two",
        PADDLE_PRICE_ULTRA: "pri_three",
        PADDLE_PRICE_ASTRA_ENTERPRISE: "pri_four",
      },
    },
  );
  assert.equal(result.status, 0);
  assert.equal((result.stdout + result.stderr).includes(value), false);
});

test(
  "public configuration sets HTTPS cookie protections and keeps owner keys private",
  { timeout: 12000 },
  async (t) => {
    const http = require("node:http"),
      net = require("node:net"),
      { once } = require("node:events"),
      { spawn } = require("node:child_process");
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pf-https-"));
    const reserve = net.createServer().listen(0, "127.0.0.1");
    await once(reserve, "listening");
    const port = reserve.address().port;
    await new Promise((resolve) => reserve.close(resolve));
    const mock = path.join(dir, "fixture.cjs"),
      secret = "private-test-credential";
    fs.writeFileSync(
      mock,
      `global.fetch=async (url,options)=>{
    if(url!=="https://api.resend.com/emails") throw Error("Unexpected provider");
    require("node:fs").writeFileSync(process.env.MOCK_DELIVERY,JSON.parse(options.body).text);
    return Response.json({id:"fixture"});
  };`,
    );
    const env = {
      ...process.env,
      HOME: dir,
      USERPROFILE: dir,
      LOCALAPPDATA: dir,
      PF_FREE_EMAIL_CONFIRMED: "1",
      MOCK_DELIVERY: path.join(dir, "inbox"),
      PUBLIC_ORIGIN: "https://studio.example.org",
      PORT: String(port),
      NODE_ENV: "production",
      TRUST_LOCAL_PROXY: "1",
      GOOGLE_CLIENT_ID: "demo.apps.googleusercontent.com",
      GOOGLE_CLIENT_SECRET: secret,
      EMAIL_FROM: "sender@example.org",
      RESEND_API_KEY: secret,
      PF_AI_PROVIDER: "gemini",
      GEMINI_API_KEY: secret,
      PADDLE_API_KEY: "",
      PADDLE_ENV: "sandbox",
      PADDLE_WEBHOOK_SECRET: "",
      PADDLE_CLIENT_TOKEN: "",
      PADDLE_PORTAL_URL: "",
    };
    const child = spawn(
      process.execPath,
      ["--require", mock, path.join(__dirname, "..", "server.cjs")],
      { env, stdio: ["ignore", "pipe", "pipe"] },
    );
    t.after(async () => {
      if (child.exitCode === null && !child.signalCode) {
        const ended = once(child, "exit");
        child.kill();
        await ended;
      }
      fs.rmSync(dir, { recursive: true, force: true });
    });
    await Promise.race([
      once(child.stdout, "data"),
      once(child, "exit").then(() => {
        throw Error("Server didn't start");
      }),
    ]);
    let ticket = "";
    function request(route, payload, cookie = "", host = "studio.example.org") {
      return new Promise((resolve, reject) => {
        const req = http.request(
          {
            hostname: "127.0.0.1",
            port,
            path: route,
            method: payload ? "POST" : "GET",
            headers: {
              Host: host,
              "Content-Type": "application/json",
              Origin: env.PUBLIC_ORIGIN,
              "X-PromptForge-Token": ticket,
              Cookie: cookie,
            },
          },
          (res) => {
            let text = "";
            res.setEncoding("utf8");
            res.on("data", (part) => (text += part));
            res.on("end", () =>
              resolve({ status: res.statusCode, headers: res.headers, text }),
            );
          },
        );
        req.on("error", reject);
        req.end(payload ? JSON.stringify(payload) : undefined);
      });
    }
    assert.equal(
      (await request("/", null, "", "other.example.org")).status,
      403,
    );
    const page = await request("/");
    assert.match(page.headers["strict-transport-security"], /max-age=/);
    assert.equal(page.headers["x-frame-options"], "DENY");
    ticket = page.text.match(/name="local-ticket" content="([^"]+)"/)[1];
    const start = await request("/api/email/start", {
      email: "test@example.org",
    });
    assert.equal(start.status, 200);
    const binding = start.headers["set-cookie"][0];
    assert.match(binding, /HttpOnly; SameSite=Strict; Max-Age=600; Secure/);
    const code = fs
      .readFileSync(env.MOCK_DELIVERY, "utf8")
      .match(/[0-9]{8}/)[0];
    const result = await request(
      "/api/email/verify",
      { code },
      binding.split(";")[0],
    );
    assert.equal(result.status, 200);
    assert.match(
      result.headers["set-cookie"][0],
      /^pf_session=.+HttpOnly; SameSite=Strict; Max-Age=604800; Secure/,
    );
    const catalog = await request(
      "/api/catalog",
      null,
      result.headers["set-cookie"][0].split(";")[0],
    );
    for (const output of [
      page,
      start,
      result,
      catalog,
      await request("/local-connection.js"),
      await request("/settings"),
    ])
      assert.equal(output.text.includes(secret), false);
  },
);

test("linking keeps the original account, delivers to the typed Gmail alias and requires the initiating session", async (t) => {
  const { auth, db, code, messages, verify, advance } = fixture(t);
  db.exec(
    "INSERT INTO accounts(id,name,code_hash) VALUES(41,'one','a'),(42,'two','b')",
  );
  const link = { id: 41, session: "initial" };
  const token = await auth.start("test.account+example@gmail.com", null, link);
  assert.deepEqual(messages[0].to, ["test.account+example@gmail.com"]);
  assert.ok(messages[0].html.includes(code()));
  const confirm = (who) => auth.verify(token, code(), () => {}, who);
  assert.throws(() => confirm(), { status: 409 });
  assert.throws(() => confirm({ ...link, session: "other" }), { status: 409 });
  assert.throws(() => confirm({ ...link, id: 42 }), { status: 409 });
  assert.equal(confirm(link), 41);
  assert.equal(auth.address(41), "testaccount@gmail.com");
  assert.equal(
    db.prepare("SELECT count(*) AS n FROM pf_mail_links").get().n,
    0,
  );
  advance(60001);
  await assert.rejects(
    auth.start("testaccount@gmail.com", null, { id: 42, session: "other" }),
    { status: 409 },
  );
  assert.equal(verify(await auth.start("testaccount@gmail.com")), 41);
  assert.equal(db.prepare("SELECT count(*) AS n FROM accounts").get().n, 2);
});
test("a local account can link Google once, with separately verified ownership for a third-party mailbox", async (t) => {
  const { auth, db, code, google } = fixture(t);
  db.exec(
    "INSERT INTO accounts(id,name,code_hash) VALUES(11,'one','a'),(12,'two','b')",
  );
  const account = {
    email_verified: true,
    email: "name@gmail.com",
    sub: "first",
  };
  assert.equal(auth.google(account, 11, true), 11);
  assert.equal(auth.address(11), account.email);
  assert.equal(google(account), 11);
  assert.throws(() => auth.google(account, 12, true), { status: 409 });
  const external = { ...account, email: "person@example.org", sub: "second" };
  assert.throws(() => auth.google(external, 12, true), { status: 409 });
  assert.equal(auth.address(12), null);
  const link = { id: 12, session: "login-session" };
  const token = await auth.start(external.email, null, link);
  auth.verify(token, code(), () => {}, link);
  assert.equal(auth.google(external, 12, true), 12);
  assert.equal(google(external), 12);
});
