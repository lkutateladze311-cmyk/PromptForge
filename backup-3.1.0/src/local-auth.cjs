"use strict";
// Local-only usernames are independent from the verified mailbox and OAuth identities.
// No claim to a legacy name or mailbox ever signs someone into an existing account.
const {
  randomBytes,
  scrypt,
  timingSafeEqual,
  createHash,
} = require("node:crypto");
const derive = require("node:util").promisify(scrypt);
const cost = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const hash = (s) => createHash("sha256").update(s).digest();
const recovery = () => randomBytes(18).toString("hex").match(/.{6}/g).join("-");
const matches = (a, b) => a.length === b.length && timingSafeEqual(a, b);
function createLocalAuth(db, transaction, fail, enabled) {
  db.exec(`CREATE TABLE IF NOT EXISTS pf_passwords (
    account INTEGER PRIMARY KEY REFERENCES accounts(id),
    salt BLOB NOT NULL, verifier BLOB NOT NULL, recovery BLOB NOT NULL,
    version INTEGER NOT NULL DEFAULT 1
  )`);
  const read =
    db.prepare(`SELECT a.id, a.name, p.salt, p.verifier, p.recovery, p.version
    FROM accounts a JOIN pf_passwords p ON a.id=p.account WHERE a.name=? COLLATE NOCASE`);
  const isLocal = (id) =>
    !!db.prepare("SELECT 1 FROM pf_passwords WHERE account=?").get(id);
  let running = 0;
  const dummySalt = randomBytes(16);
  async function act(action, data, current, issue) {
    if (!enabled) fail(404, "Local accounts are unavailable here.");
    const owner = current();
    const updating = action === "change";
    if (updating) {
      if (!owner || !isLocal(owner.id) || owner.name !== data.owner)
        fail(401, "Sign in again to change your password.");
    } else if (owner) fail(409, "You are already signed in. Reload this page.");
    const name = updating
      ? owner.name
      : typeof data.username === "string"
        ? data.username.trim()
        : "";
    if (!/^[a-z0-9][a-z0-9_.-]{2,31}$/i.test(name))
      fail(
        422,
        "Use 3–32 letters, numbers, periods, dashes or underscores. Start with a letter or number.",
      );
    const password = data.password;
    if (typeof password !== "string" || !password || password.length > 256)
      fail(422, "Enter a password up to 256 characters long.");
    if (action !== "login") {
      if (Array.from(password.trim()).length < 15)
        fail(422, "Use at least 15 characters. Try a few unrelated words.");
      if (data.confirmation !== password)
        fail(422, "The passwords do not match.");
      if (updating && password === data.previous)
        fail(422, "Choose a different password.");
    }
    if (running >= 3) fail(429, "Please wait a few seconds and try again.");
    running++;
    try {
      const entry = read.get(name);
      if (action === "login" || updating) {
        const attempt = updating ? data.previous : password;
        if (typeof attempt !== "string" || attempt.length > 256)
          fail(422, "Enter your current password.");
        // Unknown names incur the same work as incorrect passwords.
        const proof = await derive(attempt, entry?.salt || dummySalt, 64, cost);
        if (!entry || !matches(proof, entry.verifier))
          fail(
            401,
            updating
              ? "Check your current password."
              : "Incorrect username or password. New here? Choose Create account.",
          );
      } else if (action === "reset") {
        const key =
          typeof data.recovery === "string"
            ? data.recovery.trim().toLowerCase()
            : "";
        if (!entry || !matches(hash(key), entry.recovery))
          fail(
            401,
            "Check your username and recovery key. Each key works once.",
          );
      } else if (action !== "register") fail(404, "Unknown account action.");

      const salt = randomBytes(16);
      const verifier =
        action === "login" ? null : await derive(password, salt, 64, cost);
      const key = verifier ? recovery() : undefined;
      return transaction(() => {
        // No async work inside this transaction. Recheck after expensive derivation.
        if (current()?.id !== owner?.id)
          fail(409, "Your session changed. Refresh the page and try again.");
        let id = entry?.id;
        if (action === "register") {
          if (
            db
              .prepare("SELECT 1 FROM accounts WHERE name=? COLLATE NOCASE")
              .get(name)
          )
            fail(
              409,
              "That username is taken. Sign in or choose a different one.",
            );
          id = db
            .prepare("INSERT INTO accounts(name,code_hash) VALUES (?,?)")
            .run(name, randomBytes(32).toString("hex")).lastInsertRowid;
          db.prepare(
            "INSERT INTO pf_passwords(account,salt,verifier,recovery) VALUES (?,?,?,?)",
          ).run(id, salt, verifier, hash(key));
        } else {
          const live = read.get(name);
          if (!live || live.id !== id || live.version !== entry.version)
            fail(409, "The password changed. Sign in again.");
          if (verifier) {
            db.prepare(
              "UPDATE pf_passwords SET salt=?, verifier=?, recovery=?, version=version+1 WHERE account=?",
            ).run(salt, verifier, hash(key), id);
            db.prepare("DELETE FROM sessions WHERE account=?").run(id);
          }
        }
        issue(id);
        return { id, recovery: key };
      });
    } finally {
      running--;
    }
  }
  async function confirm(owner, password) {
    if (!enabled || !owner || !isLocal(owner.id))
      fail(403, "Sign in to your local workspace first.");
    if (typeof password !== "string" || !password || password.length > 256)
      fail(422, "Enter your current password.");
    if (running >= 3) fail(429, "Wait a moment and try again.");
    running++;
    try {
      const entry = read.get(owner.name);
      const proof = await derive(password, entry.salt, 64, cost);
      if (
        !matches(proof, entry.verifier) ||
        read.get(owner.name)?.version !== entry.version
      )
        fail(401, "Check your current password.");
    } finally {
      running--;
    }
  }
  return { enabled, act, isLocal, confirm };
}
module.exports = { createLocalAuth };
