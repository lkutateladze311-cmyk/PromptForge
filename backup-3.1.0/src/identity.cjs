"use strict";
const crypto = require("node:crypto");
const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");
const random = () => crypto.randomBytes(32).toString("base64url");
const lifetime = 10 * 60_000;

function createIdentity(
  db,
  transaction,
  fail,
  env = process.env,
  send = fetch,
  now = Date.now,
) {
  const key = env.RESEND_API_KEY?.trim(),
    sender = env.EMAIL_FROM?.trim();
  const ready = Boolean(
    key &&
    /^[!-~]+$/.test(key) &&
    sender?.includes("@") &&
    !/[\r\n]/.test(sender),
  );
  transaction(() => {
    db.exec(`
      CREATE TABLE IF NOT EXISTS pf_migrations (name TEXT PRIMARY KEY);
      CREATE TABLE IF NOT EXISTS pf_legacy (account INTEGER PRIMARY KEY REFERENCES accounts(id));
      CREATE TABLE IF NOT EXISTS pf_email (
        email TEXT PRIMARY KEY, account INTEGER NOT NULL UNIQUE REFERENCES accounts(id), verified INTEGER
      );
      CREATE TABLE IF NOT EXISTS pf_challenge (
        handle TEXT PRIMARY KEY, email TEXT NOT NULL, proof TEXT NOT NULL, expires INTEGER NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS pf_mail_links (
        handle TEXT PRIMARY KEY REFERENCES pf_challenge(handle) ON DELETE CASCADE,
        account INTEGER NOT NULL REFERENCES accounts(id), session TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS pf_challenge_expiry ON pf_challenge(expires);
      CREATE TABLE IF NOT EXISTS pf_deliveries (recipient TEXT NOT NULL, sent INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS pf_recent ON pf_deliveries(sent);
    `);
    if (
      db
        .prepare(
          "INSERT OR IGNORE INTO pf_migrations VALUES('email-google-v1')",
        )
        .run().changes
    ) {
      // Revoke sessions and invitation credentials once. Keep existing owner IDs and all records.
      db.exec(`INSERT INTO pf_legacy SELECT id FROM accounts;
        UPDATE accounts SET code_hash=hex(randomblob(32));
        DELETE FROM sessions;`);
    }
  });
  function normalize(value) {
    const email = typeof value === "string" ? value.trim().toLowerCase() : "";
    if (
      email.length > 254 ||
      !/^[a-z0-9_+.!#$%&'*\/=?^{}|~-]{1,64}@[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63})+$/.test(
        email,
      ) ||
      email.startsWith(".") ||
      email.includes("..") ||
      email.includes(".@") ||
      email
        .split("@")[1]
        .split(".")
        .some((part) => part.startsWith("-") || part.endsWith("-"))
    )
      fail(422, "Enter a valid email address.");
    const [local, domain] = email.split("@");
    if (domain === "gmail.com" || domain === "googlemail.com") {
      const mailbox = local.split("+")[0].replaceAll(".", "");
      if (!mailbox) fail(422, "Enter a valid email address.");
      return mailbox + "@gmail.com";
    }
    return email;
  }
  const byEmail = (email) =>
    db.prepare("SELECT * FROM pf_email WHERE email=?").get(email);
  const forUser = (id) =>
    db.prepare("SELECT * FROM pf_email WHERE account=?").get(id);
  const address = (id) => {
    const record = forUser(id);
    return record?.verified ? record.email : null;
  };
  function createMember() {
    // The random placeholder keeps the v1.2 SQLite schema compatible. It is never read for authentication.
    return db
      .prepare("INSERT INTO accounts(name,code_hash) VALUES(?,?)")
      .run("member-" + crypto.randomBytes(8).toString("hex"), hash(random()))
      .lastInsertRowid;
  }
  function migrate(id, value) {
    const email = normalize(value);
    transaction(() => {
      if (
        !db.prepare("SELECT 1 FROM pf_legacy WHERE account=?").get(id) ||
        forUser(id)
      )
        fail(409, "Only an older account without an email can be migrated.");
      if (byEmail(email))
        fail(
          409,
          "This email already belongs to another account. No changes made.",
        );
      db.prepare("INSERT INTO pf_email VALUES(?,?,NULL)").run(email, id);
      db.prepare("DELETE FROM pf_challenge WHERE email=?").run(email);
      db.prepare("DELETE FROM sessions WHERE account=?").run(id);
      db.prepare("DELETE FROM pf_legacy WHERE account=?").run(id);
    });
  }
  function clean() {
    db.prepare("DELETE FROM pf_challenge WHERE expires<=?").run(now());
    db.prepare("DELETE FROM pf_deliveries WHERE sent<=?").run(now() - 3600000);
  }
  async function start(value, previous, link) {
    if (!ready)
      fail(503, "Email sign-in is unavailable. Contact the site owner.");
    const email = normalize(value);
    // Keep the exact mailbox for delivery (including dots and plus tags).
    // Only the internal identity and request counters use the canonical form.
    const recipientAddress = value.trim().toLowerCase();
    if (link && (forUser(link.id) || byEmail(email)))
      fail(
        409,
        "This address or account already has a sign-in method for email. Existing workspaces cannot be merged.",
      );
    const token = random(),
      handle = hash(token);
    const code = String(crypto.randomInt(100000000)).padStart(8, "0");
    const proof = hash(token + ":" + code);
    transaction(() => {
      clean();
      const recipient = hash(email);
      const recent = db
        .prepare(
          "SELECT count(*) AS n,max(sent) AS last FROM pf_deliveries WHERE recipient=?",
        )
        .get(recipient);
      if (recent.n >= 6 || (recent.n && recent.last > now() - 60000))
        fail(
          429,
          "Please wait before requesting another email. Check your inbox and spam folder.",
        );
      if (
        db
          .prepare("SELECT count(*) AS n FROM pf_deliveries WHERE sent>?")
          .get(now() - 60000).n >= 60
      )
        fail(429, "Please try again in a minute.");
      db.prepare("INSERT INTO pf_deliveries VALUES(?,?)").run(recipient, now());
      db.prepare(
        "INSERT INTO pf_challenge(handle,email,proof,expires) VALUES(?,?,?,?)",
      ).run(handle, email, proof, now() + lifetime);
      if (link)
        db.prepare("INSERT INTO pf_mail_links VALUES (?,?,?)").run(
          handle,
          link.id,
          link.session,
        );
    });
    let status;
    try {
      const response = await send("https://api.resend.com/emails", {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(12000),
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: sender,
          to: [recipientAddress],
          subject: link
            ? "Link your email to PromptForge"
            : "Your PromptForge sign-in code",
          html: `<div style="background:#f2f0fb;padding:28px 12px;font:16px/1.6 Arial;color:#25243b"><div style="margin:auto;max-width:440px;background:white;border-radius:18px;padding:32px"><strong style="font-size:18px;color:#6a41c9">PromptForge</strong><h2 style="font-size:24px;margin:22px 0 8px">${link ? "Confirm your email" : "Your sign-in code"}</h2>Enter this code in the browser where you requested it. It expires in 10 minutes.<div style="background:#f3efff;text-align:center;font:bold 28px monospace;letter-spacing:4px;color:#5134a2;padding:19px 4px;border-radius:10px;margin:22px 0">${code}</div><p style="font-size:13px;color:#63647b">Keep this code private. If you didn’t request it, ignore this message.</p></div></div>`,
          text:
            "Your PromptForge code is " +
            code +
            ".\n\nEnter this code in the browser where you requested it. It expires in 10 minutes. Never share it with anyone. If you didn't request it, ignore this message.",
        }),
      });
      status = response.status;
      if (!response.ok || !(await response.json()).id) throw Error();
    } catch {
      db.prepare("DELETE FROM pf_challenge WHERE handle=?").run(handle);
      if (status === 403 && sender.toLowerCase().includes("@resend.dev"))
        fail(
          502,
          "Resend test mode delivers only to your Resend account email. Enter that exact address, or configure a verified sender domain.",
        );
      if (status === 401 || status === 403)
        fail(
          502,
          "Resend declined the message. Check the sending key, its permissions and the verified sender domain.",
        );
      if (status === 429)
        fail(
          429,
          "Email delivery is rate limited. Wait a minute before requesting a new code.",
        );
      fail(
        502,
        "We couldn't send a code. Check the address and try again in a minute.",
      );
    }
    if (previous)
      db.prepare("DELETE FROM pf_challenge WHERE handle=?").run(hash(previous));
    return token;
  }
  function verify(token, code, issueSession, link) {
    const handle = hash(token);
    const id = transaction(() => {
      const row = db
        .prepare("SELECT * FROM pf_challenge WHERE handle=?")
        .get(handle);
      if (!row || row.expires <= now()) return null;
      const binding = db
        .prepare("SELECT * FROM pf_mail_links WHERE handle=?")
        .get(handle);
      if (binding?.account !== link?.id || binding?.session !== link?.session)
        fail(
          409,
          "This code belongs to another sign-in session. Request a new code.",
        );
      if (
        typeof code !== "string" ||
        !/^\d{8}$/.test(code) ||
        !crypto.timingSafeEqual(
          Buffer.from(row.proof, "hex"),
          Buffer.from(hash(token + ":" + code), "hex"),
        )
      ) {
        if (row.attempts >= 4)
          db.prepare("DELETE FROM pf_challenge WHERE handle=?").run(handle);
        else
          db.prepare(
            "UPDATE pf_challenge SET attempts=attempts+1 WHERE handle=?",
          ).run(handle);
        return null; // commit the failed attempt before returning the error
      }
      const existing = byEmail(row.email);
      if (link && (existing || forUser(link.id)))
        fail(
          409,
          "That email is already linked. Separate workspaces cannot be merged.",
        );
      const account = link?.id || existing?.account || createMember();
      if (!existing)
        db.prepare("INSERT INTO pf_email VALUES(?,?,?)").run(
          row.email,
          account,
          now(),
        );
      else if (!existing.verified)
        db.prepare("UPDATE pf_email SET verified=? WHERE account=?").run(
          now(),
          account,
        );
      db.prepare("DELETE FROM pf_challenge WHERE email=?").run(row.email);
      issueSession(account);
      return account;
    });
    if (!id)
      fail(
        401,
        "Incorrect or expired code. Use the latest code in this browser or request a new one.",
      );
    return id;
  }
  // Called inside the transaction that rotates the session. The stable Google sub identifies the user.
  function google(info, linkTo, allowFirstMailbox = false) {
    if (
      !info ||
      typeof info.sub !== "string" ||
      !info.sub ||
      info.sub.length > 255 ||
      info.email_verified !== true
    )
      fail(403, "Choose a Google account with a verified email address.");
    const email = normalize(info.email);
    const linked = db
      .prepare("SELECT account FROM google_ids WHERE subject=?")
      .get(info.sub);
    if (linked) {
      if (linkTo && linkTo !== linked.account)
        fail(409, "This Google account is already connected.");
      return linked.account;
    }
    if (linkTo) {
      if (allowFirstMailbox && !forUser(linkTo)) {
        if (byEmail(email))
          fail(
            409,
            "This address belongs to another workspace. Sign in with the original method.",
          );
        if (
          !email.endsWith("@gmail.com") &&
          !(typeof info.hd === "string" && info.hd.length)
        )
          fail(
            409,
            "Verify this email in Settings first, then connect your Google account.",
          );
        db.prepare("INSERT INTO pf_email VALUES(?,?,?)").run(
          email,
          linkTo,
          now(),
        );
      }
      if (address(linkTo) !== email)
        fail(
          409,
          "Choose the Google account with the same email as your PromptForge account.",
        );
      if (db.prepare("SELECT 1 FROM google_ids WHERE account=?").get(linkTo))
        fail(409, "This account already has a Google connection.");
    } else if (byEmail(email)) {
      fail(
        409,
        "Sign in by email first. In Settings, select Link Google to connect this Google identity.",
      );
    }
    const account = linkTo || createMember();
    db.prepare("INSERT INTO google_ids(subject,account) VALUES(?,?)").run(
      info.sub,
      account,
    );
    // An external address on a Google account is not proof of current mailbox control.
    if (
      !linkTo &&
      (email.endsWith("@gmail.com") ||
        (typeof info.hd === "string" && info.hd.length > 0))
    ) {
      db.prepare("INSERT INTO pf_email VALUES(?,?,?)").run(
        email,
        account,
        now(),
      );
    }
    return account;
  }
  return {
    ready,
    start,
    verify,
    migrate,
    google,
    address,
    clean,
    testSender: ready && sender.toLowerCase().includes("@resend.dev"),
  };
}
module.exports = { createIdentity };
