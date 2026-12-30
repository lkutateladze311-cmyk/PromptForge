"use strict";
const crypto = require("node:crypto");
const plans = require("./plans.json");
const { error, H, E } = require("./router.cjs");
const enterprise = "Astra Enterprise";
const now = () => new Date().toISOString();
const digest = (value) =>
  crypto.createHash("sha256").update(value).digest("hex");
function str(v, max = 250, needed = false) {
  if (
    (v != null && typeof v !== "string") ||
    (v || "").length > max ||
    (needed && !v?.trim())
  )
    throw error(422, "Check missing or oversized fields.", "FIELD_INVALID");
  return (v || "").trim();
}
function number(v, max, min = 0) {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw error(422, "Check the requested amount.", "INVALID_NUMBER");
  return v;
}
function deny() {
  throw error(403, "You do not have access to this action.", "ACCESS_DENIED");
}
function init(db, billing, transaction, previewOwner = () => false) {
  const run = (sql, ...args) => db.prepare(sql).run(...args),
    one = (sql, ...args) => db.prepare(sql).get(...args),
    all = (sql, ...args) => db.prepare(sql).all(...args);
  db.exec(`BEGIN IMMEDIATE;
 CREATE TABLE IF NOT EXISTS pf_access(account INTEGER PRIMARY KEY,blocked INTEGER DEFAULT 0,trial TEXT,expires INTEGER,preferences TEXT);
 CREATE TABLE IF NOT EXISTS pf_grants(account INTEGER,period TEXT,amount INTEGER,PRIMARY KEY(account,period));
 CREATE TABLE IF NOT EXISTS pf_log(id INTEGER PRIMARY KEY,actor INTEGER,team INTEGER,action TEXT,detail TEXT,at INTEGER);
 CREATE TABLE IF NOT EXISTS pf_teams(owner INTEGER PRIMARY KEY,name TEXT,rules TEXT,model TEXT);
 CREATE TABLE IF NOT EXISTS pf_members(account INTEGER PRIMARY KEY,team INTEGER,role TEXT,cap INTEGER);
 CREATE TABLE IF NOT EXISTS pf_invites(hash TEXT PRIMARY KEY,team INTEGER,recipient INTEGER,role TEXT,until_at INTEGER);
 CREATE TABLE IF NOT EXISTS pf_resources(id INTEGER PRIMARY KEY,team INTEGER,owner INTEGER,type TEXT,title TEXT,studio TEXT,folder TEXT,body TEXT,at INTEGER);
 CREATE TABLE IF NOT EXISTS pf_versions(id INTEGER PRIMARY KEY,account INTEGER,project TEXT,at INTEGER,body TEXT);
 CREATE TABLE IF NOT EXISTS pf_jobs(actor INTEGER,id TEXT,scope TEXT,period TEXT,stamp INTEGER,hash TEXT,amount INTEGER,spent INTEGER,state TEXT,result TEXT,partial TEXT,studio TEXT,PRIMARY KEY(actor,id));
 CREATE INDEX IF NOT EXISTS pf_balance ON pf_jobs(scope,period,state);
 CREATE INDEX IF NOT EXISTS pf_match ON pf_jobs(actor,hash,state);
 CREATE TABLE IF NOT EXISTS pf_aux(actor INTEGER,hash TEXT,stamp INTEGER,body TEXT,PRIMARY KEY(actor,hash));
 CREATE TABLE IF NOT EXISTS pf_activity30(account INTEGER PRIMARY KEY,at INTEGER);
 CREATE TABLE IF NOT EXISTS pf_mail(at INTEGER);
 COMMIT;`);
  const audit = (actor, action, detail = "", team = null) =>
    run(
      "INSERT INTO pf_log(actor,team,action,detail,at) VALUES(?,?,?,?,?)",
      actor,
      team,
      action,
      detail,
      Date.now(),
    );
  const access = (id) =>
    one("SELECT * FROM pf_access WHERE account=?", id) || {};
  function personal(id) {
    const trial = access(id),
      paid = billing.paidPlan(id),
      acct = one("SELECT plan,expires FROM accounts WHERE id=?", id);
    if (trial.blocked || !acct) deny();
    const plan =
      paid ||
      (trial.expires > Date.now() ? trial.trial : null) ||
      (acct.expires > now().slice(0, 10) ? acct.plan : null);
    return {
      plan: Object.hasOwn(plans, plan) ? plan : "Free",
      period: paid
        ? billing.subscription(id).mode +
          ":" +
          billing.subscription(id).until_at
        : now().slice(0, 7),
    };
  }
  function membership(id) {
    const m = one(
      "SELECT m.*,t.name,t.rules,t.model FROM pf_members m JOIN pf_teams t ON t.owner=m.team WHERE account=?",
      id,
    );
    if (
      !m ||
      access(m.team).blocked ||
      (personal(m.team).plan !== enterprise && !previewOwner(m.team))
    )
      return null;
    return m;
  }
  function context(account) {
    const id = account.id,
      own = personal(id),
      m = membership(id);
    const team =
      account.admin && account.preview && account.preview !== enterprise
        ? null
        : m;
    const plan = account.admin
      ? account.preview || enterprise
      : team
        ? enterprise
        : own.plan;
    const scope = account.admin
      ? "preview:" + id
      : "account:" + (team?.team || id);
    const period = account.admin
      ? now().slice(0, 7)
      : team
        ? personal(team.team).period
        : own.period;
    const base = plans[plan],
      pool = team?.team || id;
    const bonus = account.admin
      ? 0
      : one(
          "SELECT amount FROM pf_grants WHERE account=? AND period=?",
          pool,
          period,
        )?.amount || 0;
    const used = one(
      "SELECT coalesce(sum(spent),0) spent,coalesce(sum(case when state='pending' then amount else 0 end),0) pending,coalesce(sum(case when actor=? then spent+case when state='pending' then amount else 0 end else 0 end),0) member FROM pf_jobs WHERE scope=? AND period=?",
      id,
      scope,
      period,
    );
    const legacy = account.admin
      ? 0
      : one(
          "SELECT count(*) n FROM generations WHERE account=? AND period=? AND status IN ('pending','done')",
          pool,
          period,
        ).n;
    const limit = Math.max(0, base.limit + bonus);
    const remaining = Math.max(
      0,
      Math.min(
        limit - used.spent - used.pending - legacy,
        team?.role === "Viewer" ? 0 : (team?.cap ?? Infinity) - used.member,
      ),
    );
    return {
      plan,
      limit,
      remaining,
      pending: used.pending,
      used: used.spent + legacy,
      period,
      scope,
      team,
      features: base,
      admin: !!account.admin,
      preview: account.preview || "",
      full: !!account.admin && !account.preview,
      memberUsed: used.member,
    };
  }
  const preferences = (id) => JSON.parse(access(id).preferences || "{}");
  function prefs(id, data) {
    const obj = JSON.stringify({ settings: data.settings, stars: data.stars });
    if (
      !data.settings ||
      typeof data.settings !== "object" ||
      Array.isArray(data.settings) ||
      !Array.isArray(data.stars) ||
      data.stars.some((x) => typeof x !== "string") ||
      obj.length > 30000
    )
      throw error(422, "Preferences too large or invalid.", "PREFERENCES");
    run(
      "INSERT INTO pf_access(account,preferences) VALUES(?,?) ON CONFLICT(account) DO UPDATE SET preferences=excluded.preferences",
      id,
      obj,
    );
    return { ok: true };
  }
  function admin(user, d) {
    if (!user.admin) deny();
    const id = number(d.id, Number.MAX_SAFE_INTEGER, 1);
    if (id === user.id || !one("SELECT id FROM accounts WHERE id=?", id))
      deny();
    transaction(() => {
      run("INSERT OR IGNORE INTO pf_access(account) VALUES(?)", id);
      switch (d.action) {
        case "trial":
          if ((d.plan && !Object.hasOwn(plans, d.plan)) || billing.paidPlan(id))
            deny();
          run(
            "UPDATE pf_access SET trial=?,expires=? WHERE account=?",
            d.plan || null,
            d.plan ? Date.now() + 30 * 86400000 : null,
            id,
          );
          break;
        case "credits": {
          if (membership(id) && membership(id).team !== id) deny();
          const period = personal(id).period;
          run(
            "INSERT OR REPLACE INTO pf_grants VALUES(?,?,?)",
            id,
            period,
            number(d.amount, 3000, -3000),
          );
          break;
        }
        case "suspend":
        case "restore":
          run(
            "UPDATE pf_access SET blocked=? WHERE account=?",
            +(d.action === "suspend"),
            id,
          );
          if (d.action === "suspend")
            run("DELETE FROM sessions WHERE account=?", id);
          break;
        default:
          deny();
      }
      audit(
        user.id,
        d.action,
        JSON.stringify({ id, value: d.plan || d.amount || 0 }),
      );
    });
    return { ok: true };
  }
  function teams(user, d = {}) {
    const id = user.id;
    return transaction(() => {
      const ctx = context(user);
      let m = membership(id);
      // A full owner can test an enterprise workspace without granting the owner a customer subscription.
      const ownPreview = ctx.admin && ctx.plan === enterprise;
      if (ownPreview && one("SELECT owner FROM pf_teams WHERE owner=?", id))
        m = one(
          "SELECT m.*,t.name,t.rules,t.model FROM pf_members m JOIN pf_teams t ON t.owner=m.team WHERE account=? AND m.team=?",
          id,
          id,
        );
      let invite;
      const action = d.action;
      if (action === "create") {
        if (
          ctx.plan !== enterprise ||
          one("SELECT account FROM pf_members WHERE account=?", id)
        )
          deny();
        run(
          "INSERT INTO pf_teams VALUES(?,?,?,?)",
          id,
          str(d.name, 60, true),
          "",
          "",
        );
        run(
          "INSERT INTO pf_members VALUES(?,?,?,NULL)",
          id,
          id,
          "Workspace Owner",
        );
        audit(id, "Created workspace", "", id);
        return { ok: true };
      }
      if (action === "accept") {
        const hash = digest(str(d.code, 120, true)),
          r = one(
            "SELECT * FROM pf_invites WHERE hash=? AND recipient=? AND until_at>?",
            hash,
            id,
            Date.now(),
          );
        if (
          !r ||
          one("SELECT account FROM pf_members WHERE account=?", id) ||
          !membership(r.team) ||
          one("SELECT count(*) n FROM pf_members WHERE team=?", r.team).n >=
            plans[enterprise].seats
        )
          deny();
        run("INSERT INTO pf_members VALUES(?,?,?,NULL)", id, r.team, r.role);
        run("DELETE FROM pf_invites WHERE hash=?", hash);
        audit(id, "Accepted invitation", r.role, r.team);
        return { ok: true };
      }
      if (!m) {
        if (
          action === "leave" &&
          one(
            "SELECT account FROM pf_members WHERE account=? AND team<>account",
            id,
          )
        ) {
          run("DELETE FROM pf_members WHERE account=?", id);
          return { ok: true };
        }
        if (action) deny();
        return {
          eligible: ctx.plan === enterprise,
          paused: !!one("SELECT account FROM pf_members WHERE account=?", id),
        };
      }
      const team = m.team,
        owner = team === id,
        manage = owner || m.role === "Administrator",
        edit = m.role !== "Viewer";
      if (action) {
        const roles = owner
          ? ["Administrator", "Editor", "Viewer"]
          : ["Editor", "Viewer"];
        if (action === "invite") {
          const who = one(
            "SELECT id FROM accounts WHERE name=?",
            str(d.name, 64, true),
          );
          if (
            !manage ||
            !who ||
            who.id === id ||
            !roles.includes(d.role) ||
            one("SELECT account FROM pf_members WHERE account=?", who.id) ||
            one("SELECT count(*) n FROM pf_members WHERE team=?", team).n >= 5
          )
            deny();
          invite = crypto.randomBytes(24).toString("base64url");
          run(
            "DELETE FROM pf_invites WHERE team=? AND recipient=?",
            team,
            who.id,
          );
          run(
            "INSERT INTO pf_invites VALUES(?,?,?,?,?)",
            digest(invite),
            team,
            who.id,
            d.role,
            Date.now() + 86400000,
          );
        } else if (action === "member" || action === "remove") {
          const dest = one(
            "SELECT * FROM pf_members WHERE team=? AND account=?",
            team,
            d.id,
          );
          if (
            !dest ||
            dest.account === team ||
            (!owner && dest.role === "Administrator") ||
            !manage
          )
            deny();
          if (action === "remove")
            run("DELETE FROM pf_members WHERE account=?", dest.account);
          else {
            if (!roles.includes(d.role)) deny();
            run(
              "UPDATE pf_members SET role=?,cap=? WHERE account=?",
              d.role,
              d.cap == null ? null : number(d.cap, 3000),
              dest.account,
            );
          }
        } else if (action === "leave" && !owner) {
          run("DELETE FROM pf_members WHERE account=?", id);
          audit(id, "Left workspace", "", team);
          return { ok: true };
        } else if (action === "rules" && manage) {
          if (!["", H, E].includes(d.model)) deny();
          run(
            "UPDATE pf_teams SET rules=?,model=? WHERE owner=?",
            str(d.rules, 2000),
            d.model,
            team,
          );
        } else if (action === "share" && edit) {
          saveResource(id, d, team);
        } else if (action === "delete" && edit) {
          run(
            "DELETE FROM pf_resources WHERE team=? AND id=? AND (owner=? OR ?)",
            team,
            d.id,
            id,
            +manage,
          );
        } else deny();
        audit(id, action, String(d.id || d.role || ""), team);
      }
      const members = all(
        "SELECT a.name,m.role,m.account id,m.cap FROM pf_members m JOIN accounts a ON a.id=m.account WHERE team=?",
        team,
      );
      for (const x of members)
        x.used = one(
          "SELECT coalesce(sum(spent),0) n FROM pf_jobs WHERE actor=? AND scope=? AND period=?",
          x.id,
          "account:" + team,
          personal(team).period,
        ).n;
      return {
        m,
        members,
        invite,
        manage,
        edit,
        owner,
        resources: all(
          "SELECT * FROM pf_resources WHERE team=? ORDER BY at DESC",
          team,
        ),
        activity: all(
          "SELECT a.name,l.action,l.at,l.detail FROM pf_log l JOIN accounts a ON a.id=l.actor WHERE l.team=? ORDER BY l.id DESC LIMIT 40",
          team,
        ),
      };
    });
  }
  function saveResource(id, d, team = null) {
    if (
      !["general", "creative", "video", "game"].includes(d.studio) ||
      !["project", "template", "preset"].includes(d.type)
    )
      deny();
    if (
      one(
        "SELECT count(*) n FROM pf_resources WHERE team IS ? AND owner=?",
        team,
        id,
      ).n >= 250
    )
      throw error(422, "Remove unused items first.", "STORAGE");
    run(
      "INSERT INTO pf_resources(team,owner,type,title,studio,folder,body,at) VALUES(?,?,?,?,?,?,?,?)",
      team,
      id,
      d.type,
      str(d.title, 100, true),
      d.studio,
      str(d.folder, 80),
      str(d.body, 30000, true),
      Date.now(),
    );
  }
  return {
    context,
    access,
    admin,
    teams,
    personal,
    preferences,
    prefs,
    run,
    one,
    all,
    audit,
    saveResource,
    transaction,
  };
}
module.exports = { init, digest, deny, number, str, enterprise };
