"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict"),
  os = require("node:os"),
  path = require("node:path"),
  fs = require("node:fs"),
  net = require("node:net"),
  crypto = require("node:crypto");
const { spawn, execFileSync } = require("node:child_process");
const { once } = require("node:events");
test(
  "application routes, authentication, account work, disabled AI and verified sandbox checkout",
  { timeout: 35000 },
  async (t) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pf-test-")),
      portServer = net.createServer().listen(0, "127.0.0.1");
    await once(portServer, "listening");
    const port = portServer.address().port;
    await new Promise((r) => portServer.close(r));
    const root = path.join(__dirname, ".."),
      server = path.join(root, "server.cjs"),
      origin = "http://127.0.0.1:" + port;
    const mock = path.join(dir, "providers.cjs");
    fs.writeFileSync(
      mock,
      `global.fetch=async(url,options={})=>{
 if(url==="https://api.resend.com/emails"){
   const body=JSON.parse(options.body);
   if(options.headers.Authorization!=="Bearer fixture" || !body.to[0]) throw Error("Invalid email configuration");
   require("node:fs").writeFileSync(process.env.MOCK_MAIL,body.text);
   return Response.json({id:"email-id"});
 }
 if(url.includes("paddle.com/prices/"))return Response.json({data:{unit_price:{amount:"599",currency_code:"USD"},billing_cycle:{interval:"month",frequency:1},status:"active"}});
 if(url.includes("paddle.com/transactions"))return Response.json({data:{id:"txn_fixture123",status:"draft"}});
 if(url.includes("paddle.com/subscriptions"))return Response.json({data:{id:"sub_fixture",status:"active"}});
 if(url.includes("googleapis.com/token"))return Response.json({access_token:"fake"});
 if(url.includes("googleapis.com/v1/userinfo"))return Response.json({sub:"fixture-person",email:"reader@example.com",email_verified:true});
 throw Error("Unexpected request");
 };`,
    );
    const env = {
      ...process.env,
      NODE_ENV: "test",
      GOOGLE_CLIENT_ID: "",
      GOOGLE_CLIENT_SECRET: "",
      EMAIL_FROM: "test@example.com",
      RESEND_API_KEY: "fixture",
      MOCK_MAIL: path.join(dir, "message.txt"),
      HOME: dir,
      USERPROFILE: dir,
      LOCALAPPDATA: dir,
      PORT: String(port),
      PUBLIC_ORIGIN: origin,
      PF_FREE_EMAIL_CONFIRMED: "1",
      BILLING_MODE: "sandbox",
      PF_AI_PROVIDER: "gemini",
      OPENAI_API_KEY: "sk-fixture-only-12345",
      PADDLE_ENV: "sandbox",
      PADDLE_API_KEY: "test",
      PADDLE_CLIENT_TOKEN: "test_client",
      PADDLE_WEBHOOK_SECRET: "fixture",
      PADDLE_PRICE_PREMIUM: "pri_fixture",
      PADDLE_PRICE_BUSINESS: "",
      PADDLE_PRICE_ULTRA: "",
      PADDLE_PRICE_ASTRA_ENTERPRISE: "",
      PADDLE_PORTAL_URL: "",
    };
    const cli = (...args) =>
      execFileSync(process.execPath, [server, ...args], {
        env,
        encoding: "utf8",
      })
        .trim()
        .split("\n")
        .at(-1);

    const google = path.join(dir, "google.json");
    fs.writeFileSync(
      google,
      JSON.stringify({
        web: {
          client_id: "fixture.apps.googleusercontent.com",
          client_secret: "fixture",
          redirect_uris: [origin + "/auth/google/callback"],
        },
      }),
    );
    cli("google-setup", google);
    const start = async () => {
      const child = spawn(process.execPath, ["--require", mock, server], {
        env,
        stdio: ["ignore", "pipe", "pipe"],
      });
      const initial = await Promise.race([
        once(child.stdout, "data").then(([s]) => s.toString()),
        once(child, "exit").then(() => {
          throw Error("Server startup failed");
        }),
      ]);
      assert.match(initial, /running/);
      return child;
    };
    let child = await start();
    t.after(async () => {
      if (child.exitCode === null && child.signalCode === null) {
        const done = once(child, "exit");
        child.kill();
        await done;
      }
      fs.rmSync(dir, { recursive: true, force: true });
    });
    let ticket,
      cookie = "";
    async function load() {
      const page = await fetch(origin);
      ticket = (await page.text()).match(
        /name="local-ticket" content="([^"]+)"/,
      )[1];
    }
    await load();
    async function api(route, payload, opts = {}) {
      const r = await fetch(origin + "/api/" + route, {
        method: payload ? "POST" : "GET",
        headers: {
          "Content-Type": "application/json",
          Origin: origin,
          "X-PromptForge-Token": ticket,
          Cookie: cookie,
          ...opts,
        },
        body: payload ? JSON.stringify(payload) : undefined,
      });
      return {
        status: r.status,
        data: await r.json(),
        cookie: r.headers.get("set-cookie")?.split(";")[0],
      };
    }
    for (const endpoint of [
      "/mark.svg",
      "/mark-violet.svg",
      "/theme.js",

      "/spelling-engine.js",
      "/templates",
      "/favorites",
      "/studio",
      "/dusk.webp",
      "/dashboard",
      "/pricing",
      "/projects",
      "/history",
      "/settings",
      "/index.html",
      "/general.html?studio=video",
      "/checkout",
      "/checkout.js",
      "/finish.css",
    ])
      assert.equal((await fetch(origin + endpoint)).status, 200, endpoint);
    for (const endpoint of [
      "/collections.js",
      "/.env",
      "/server.cjs",
      "/public/server.cjs",
      "/accounts.sqlite",
      "/src/identity.cjs",
      "/src/models.json",
    ])
      assert.equal((await fetch(origin + endpoint)).status, 404);
    assert.equal((await api("work")).status, 401);
    assert.equal((await api("login", { code: "a".repeat(43) })).status, 404);
    const email = "reader@example.com";
    assert.equal(
      (await api("email/start", { email }, { Origin: "https://other.invalid" }))
        .status,
      403,
    );
    assert.equal(
      (await api("email/start", { email }, { "X-PromptForge-Token": "bad" }))
        .status,
      403,
    );
    assert.equal((await api("email/start", { email: "invalid" })).status, 422);
    const mail = await api("email/start", { email });
    assert.deepEqual(mail.data, { sent: true });
    assert.equal((await api("email/start", { email })).status, 429);
    const code = fs.readFileSync(env.MOCK_MAIL, "utf8").match(/[0-9]{8}/)[0];
    assert.equal((await api("email/verify", { code })).status, 401);
    cookie = mail.cookie;
    const verified = await api("email/verify", { code, plan: "Ultra" });
    assert.equal(verified.status, 200);
    assert.equal(verified.data.email, email);
    assert.equal(verified.data.plan, "Free");
    assert.equal((await api("email/verify", { code })).status, 401);
    cookie = verified.cookie;
    assert.equal((await api("email/start", { email })).status, 409);
    assert.equal((await api("google/start", { link: false })).status, 409);
    const flow = await api("google/start", { link: true }),
      state = new URL(flow.data.url).searchParams.get("state");
    assert.equal(
      new URL(flow.data.url).searchParams.get("scope"),
      "openid email",
    );
    assert.equal(
      (
        await fetch(
          origin + "/auth/google/callback?code=fixture&state=" + state,
        )
      ).status,
      403,
    );
    assert.equal(
      (
        await fetch(origin + "/auth/google/callback?code=fixture&state=bad", {
          headers: { Cookie: flow.cookie },
        })
      ).status,
      403,
    );
    const googleResult = await fetch(
      origin + "/auth/google/callback?code=fixture&state=" + state,
      { headers: { Cookie: cookie + "; " + flow.cookie } },
    );
    assert.equal(googleResult.status, 200);
    cookie = googleResult.headers
      .get("set-cookie")
      .match(/pf_session=[A-Za-z0-9_-]+/)[0];
    assert.equal((await api("settings")).data.googleLinked, true);
    assert.equal(
      (await api("settings", null, { Cookie: verified.cookie })).data.signedIn,
      false,
    );
    assert.equal(
      (
        await fetch(
          origin + "/auth/google/callback?code=fixture&state=" + state,
          { headers: { Cookie: flow.cookie } },
        )
      ).status,
      403,
    );
    assert.equal(
      (await api("router", { manual: "Terra", optimization: "Balanced" }))
        .status,
      403,
    );
    assert.equal(
      (
        await api("router", {
          manual: "",
          preferred: "",
          optimization: "Balanced",
        })
      ).status,
      200,
    );
    assert.equal((await api("catalog")).data.device, null);
    assert.equal((await api("device", { code: "unavailable" })).status, 404);
    const project = {
      kind: "project",
      studio: "creative",
      prompt: "Original",
      title: "Study",
      folder: "Photos",
    };
    const saved = (await api("work", project)).data;
    await api("work", {
      ...project,
      id: saved.id,
      prompt: "Revised",
      title: "New name",
    });
    assert.equal((await api("work?id=" + saved.id)).data.prompt, "Revised");
    const req = (d) => ({
      id: crypto.randomUUID(),
      prompt: d,
      studio: "creative",
      direction: "Lighting",
    });
    assert.equal((await api("improve", req("Image"))).status, 503);
    assert.equal((await api("settings")).data.remaining, 15);
    assert.equal((await api("work?kind=history")).data.length, 0);
    assert.equal(
      (await api("purchase", { plan: "Premium" })).data.transaction,
      "txn_fixture123",
    );
    const raw = JSON.stringify({
      event_id: "evt_fixture",
      event_type: "transaction.completed",
      occurred_at: new Date().toISOString(),
      data: {
        id: "txn_fixture123",
        status: "completed",
        subscription_id: "sub_fixture",
        items: [{ quantity: 1, price: { id: "pri_fixture" } }],
        billing_period: {
          ends_at: new Date(Date.now() + 86400000).toISOString(),
        },
      },
    });
    const ts = Math.floor(Date.now() / 1000),
      sig =
        "ts=" +
        ts +
        ";h1=" +
        crypto
          .createHmac("sha256", "fixture")
          .update(ts + ":" + raw)
          .digest("hex");
    const hook = (header) =>
      fetch(origin + "/webhooks/paddle", {
        method: "POST",
        headers: { "paddle-signature": header },
        body: raw,
      });
    assert.equal((await hook("invalid")).status, 401);
    assert.equal((await api("settings")).data.plan, "Free");
    assert.equal((await hook(sig)).status, 200);
    assert.equal((await api("catalog")).data.account.plan, "Premium");
    const stopped = once(child, "exit");
    child.kill();
    await stopped;
    child = await start();
    await load();
    assert.equal((await api("settings")).data.remaining, 100);
    assert.equal((await api("work?id=" + saved.id)).data.title, "New name");
    await api("remove", { id: saved.id });
    await api("remove", { kind: "history" });
    assert.equal((await api("work?kind=history")).data.length, 0);
    await api("logout", {});
    assert.equal((await api("work")).status, 401);
    cookie = "";
    const again = await api("google/start", { link: false });
    const callback = await fetch(
      origin +
        "/auth/google/callback?code=fixture&state=" +
        new URL(again.data.url).searchParams.get("state"),
      { headers: { Cookie: again.cookie } },
    );
    assert.equal(callback.status, 200);
    cookie = callback.headers.get("set-cookie").split(";")[0];
    assert.equal((await api("settings")).data.plan, "Premium");
    const second = await api(
      "email/start",
      { email: "other@example.com" },
      { Cookie: "" },
    );
    const otherCode = fs
      .readFileSync(env.MOCK_MAIL, "utf8")
      .match(/[0-9]{8}/)[0];
    const other = await api(
      "email/verify",
      { code: otherCode },
      { Cookie: second.cookie },
    );
    assert.equal(other.data.plan, "Free");
    assert.notEqual(other.data.name, verified.data.name);
    const isolated = await api("work", project);
    assert.equal(
      (await api("work?id=" + isolated.data.id, null, { Cookie: other.cookie }))
        .status,
      404,
    );
    await api("logout-all", {});
    assert.equal((await api("work")).status, 401);
    assert.equal(
      (await api("settings", null, { Cookie: other.cookie })).data.signedIn,
      true,
    );
  },
);
