// PromptForge local account server. Run with Node.js 24+ via npm start
"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");

const plans = require("./src/plans.json");
const billingModule = require("./src/billing.cjs");

const PUBLIC = path.join(__dirname, "dist", "promptforge");
const HOST = "127.0.0.1";
const PORT = Number(process.env.PORT || 5173);
if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535)
  throw Error("Use a port between 1 and 65535 in .env.");
const ORIGIN = new URL(
  process.env.PUBLIC_ORIGIN || "http://" + HOST + ":" + PORT,
).origin;
if (!ORIGIN.startsWith("https://") && ORIGIN !== "http://" + HOST + ":" + PORT)
  throw Error("Public origins must use HTTPS.");
const secure = ORIGIN.startsWith("https:");
const production = process.env.NODE_ENV === "production";
if (production && !secure)
  throw Error(
    "Set PUBLIC_ORIGIN to the external HTTPS address before production or live payments.",
  );
if (process.env.PUBLIC_ORIGIN && process.env.PUBLIC_ORIGIN !== ORIGIN)
  throw Error(
    "PUBLIC_ORIGIN must be the exact origin without a path or trailing slash.",
  );
function clientAddress(req) {
  // Only opt in behind a trusted loopback proxy that overwrites X-Real-IP.
  const ip = req.headers["x-real-ip"];
  return secure &&
    process.env.TRUST_LOCAL_PROXY === "1" &&
    require("node:net").isIP(ip)
    ? ip
    : req.socket.remoteAddress;
}
const profile = require("./src/profile.cjs");
const allowPair =
  !production &&
  !secure &&
  !process.env.PUBLIC_ORIGIN &&
  process.env.PF_OWNER_TOOLS !== "0";
const { configure } = require("./src/ai.cjs");
const ai = configure(process.env, allowPair ? profile : null);
const ownerKey = ai.key;
const keyReady = ai.ready;
const MODEL = ai.models[0].id;
const LIMITS = new Map(
  Object.entries(plans).map(([name, plan]) => [name, plan.limit]),
);
const digest = (value) =>
  crypto.createHash("sha256").update(value).digest("hex");
const newSecret = () => crypto.randomBytes(32).toString("base64url");
const assets = new Map([
  ["/index.html", "text/html"],
  ["/checkout.js", "text/javascript"],
  ["/theme.js", "text/javascript"],
  ["/ribbon.webp", "image/webp"],
  ["/finish.css", "text/css"],
  ["/mark.svg", "image/svg+xml"],
  ["/mark-violet.svg", "image/svg+xml"],
  ["/favicon.svg", "image/svg+xml"],
  ["/icons.svg", "image/svg+xml"],
  ["/spelling-engine.js", "text/javascript"],

  ...["dusk", "eclipse", "story0", "story1", "story2", "story3"].map((n) => [
    "/" + n + ".webp",
    "image/webp",
  ]),
]);
const spa = new Set([
  "/",
  "/dashboard",
  "/pricing",
  "/projects",
  "/history",
  "/templates",
  "/favorites",
  "/settings",
  "/studio",
  "/general.html",
]);
const dev = process.env.PF_WATCH === "1" && !secure && !production;
class PublicError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
function problem(status, message) {
  throw new PublicError(status, message);
}

async function body(req) {
  if (req.headers["content-type"]?.split(";")[0].trim() !== "application/json")
    problem(415, "Expected a JSON request.");
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 140000) problem(413, "This request is too large.");
    chunks.push(chunk);
  }
  let data;
  try {
    data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    problem(400, "Invalid JSON.");
  }
  if (!data || typeof data !== "object" || Array.isArray(data))
    problem(400, "Invalid request.");
  return data;
}

function start() {
  process.umask(0o077);
  fs.mkdirSync(profile, { recursive: true, mode: 0o700 });
  const filename = path.join(profile, "accounts.sqlite"),
    existing = fs.existsSync(filename);
  const db = new DatabaseSync(filename);
  if (
    existing &&
    !db.prepare("SELECT 1 FROM sqlite_master WHERE name='pf_jobs'").get()
  ) {
    const backup = path.join(profile, "before-v3-" + Date.now() + ".sqlite");
    db.prepare("VACUUM INTO ?").run(backup);
    console.warn("Created a private pre-upgrade SQLite backup.");
  }
  db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL COLLATE NOCASE UNIQUE,
      code_hash TEXT NOT NULL UNIQUE, plan TEXT NOT NULL DEFAULT 'Free', expires TEXT
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, account INTEGER NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS google_ids (subject TEXT PRIMARY KEY, account INTEGER UNIQUE NOT NULL REFERENCES accounts(id));
    CREATE TABLE IF NOT EXISTS generations (
      account INTEGER NOT NULL REFERENCES accounts(id), id TEXT NOT NULL, fingerprint TEXT NOT NULL,
      period TEXT NOT NULL, started INTEGER NOT NULL, status TEXT NOT NULL, model TEXT NOT NULL,
      result TEXT, input_tokens INTEGER, output_tokens INTEGER, PRIMARY KEY(account,id)
    );
    CREATE INDEX IF NOT EXISTS monthly_usage ON generations(account,period,status);`);
  const billing = billingModule.createBilling(db, problem);
  const documents = require("./src/workspace.cjs")(db, problem);
  db.exec(
    "CREATE TABLE IF NOT EXISTS router_prefs(account INTEGER PRIMARY KEY,prefs TEXT NOT NULL)",
  );
  if (
    !db
      .prepare("PRAGMA table_info(generations)")
      .all()
      .some((c) => c.name === "estimated_cost_usd")
  )
    db.exec("ALTER TABLE generations ADD COLUMN estimated_cost_usd REAL");
  const bursts = new Map();
  function throttle(key, max) {
    const now = Date.now(),
      slot = bursts.get(key);
    if (!slot || slot.until <= now) {
      bursts.set(key, { count: 1, until: now + 60000 });
      return;
    }
    if (++slot.count > max)
      problem(429, "Too many attempts. Try again in a minute.");
  }
  function readPrefs(account) {
    const saved = db
      .prepare("SELECT prefs FROM router_prefs WHERE account=?")
      .get(account.id);
    const prefs = JSON.parse(saved?.prefs || "{}");
    const allowed = router
      .permitted(balance(account).plan)
      .map((model) => model.id);
    if (!balance(account).features.manual || !allowed.includes(prefs.manual))
      prefs.manual = "";
    if (!balance(account).features.manual || !allowed.includes(prefs.preferred))
      prefs.preferred = "";
    return prefs;
  }
  const accountsById = (id) =>
    db.prepare("SELECT * FROM accounts WHERE id=?").get(id);
  function transaction(work) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const value = work();
      db.exec("COMMIT");
      return value;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  const googlePath = path.join(profile, "google-client.json");
  function googleClient(data) {
    const client = data?.web;
    if (
      typeof client?.client_id !== "string" ||
      !client.client_id.endsWith(".apps.googleusercontent.com") ||
      typeof client.client_secret !== "string" ||
      !client.client_secret
    )
      throw Error("Select the Google Web application client JSON.");
    return client;
  }
  if (process.argv[2] === "google-setup") {
    const client = googleClient(
      JSON.parse(fs.readFileSync(process.argv[3], "utf8")),
    );
    if (!client.redirect_uris?.includes(ORIGIN + "/auth/google/callback"))
      throw Error(
        "Add " +
          ORIGIN +
          "/auth/google/callback as a redirect URI, then download the client JSON again.",
      );
    const temp = googlePath + "." + newSecret() + ".tmp";
    fs.writeFileSync(
      temp,
      JSON.stringify({
        web: {
          client_id: client.client_id,
          client_secret: client.client_secret,
        },
      }),
      { mode: 0o600, flag: "wx" },
    );
    fs.renameSync(temp, googlePath);
    console.log("Google configured. Restart PromptForge.");
    db.close();
    return;
  }
  const signInConfig = require("./src/signin-config.cjs")(
    profile,
    ORIGIN,
    allowPair,
    problem,
  );
  function loadGoogle() {
    if (signInConfig.googleMismatch()) return null;
    if (signInConfig.google())
      return googleClient({ web: signInConfig.google() });
    return process.env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_SECRET
      ? googleClient({
          web: {
            client_id: process.env.GOOGLE_CLIENT_ID,
            client_secret: process.env.GOOGLE_CLIENT_SECRET,
          },
        })
      : fs.existsSync(googlePath)
        ? googleClient(JSON.parse(fs.readFileSync(googlePath, "utf8")))
        : null;
  }
  function readGoogle() {
    try {
      return loadGoogle();
    } catch {
      if (production || secure)
        throw Error("Invalid Google web client settings.");
      console.warn(
        "Google sign-in disabled. Check the client ID and secret in your private settings.",
      );
    }
  }
  let google = readGoogle();
  if (
    production &&
    !process.argv[2] &&
    (!google ||
      !process.env.RESEND_API_KEY?.trim() ||
      !process.env.EMAIL_FROM?.includes("@"))
  )
    throw Error(
      "Configure Google and email sign-in before starting production. See README.md.",
    );
  function readIdentity() {
    return require("./src/identity.cjs").createIdentity(
      db,
      transaction,
      problem,
      signInConfig.emailEnv(),
      async (...args) => {
        if (!signInConfig.allowEmail())
          problem(
            403,
            "Email delivery is paused until the owner verifies free sending. Use a local account.",
          );
        const now = Date.now();
        if (
          router.one(
            "SELECT count(*) n FROM pf_mail WHERE at>?",
            now - 86400000,
          ).n >= 20
        )
          problem(429, "Daily email allowance reached.");
        router.run("INSERT INTO pf_mail VALUES(?)", now);
        return fetch(...args);
      },
    );
  }
  let identity = readIdentity();
  if (production && !process.argv[2] && !identity.ready)
    throw Error("Check email credentials before starting production.");
  const localAuth = require("./src/local-auth.cjs").createLocalAuth(
    db,
    transaction,
    problem,
    !secure &&
      !production &&
      !process.env.PUBLIC_ORIGIN &&
      process.env.PF_LOCAL_ACCOUNTS !== "0",
  );
  const flows = new Map();
  async function confirmLocalLink(req, account, data) {
    throttle("confirm-link:" + account.id, 6);
    if (data.owner !== account.name)
      problem(409, "The account changed. Reopen Settings.");
    await localAuth.confirm(account, data.password);
    if (current(req)?.id !== account.id) problem(401, "Please sign in again.");
  }
  async function startGoogle(req, res, data) {
    throttle("google:" + clientAddress(req), 30);
    if (flows.size >= 3000) problem(429, "Please try again later.");
    if (!google) problem(503, "The owner must configure Google sign-in.");
    const account = current(req);
    if (data.link !== Boolean(account))
      problem(409, "Your session changed. Reopen settings.");
    if (account && localAuth.isLocal(account.id))
      await confirmLocalLink(req, account, data);
    const state = newSecret(),
      browser = newSecret(),
      verifier = newSecret();
    const old = req.headers.cookie?.match(
      /(?:^|;\s*)pf_google=([\w-]{43})(?:;|$)/,
    )?.[1];
    if (old) flows.delete(digest(old));
    flows.set(digest(browser), {
      state,
      verifier,
      account: account?.id,
      local: !!account && localAuth.isLocal(account.id),
      client: google,
      session: sessionHash(req),
      expires: Date.now() + 300000,
    });
    res.setHeader(
      "Set-Cookie",
      "pf_google=" +
        browser +
        "; Path=/; HttpOnly; SameSite=Lax; Max-Age=300" +
        (ORIGIN.startsWith("https:") ? "; Secure" : ""),
    );
    const query = new URLSearchParams({
      client_id: google.client_id,
      redirect_uri: ORIGIN + "/auth/google/callback",
      response_type: "code",
      scope: "openid email",
      prompt: "select_account",
      state,
      code_challenge: crypto
        .createHash("sha256")
        .update(verifier)
        .digest("base64url"),
      code_challenge_method: "S256",
    });
    return { url: "https://accounts.google.com/o/oauth2/v2/auth?" + query };
  }
  async function finishGoogle(req, res, url) {
    const browser =
      req.headers.cookie?.match(
        /(?:^|;\s*)pf_google=([\w-]{43})(?:;|$)/,
      )?.[1] || "";
    const handle = digest(browser),
      flow = flows.get(handle);
    if (
      !google ||
      !flow ||
      flow.expires <= Date.now() ||
      flow.state !== url.searchParams.get("state")
    )
      problem(
        403,
        "Google sign-in expired. Return to PromptForge and try again.",
      );
    flows.delete(handle);
    const code = url.searchParams.get("code");
    if (!code && url.searchParams.get("error") === "access_denied")
      problem(
        403,
        "Google access was declined. Check the Google Auth Platform audience and test users, then choose an eligible account.",
      );
    if (!code)
      problem(400, "Sign-in canceled. Return to PromptForge to try again.");
    async function provider(url, options) {
      const reply = await fetch(url, {
        ...options,
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      });
      if (!reply.ok && url === "https://oauth2.googleapis.com/token") {
        let reason;
        try {
          reason = (await reply.json()).error;
        } catch {}
        if (reason === "invalid_client")
          problem(
            502,
            "Google rejected the client credentials. Import the latest Web application JSON in Sign-in setup.",
          );
        if (reason === "redirect_uri_mismatch")
          problem(
            400,
            "Register exactly " +
              ORIGIN +
              "/auth/google/callback in Google Auth Platform, then import the updated Web client JSON.",
          );
        if (reason === "invalid_grant")
          problem(
            400,
            "This Google authorization expired or was already used. Start Google sign-in again.",
          );
      }
      if (!reply.ok)
        problem(
          502,
          "Google could not complete sign-in. Check the web client settings and try again.",
        );
      return reply.json();
    }
    const grant = await provider("https://oauth2.googleapis.com/token", {
      method: "POST",
      body: new URLSearchParams({
        client_id: google.client_id,
        client_secret: google.client_secret,
        code,
        code_verifier: flow.verifier,
        grant_type: "authorization_code",
        redirect_uri: ORIGIN + "/auth/google/callback",
      }),
    });
    if (typeof grant.access_token !== "string" || !grant.access_token)
      problem(502, "Google did not issue an access token.");
    const info = await provider(
      "https://openidconnect.googleapis.com/v1/userinfo",
      { headers: { Authorization: "Bearer " + grant.access_token } },
    );
    const session = newSecret();
    transaction(() => {
      if (flow.expires <= Date.now() || flow.client !== google)
        problem(403, "Sign-in expired. Try again.");
      if (flow.account) {
        const live = db
          .prepare(
            "SELECT account FROM sessions WHERE token_hash=? AND expires>?",
          )
          .get(flow.session, Date.now());
        if (live?.account !== flow.account)
          problem(401, "Please sign in again before linking Google.");
      }
      const account = identity.google(info, flow.account, flow.local);
      db.prepare("DELETE FROM sessions WHERE token_hash=?").run(flow.session);
      issueSession(account, session);
    });
    cookie(res, session, 7 * 86400);
    res.appendHeader(
      "Set-Cookie",
      "pf_google=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" +
        (secure ? "; Secure" : ""),
    );
    const nonce = newSecret();
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; script-src 'nonce-" +
        nonce +
        "'; frame-ancestors 'none'",
    );
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    const destination = flow.account ? "/settings" : "/dashboard";
    res.end(
      "<title>PromptForge sign-in</title><p>Signed in. <a href='" +
        destination +
        "'>Continue to PromptForge</a></p><script nonce='" +
        nonce +
        "'>try{new BroadcastChannel('pf-accounts').postMessage('refresh')}catch{}location.replace('" +
        destination +
        "')</script>",
    );
  }

  const [command, name, plan, end] = process.argv.slice(2);
  if (command) {
    try {
      if (command === "help") {
        console.log(
          'migrate-email NAME EMAIL | plan NAME "PLAN" YYYY-MM-DD | plan NAME Free',
        );
        return;
      }
      if (command !== "migrate-email" && command !== "plan")
        throw Error("Unknown command. Run node server.cjs help.");
      if (!/^[a-z0-9][a-z0-9_.-]{0,63}$/i.test(name || ""))
        throw Error(
          "Use an account name with 1 to 64 letters, digits, dots, dashes or underscores.",
        );
      const account = db
        .prepare("SELECT id FROM accounts WHERE name=?")
        .get(name);
      if (command === "migrate-email") {
        if (!account)
          throw Error(
            "Account not found. Check the previous name and Windows profile.",
          );
        identity.migrate(account.id, plan);
        console.log(
          "Address assigned. Select Sign in and verify this email in PromptForge.",
        );
        return;
      }
      if (!account || !LIMITS.has(plan))
        throw Error("Check the account name and plan spelling.");
      let expiry = null;
      if (plan !== "Free") {
        const date = new Date(end + "T00:00:00.000Z");
        if (
          !/^\d{4}-\d{2}-\d{2}$/.test(end || "") ||
          !Number.isFinite(+date) ||
          date.toISOString().slice(0, 10) !== end ||
          +date <= Date.now()
        )
          throw Error(
            "Enter the future date the paid plan ends (exclusive, UTC).",
          );
        expiry = end;
      }
      db.prepare("UPDATE accounts SET plan=?,expires=? WHERE id=?").run(
        plan,
        expiry,
        account.id,
      );
      console.log(
        "Updated " +
          name +
          " to " +
          plan +
          (expiry ? " until " + expiry + " at 00:00 UTC." : "."),
      );
    } finally {
      db.close();
    }
    return;
  }
  const previewDirectory = path.join(PUBLIC, "previews");
  const previewFiles = new Set(
    fs
      .readdirSync(previewDirectory)
      .filter((name) => /^[a-zA-Z0-9]+-[a-f0-9]{12}\.webp$/.test(name))
      .map((name) => "/previews/" + name),
  );
  for (const name of assets.keys()) {
    if (!fs.existsSync(path.join(PUBLIC, name.slice(1))))
      throw Error(
        "Missing public asset " + name.slice(1) + ". Extract the entire ZIP.",
      );
  }
  const ticket = newSecret();
  const router = require("./src/platform.cjs").platform(
    db,
    billing,
    transaction,
    ai,
    allowPair,
    documents,
  );
  let pairCode;
  function rotateCode() {
    pairCode = crypto.randomBytes(6).toString("hex");
    console.log(
      "Private owner code (Settings > Owner dashboard): " +
        pairCode +
        "   Keep private.",
    );
  }

  const dictionary = fs.readFileSync(path.join(PUBLIC, "english.txt"));
  const compressedDictionary = require("node:zlib").gzipSync(dictionary);

  function sessionHash(req) {
    const token = /(?:^|;\s*)pf_session=([a-zA-Z0-9_-]{43})(?:;|$)/.exec(
      req.headers.cookie || "",
    )?.[1];
    return token ? digest(token) : "";
  }
  function current(req) {
    const user = db
      .prepare(
        "SELECT a.* FROM accounts a JOIN sessions s ON s.account=a.id WHERE s.token_hash=? AND s.expires>?",
      )
      .get(sessionHash(req), Date.now());
    if (user && !localAuth.enabled && localAuth.isLocal(user.id))
      return undefined;
    return router.identify(user, sessionHash(req));
  }
  function balance(account) {
    return router.context(account);
  }
  function cleanup() {
    const now = Date.now();
    identity.clean();
    router.purge();
    for (const [key, slot] of bursts) if (slot.until <= now) bursts.delete(key);
    for (const [key, flow] of flows) if (flow.expires <= now) flows.delete(key);
    db.prepare(
      "UPDATE generations SET status='unknown' WHERE status='pending' AND started<?",
    ).run(now - 120000);
    db.prepare(
      "UPDATE generations SET result=NULL WHERE result IS NOT NULL AND started<?",
    ).run(now - 30 * 86400000);
    db.prepare("DELETE FROM sessions WHERE expires<=?").run(now);
  }
  cleanup();
  const housekeeping = setInterval(cleanup, 60000);
  housekeeping.unref();
  function publicSettings(account) {
    if (!account)
      return {
        ...router.info(null),
        signedIn: false,
        localReady: localAuth.enabled,
        emailReady: identity.ready && signInConfig.allowEmail(),
        emailTest: identity.testSender,
        googleReady: Boolean(google),
        model: MODEL,
        aiProvider: ai.name,
      };
    const quota = balance(account),
      models = router.permitted(quota.plan).map((m) => m.id),
      prefs = readPrefs(account);
    const activeModel =
      prefs.manual || (models.length === 1 ? models[0] : "Automatic");
    return {
      emailReady: identity.ready && signInConfig.allowEmail(),
      emailTest: identity.testSender,
      googleReady: Boolean(google),
      googleLinked: Boolean(
        db.prepare("SELECT 1 FROM google_ids WHERE account=?").get(account.id),
      ),
      signedIn: true,
      localReady: localAuth.enabled,
      localAccount: localAuth.isLocal(account.id),
      name: account.name,
      email: identity.address(account.id),
      ...router.settings(account),
      aiProvider: ai.name,
      model: activeModel,
      models,
      prefs,
      ...quota,
    };
  }
  function cookie(res, value, seconds) {
    res.setHeader(
      "Set-Cookie",
      "pf_session=" +
        value +
        "; Path=/; HttpOnly; SameSite=Strict" +
        (seconds === null ? "" : "; Max-Age=" + seconds) +
        (ORIGIN.startsWith("https:") ? "; Secure" : ""),
    );
  }
  function issueSession(id, secret, seconds = 7 * 86400) {
    if (router.access(id).blocked)
      problem(403, "Account suspended. Contact the owner.");
    if (!localAuth.enabled && localAuth.isLocal(id))
      problem(
        403,
        "This private profile is only available on the original local installation.",
      );
    db.prepare(
      "INSERT INTO sessions(token_hash,account,expires) VALUES(?,?,?)",
    ).run(digest(secret), id, Date.now() + seconds * 1000);
  }
  async function passwordAuth(req, res, action) {
    const ip = clientAddress(req);
    throttle("password:" + ip, 30);
    const data = await body(req);
    const label =
      typeof data.username === "string"
        ? data.username.trim().toLowerCase()
        : "";
    throttle(
      "local:" + action + ":" + digest(label || String(current(req)?.id)),
      8,
    );
    const secret = newSecret();
    const remember = data.remember === true;
    const seconds = remember ? 30 * 86400 : 12 * 3600;
    const { id, recovery } = await localAuth.act(
      action,
      data,
      () => current(req),
      (account) => {
        db.prepare("DELETE FROM sessions WHERE token_hash=?").run(
          sessionHash(req),
        );
        issueSession(account, secret, seconds);
      },
    );
    cookie(res, secret, remember ? seconds : null);
    return { account: publicSettings(accountsById(id)), recovery };
  }
  function mailToken(req) {
    return (
      /(?:^|;\s*)pf_mail=([a-zA-Z0-9_-]{43})(?:;|$)/.exec(
        req.headers.cookie || "",
      )?.[1] || ""
    );
  }
  function mailCookie(res, token) {
    res.appendHeader(
      "Set-Cookie",
      "pf_mail=" +
        token +
        "; Path=/api/email; HttpOnly; SameSite=Strict; Max-Age=" +
        (token ? 600 : 0) +
        (secure ? "; Secure" : ""),
    );
  }
  async function emailAuth(req, res, route) {
    const start = route.endsWith("/start");
    throttle("email:" + route + ":" + clientAddress(req), start ? 12 : 45);
    const data = await body(req);
    const account = current(req);
    if (account && !data.link)
      problem(409, "You are already signed in. Refresh this page.");
    if (
      data.link &&
      (!account ||
        account.name !== data.owner ||
        !localAuth.isLocal(account.id))
    )
      problem(401, "Return to your original account to link email.");
    const link = account
      ? { id: account.id, session: sessionHash(req) }
      : undefined;
    const browser = mailToken(req);
    if (start) {
      if (link) await confirmLocalLink(req, account, data);
      if (identity.ready && !signInConfig.allowEmail())
        problem(
          403,
          "Email sending is paused. Confirm your free sender in Settings → Sign-in setup → Email codes.",
        );
      const service = identity;
      const token = await service.start(data.email, browser, link);
      if (service !== identity)
        problem(409, "Email settings changed. Request a new code.");
      mailCookie(res, token);
      return { sent: true };
    }
    if (!identity.ready) problem(503, "Email sign-in is unavailable.");
    const secret = newSecret();
    const id = identity.verify(
      browser,
      data.code,
      (id) => {
        if (link)
          db.prepare("DELETE FROM sessions WHERE token_hash=?").run(
            link.session,
          );
        issueSession(id, secret);
      },
      link,
    );
    cookie(res, secret, 7 * 86400);
    mailCookie(res, "");
    return publicSettings(accountsById(id));
  }

  const server = http.createServer(
    { headersTimeout: 15000, requestTimeout: 30000 },
    async (req, res) => {
      const json = (status, data) => {
        res.writeHead(status, {
          "Content-Type": "application/json; charset=utf-8",
        });
        res.end(JSON.stringify(data));
      };
      if (secure)
        res.setHeader("Strict-Transport-Security", "max-age=31536000");
      res.setHeader(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=()",
      );
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("X-Frame-Options", "DENY");
      res.setHeader("Referrer-Policy", "no-referrer");
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
      );
      try {
        if (
          !secure &&
          req.headers.host === "localhost:" + PORT &&
          req.method === "GET" &&
          req.url === "/"
        ) {
          res.writeHead(302, { Location: ORIGIN + "/" });
          return res.end();
        }
        if (req.headers.host !== new URL(ORIGIN).host)
          problem(403, "Open the local address printed in the terminal.");
        const url = new URL(req.url, ORIGIN);
        if (url.origin !== ORIGIN) problem(403, "Invalid origin.");
        const route = url.pathname;
        if (route === "/webhooks/paddle" && req.method === "POST") {
          const chunks = [];
          let total = 0;
          for await (const c of req) {
            total += c.length;
            if (total > 1024 * 1024) problem(413, "Event too large.");
            chunks.push(c);
          }
          await billing.webhook(
            Buffer.concat(chunks),
            req.headers["paddle-signature"],
          );
          return json(200, { received: true });
        }
        if (route === "/checkout" && req.method === "GET") {
          const b = billing.info(null);
          if (!b.clientToken) problem(403, "Checkout is disabled.");
          res.setHeader(
            "Content-Security-Policy",
            "default-src 'self'; script-src 'self' https://cdn.paddle.com; frame-src https://*.paddle.com; connect-src 'self' https://*.paddle.com https://*.paddle.io; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://*.paddle.com; frame-ancestors 'none'; base-uri 'none'",
          );
          res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
          return res.end(
            `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Checkout · PromptForge</title><meta name="pf-client" content="${/^[a-zA-Z0-9_]+$/.test(b.clientToken) ? b.clientToken : ""}"><meta name="pf-mode" content="${b.mode}"><link rel="stylesheet" href="/finish.css"><main class="pf-check"><h1>Subscription checkout</h1><p role="status">Opening secure checkout…</p><a href="/pricing">Return to plans</a></main><script src="https://cdn.paddle.com/paddle/v2/paddle.js"></script><script src="/checkout.js"></script></html>`,
          );
        }
        if (route === "/auth/google/callback" && req.method === "GET") {
          try {
            return await finishGoogle(req, res, url);
          } catch (error) {
            const msg =
              error instanceof PublicError
                ? error.message
                : "Could not reach Google. Please try again.";
            res.writeHead(error instanceof PublicError ? error.status : 502, {
              "Content-Type": "text/html; charset=utf-8",
            });
            return res.end(
              '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Google sign-in · PromptForge</title><link rel="stylesheet" href="/finish.css"><body class="pf-return"><main><img src="/mark.svg" alt="PromptForge" width="42"><h1>Google sign-in</h1><p>' +
                msg.replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
                '</p><a href="/?signin=1">Return to sign in</a> <a href="/settings">Open Settings</a></main></body></html>',
            );
          }
        }
        if (route.startsWith("/api/")) {
          if (req.method === "POST" && req.headers.origin !== ORIGIN)
            problem(403, "Open PromptForge in the original browser tab.");
          if (req.headers["x-promptforge-token"] !== ticket)
            return json(403, {
              code: "STALE_PAGE",
              error: "Reload the local PromptForge page.",
            });
          if (
            allowPair &&
            route === "/api/signin-config" &&
            req.method === "POST"
          ) {
            throttle("signin-config", 10);
            const data = await body(req);
            signInConfig.update(data);
            if (data.provider === "google") {
              flows.clear();
              google = readGoogle();
            } else {
              db.exec("DELETE FROM pf_challenge");
              identity = readIdentity();
            }
            return json(200, { saved: true });
          }
          if (
            allowPair &&
            route === "/api/admin/unlock" &&
            req.method === "POST"
          ) {
            throttle("owner", 6);
            const data = await body(req);
            if (!pairCode || data.code !== pairCode)
              problem(403, "Check the private owner code in the terminal.");
            router.unlock(current(req), sessionHash(req));
            rotateCode();
            return json(200, { ok: true });
          }
          if (
            ["/api/templates", "/api/plans"].includes(route) &&
            req.method === "GET"
          ) {
            return json(
              200,
              route === "/api/templates"
                ? router.catalog[router.info(current(req)).plan]
                : plans,
            );
          }
          if (
            /^\/api\/(admin\/|ai\/|workspaces$|preferences$|privacy$|usage$|versions$|credits$|assets$|subscription$|improve$)/.test(
              route,
            )
          ) {
            const u = current(req);
            if (!u) problem(401, "Sign in first.");
            throttle(
              (route.startsWith("/api/ai/status") ? "status" : route) +
                ":" +
                u.id,
              route === "/api/improve" ? 20 : 180,
            );
            const d = req.method === "POST" ? await body(req) : undefined;
            if (current(req)?.id !== u.id) problem(403, "Session changed.");
            return json(
              200,
              await router.handle(
                route.slice(5),
                current(req),
                sessionHash(req),
                d,
                url,
                () => current(req),
              ),
            );
          }
          if (route === "/api/catalog" && req.method === "GET") {
            const user = current(req);
            if (user)
              router.run(
                "INSERT OR REPLACE INTO pf_activity30 VALUES(?,?)",
                user.id,
                Date.now(),
              );
            return json(200, {
              templates: router.catalog[router.info(user).plan],
              device: allowPair
                ? {
                    enabled: !!user?.admin,
                    configured: user?.admin && keyReady,
                    setup: {
                      ...signInConfig.info(),
                      googleMismatch: signInConfig.googleMismatch(),
                      emailPaused: identity.ready && !signInConfig.allowEmail(),
                      emailEnabledByEnv:
                        process.env.PF_FREE_EMAIL_CONFIRMED === "1",
                    },
                  }
                : null,
              plans: Object.entries(plans).map(([name, p]) => ({
                name,
                ...p,
                models: router.permitted(name).map((m) => m.id),
              })),
              billing: billing.info(
                user?.id,
                url.searchParams.get("transaction"),
              ),
              account: publicSettings(user),
            });
          }
          if (
            [
              "/api/purchase",
              "/api/billing/manage",
              "/api/work",
              "/api/remove",
              "/api/router",
            ].includes(route)
          ) {
            const user = current(req);
            if (!user)
              problem(401, "Sign in to your PromptForge account first.");
            if (
              req.method === "GET" &&
              url.searchParams.has("owner") &&
              url.searchParams.get("owner") !== user.name
            )
              problem(409, "Your account changed. Reload this page.");
            if (
              route === "/api/work" &&
              req.method === "GET" &&
              url.searchParams.has("id")
            ) {
              const row = db
                .prepare(
                  "SELECT id,kind,studio,title,prompt,folder,updated FROM work_items WHERE id=? AND account=?",
                )
                .get(url.searchParams.get("id"), user.id);
              if (!row) problem(404, "Record unavailable.");
              return json(200, row);
            }
            if (route === "/api/work" && req.method === "GET")
              return json(
                200,
                documents
                  .list(
                    user.id,
                    url.searchParams.get("kind") === "history"
                      ? "history"
                      : "project",
                  )
                  .slice(
                    0,
                    url.searchParams.get("kind") === "history"
                      ? balance(user).features.history
                      : undefined,
                  ),
              );
            if (req.method !== "POST") problem(405, "Method unavailable.");
            throttle(route + ":" + user.id, route === "/api/purchase" ? 8 : 90);
            const data = await body(req);
            if (current(req)?.id !== user.id)
              problem(401, "Please sign in again.");
            if (data.owner !== undefined && data.owner !== user.name)
              problem(
                409,
                "Your account changed. Reopen the page before saving.",
              );
            if (route === "/api/billing/manage")
              return json(200, await billing.manage(user.id, data.action));
            if (route === "/api/purchase")
              return json(200, await billing.checkout(user.id, data.plan));
            if (route === "/api/work")
              return json(200, router.save(user, data));
            if (route === "/api/remove")
              return json(200, router.remove(user, data));
            const allowed = router
              .permitted(balance(user).plan)
              .map((m) => m.id);
            if (
              !balance(user).features.manual &&
              (data.manual || data.preferred)
            )
              problem(403, "Manual routing requires Business or higher.");
            if (
              (data.manual && !allowed.includes(data.manual)) ||
              (data.preferred && !allowed.includes(data.preferred))
            )
              problem(403, "Model unavailable on this plan.");
            if (
              !["Balanced", "Fastest", "Lowest Cost", "Best Quality"].includes(
                data.optimization,
              )
            )
              problem(422, "Choose an optimization.");
            db.prepare("INSERT OR REPLACE INTO router_prefs VALUES(?,?)").run(
              user.id,
              JSON.stringify({
                manual: data.manual || "",
                preferred: data.preferred || "",
                optimization: data.optimization,
              }),
            );
            return json(200, { saved: true });
          }
          if (route === "/api/settings" && req.method === "GET")
            return json(200, publicSettings(current(req)));
          if (
            req.method === "POST" &&
            /^\/api\/auth\/(login|register|reset|change)$/.test(route)
          )
            return json(
              200,
              await passwordAuth(req, res, route.split("/").pop()),
            );
          if (route === "/api/google/start" && req.method === "POST")
            return json(200, await startGoogle(req, res, await body(req)));
          if (
            ["/api/email/start", "/api/email/verify"].includes(route) &&
            req.method === "POST"
          )
            return json(200, await emailAuth(req, res, route));
          if (
            ["/api/logout", "/api/logout-all"].includes(route) &&
            req.method === "POST"
          ) {
            const data = await body(req);
            const user = current(req);
            if (data.owner && user && user.name !== data.owner)
              problem(409, "Your account changed. Reload this page.");
            if (route === "/api/logout-all" && user)
              db.prepare("DELETE FROM sessions WHERE account=?").run(user.id);
            else
              db.prepare("DELETE FROM sessions WHERE token_hash=?").run(
                sessionHash(req),
              );
            const handle = req.headers.cookie?.match(
              /(?:^|;\s*)pf_google=([\w-]{43})(?:;|$)/,
            )?.[1];
            if (handle) flows.delete(digest(handle));
            cookie(res, "", 0);
            return json(200, publicSettings(null));
          }
          problem(404, "Unknown API route.");
        }
        if (req.method !== "GET" && req.method !== "HEAD")
          problem(405, "Method unavailable.");
        if (dev && route === "/__revision")
          return json(
            200,
            fs.statSync(path.join(PUBLIC, "index.html")).mtimeMs,
          );
        if (route === "/english.txt") {
          const gzip = /(?:^|,)[ ]*gzip[ ]*(?:,|$)/i.test(
            req.headers["accept-encoding"] || "",
          );
          const payload = gzip ? compressedDictionary : dictionary;
          if (gzip) res.setHeader("Content-Encoding", "gzip");
          res.writeHead(200, {
            "Content-Type": "text/plain; charset=utf-8",
            "Content-Length": payload.length,
            "Cache-Control": "private, max-age=86400",
            Vary: "Accept-Encoding",
          });
          return res.end(req.method === "HEAD" ? undefined : payload);
        }
        if (previewFiles.has(route)) {
          const file = path.join(PUBLIC, route.slice(1));
          const size = fs.statSync(file).size;
          res.writeHead(200, {
            "Content-Type": "image/webp",
            "Content-Length": size,
            "Cache-Control": "public, max-age=31536000, immutable",
          });
          if (req.method === "HEAD") return res.end();
          const stream = fs.createReadStream(file);
          stream.on("error", () => res.destroy());
          res.on("close", () => stream.destroy());
          return stream.pipe(res);
        }
        const name = spa.has(route) ? "/index.html" : route;
        const kind = name.match(
          /^\/assets\/[a-zA-Z0-9_.-]+\.(css|js|woff2)$/,
        )?.[1];
        const mime =
          assets.get(name) ||
          { css: "text/css", js: "text/javascript", woff2: "font/woff2" }[kind];
        if (!mime) problem(404, "File unavailable.");
        const target = path.join(PUBLIC, name.slice(1));
        if (!fs.existsSync(target)) problem(404, "Asset unavailable.");
        let file = fs.readFileSync(target);
        if (name === "/index.html") {
          file = file
            .toString("utf8")
            .replace(
              "</head>",
              '<meta name="local-ticket" content="' +
                ticket +
                '">' +
                (dev
                  ? '<meta name="watch" content="' +
                    fs.statSync(target).mtimeMs +
                    '">'
                  : "") +
                "</head>",
            );
        }
        if (kind && !dev)
          res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        res.writeHead(200, {
          "Content-Type":
            mime + (mime.startsWith("text/") ? "; charset=utf-8" : ""),
        });
        res.end(req.method === "HEAD" ? undefined : file);
      } catch (error) {
        const known = error instanceof PublicError || error.safe === true;
        const status = known ? error.status : 500;
        json(status, {
          success: false,
          code: error.safe ? error.code : "PF_" + status,
          retryable: error.retry ?? (status === 429 || status >= 500),
          ...(error.safe ? { model: error.model, retryAt: error.retryAt } : {}),
          creditsCharged: 0,
          error: known
            ? error.message
            : "Local server error. Check available disk space and restart.",
        });
      }
    },
  );
  server.on("error", (error) => {
    console.error(
      error.code === "EADDRINUSE"
        ? "Port " +
            PORT +
            " is in use. Stop the previous server with Ctrl+C, then reopen Start PromptForge."
        : "Could not start the local server.",
    );
    db.close();
    process.exitCode = 1;
  });
  server.listen(PORT, HOST, () => {
    db.exec(
      "UPDATE pf_jobs SET state='interrupted' WHERE state='pending';UPDATE pf_calls SET state='interrupted' WHERE state='active'",
    );

    const keyStatus = keyReady
      ? "configured"
      : ownerKey
        ? "invalid key format. Check " + ai.variable + "."
        : "missing. Local prompt editing is available.";
    console.log(
      "PromptForge is running at " +
        ORIGIN +
        "\nAI Provider: Google Gemini | Free only | Paid AI: Disabled | Router: Enabled\nDatabase: Connected | Billing: " +
        billing.info(null).mode +
        " | Gemini paused pending owner confirmation\nOwner AI key: " +
        keyStatus +
        " (" +
        ai.name +
        " / " +
        "Hydrogen + Helium" +
        ")" +
        "\nPress Ctrl+C to stop.",
    );
    if (allowPair) rotateCode();
    signInConfig.rotate();
    console.log(
      "Local username and password: " + (localAuth.enabled ? "ready" : "off"),
    );
    console.log(
      "Email: " +
        (identity.ready
          ? signInConfig.allowEmail()
            ? "configured"
            : "paused pending free sender confirmation"
          : "off") +
        " | Google: " +
        (google ? "configured" : "off") +
        " | v3.6.2 React",
    );
    if (
      !secure &&
      db
        .prepare(
          "SELECT 1 FROM pf_legacy WHERE account NOT IN (SELECT account FROM google_ids) LIMIT 1",
        )
        .get()
    )
      console.log(
        "Old accounts detected. Run Migrate old account.cmd before registering your email.",
      );
    if (allowPair && (!identity.ready || !signInConfig.allowEmail() || !google))
      console.log(
        "Open Settings > Sign-in setup to enable Google and email codes.",
      );
    if (
      process.platform === "win32" &&
      process.env.PF_OPEN_DASHBOARD === "1" &&
      !process.env.PUBLIC_ORIGIN
    ) {
      const { spawn } = require("node:child_process");
      const browser = spawn(
        path.join(process.env.SystemRoot, "explorer.exe"),
        [ORIGIN],
        {
          detached: true,
          stdio: "ignore",
        },
      );
      browser.on("error", () =>
        console.log("Open " + ORIGIN + " in your browser."),
      );
      browser.unref();
    }
  });
}

if (require.main === module) {
  try {
    start();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
