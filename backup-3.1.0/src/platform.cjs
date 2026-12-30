"use strict";
const { init, deny, str, number } = require("./accounts.cjs");
const { H, E, L, D, V, registry, permitted, error } = require("./router.cjs");
const { createQuota, day } = require("./quota.cjs");
const { engine } = require("./jobs.cjs");
const plans = require("./plans.json");
const { library } = require("./library.cjs");
const catalog = Object.fromEntries(
  Object.keys(plans).map((name) => [name, library(name)]),
);
function platform(db, billing, transaction, ai, local, documents) {
  const sessions = new Map();
  const validTeam = (id) =>
    [...sessions].some(
      ([token, x]) =>
        x.id === id &&
        (!x.preview || x.preview === "Astra Enterprise") &&
        x.until > Date.now() &&
        db
          .prepare("SELECT 1 FROM sessions WHERE token_hash=? AND expires>?")
          .get(token, Date.now()),
    );
  const a = init(db, billing, transaction, validTeam);
  const { run, one, all, context } = a,
    quota = createQuota(db, ai, local),
    jobs = engine(a, quota, documents);
  const info = (u) => (u ? context(u) : { plan: "Free", features: plans.Free });
  function identify(user, hash) {
    if (!user || a.access(user.id).blocked) return;
    const session = sessions.get(hash);
    if (local && session?.id === user.id && session.until > Date.now())
      return { ...user, admin: true, preview: session.preview };
    return user;
  }
  function unlock(u, key) {
    if (!local || !u || !key) deny();
    sessions.set(key, {
      id: u.id,
      until: Date.now() + 8 * 3600000,
      preview: "",
    });
    a.audit(u.id, "Owner unlocked");
  }
  function save(u, d) {
    const c = context(u),
      f = c.features;
    return transaction(() => {
      if (d.kind === "project") {
        const size = one(
          "SELECT count(*) n,coalesce(sum(length(prompt)+ifnull(length(draft),0)),0) chars FROM work_items WHERE kind='project' AND account=?",
          u.id,
        );
        if (
          !d.id &&
          (size.n >= (f.projects ?? 10000) || size.chars >= 50000000)
        )
          throw error(
            403,
            "Project limit reached. Update an existing project or remove an unused one.",
            "PROJECT_LIMIT",
          );
        if (d.id && f.versions !== 0) {
          const prev = one(
            "SELECT * FROM work_items WHERE kind='project' AND id=? AND account=?",
            d.id,
            u.id,
          );
          if (prev && prev.prompt !== d.prompt) {
            run(
              "INSERT INTO pf_versions(account,project,at,body) VALUES(?,?,?,?)",
              u.id,
              d.id,
              Date.now(),
              JSON.stringify(prev),
            );
            if (f.versions)
              run(
                "DELETE FROM pf_versions WHERE project=? AND account=? AND id NOT IN (SELECT id FROM pf_versions WHERE project=? AND account=? ORDER BY id DESC LIMIT ?)",
                d.id,
                u.id,
                d.id,
                u.id,
                f.versions,
              );
          }
        }
      }
      return documents.save(u.id, d);
    });
  }
  function remove(u, d) {
    return transaction(() => {
      const out = documents.remove(u.id, d);
      if (d.id)
        run(
          "DELETE FROM pf_versions WHERE project=? AND account=?",
          d.id,
          u.id,
        );
      return out;
    });
  }
  function report(q = "") {
    const start = Date.parse(
      new Date().toISOString().slice(0, 7) + "-01T00:00:00Z",
    );
    const rows = all(
      "SELECT a.id,a.name,a.plan,a.expires,x.blocked,x.trial,x.expires until_at FROM accounts a LEFT JOIN pf_access x ON x.account=a.id ORDER BY a.id DESC",
    );
    const counts = Object.fromEntries(Object.keys(plans).map((n) => [n, 0]));
    for (const row of rows) {
      if (row.blocked) continue;
      const ctx = context(row);
      row.plan = ctx.plan;
      row.remaining = ctx.remaining;
      row.used = ctx.used;
      counts[ctx.plan]++;
    }
    const prices = registry[0].equivalentPerMillion;
    const totals = one(
      `SELECT count(*) requests, coalesce(sum(state='ok'),0) success, coalesce(sum(state IN ('failed','interrupted')),0) failures, coalesce(sum(input),0) input,coalesce(sum(output),0) output,coalesce(sum(thinking),0) thinking,round(avg(ms)) latency FROM pf_calls WHERE at>=?`,
      start,
    );
    const cost =
      one(
        "SELECT coalesce(sum(coalesce(input,0)*?+coalesce(output,0)*?+coalesce(thinking,0)*?),0) cost FROM pf_calls WHERE at>=? AND model IN (?,?)",
        prices.input,
        prices.output,
        prices.thinking,
        start,
        H,
        E,
      ).cost / 1e6;
    const events = one(
      "SELECT count(*) jobs,coalesce(sum(state='cache'),0) hits,coalesce(sum(spent),0) spent,coalesce(sum(amount>1),0) multi, coalesce(sum(state='done'),0) completed FROM pf_jobs WHERE stamp>=?",
      start,
    );
    return {
      measuredAt: Date.now(),
      counts,
      total: rows.length,
      active: one("SELECT count(*) n FROM pf_activity30 WHERE at>=?", start).n,
      projects: one("SELECT count(*) n FROM work_items WHERE kind='project'").n,
      teams: one("SELECT count(*) n FROM pf_teams").n,
      today: one("SELECT count(*) n FROM pf_calls WHERE day=?", day()).n,
      byStudio: all(
        "SELECT studio,count(*) n,round(avg(input)) input, round(avg(output)) output FROM pf_calls WHERE at>=? GROUP BY studio",
        start,
      ),
      totals,
      events,
      equivalent: cost,
      ledger: all(
        "SELECT l.action,l.detail,l.at,a.name FROM pf_log l JOIN accounts a ON a.id=l.actor ORDER BY l.id DESC LIMIT 25",
      ),
      users: rows
        .filter((x) => x.name.toLowerCase().includes(q.toLowerCase()))
        .slice(0, 100),
      quota: quota.summary(),
      sandbox: billing.info(null).enabled,
    };
  }
  async function handle(path, u, key, d, url, reload) {
    const c = context(u),
      id = u.id;
    if (d?.owner !== undefined && d.owner !== u.name) deny();
    if (path.startsWith("admin/")) {
      if (!local || !u.admin) deny();
      if (!d) return report((url.searchParams.get("q") || "").slice(0, 64));
      if (path === "admin/preview") {
        if (d.plan !== "" && !Object.hasOwn(plans, d.plan)) deny();
        sessions.get(key).preview = d.plan;
        a.audit(id, "Preview", d.plan || "Full");
        return { ok: true };
      }
      if (path === "admin/lock") {
        sessions.delete(key);
        return { ok: true };
      }
      if (path === "admin/ai") {
        quota.confirm(d.verified === true, d.models);
        a.audit(id, quota.ready() ? "Verified free-only project" : "Paused AI");
        return { ok: true };
      }
      if (path === "admin/probe") {
        if (d.confirmed !== true || ![H, E, L].includes(d.model)) deny();
        const live = d.model === L;
        return quota.enqueue(id, 5, async () => {
          if (!reload()?.admin) deny();
          const response = await quota.call(
            id,
            d.model,
            {
              instruction: "Return exactly the requested text.",
              data: "Reply only with FORGE-READY",
              limit: 512,
            },
            "check",
            new AbortController().signal,
            true,
          );
          if (response.text.trim() !== "FORGE-READY")
            throw error(
              422,
              "The reply failed the text check.",
              "PROBE_FAILED",
            );
          a.audit(id, "Text check passed", d.model);
          return { passed: true };
        });
      }
      if (path === "admin/users") return a.admin(u, d);
      deny();
    }
    if (path === "improve" && d) return jobs.execute(u, d, reload);
    if (path === "ai/estimate" && d) return jobs.estimate(u, d);
    if (path === "ai/assist" && d) return jobs.assist(u, d, reload);
    if (path === "ai/cancel" && d) return jobs.status(id, d.id, true);
    if (path === "ai/status" && !d)
      return jobs.status(id, url.searchParams.get("id"));
    if (path === "ai/models")
      return permitted(c.plan).filter((x) => quota.allowed(x.id));
    if (path === "workspaces") return a.teams(u, d || {});
    if (path === "preferences") return d ? a.prefs(id, d) : a.preferences(id);
    if (path === "versions" && !d) {
      if (c.features.versions === 0) deny();
      return all(
        "SELECT at,body FROM pf_versions WHERE account=? AND project=? ORDER BY id DESC LIMIT ?",
        id,
        url.searchParams.get("id") || "",
        c.features.versions ?? 10000,
      ).map((x) => ({ ...JSON.parse(x.body), at: x.at }));
    }
    if (path === "privacy" && d?.erase === true) {
      transaction(() => {
        run("DELETE FROM pf_aux WHERE actor=?", id);
        run("UPDATE pf_jobs SET result=NULL,partial=NULL WHERE actor=?", id);
        run("DELETE FROM pf_versions WHERE account=?", id);
        run("DELETE FROM work_items WHERE kind='history' AND account=?", id);
      });
      return { ok: true };
    }
    if (path === "assets") {
      if (d?.remove)
        run(
          "DELETE FROM pf_resources WHERE team IS NULL AND id=? AND owner=?",
          d.remove,
          id,
        );
      else if (d) {
        if (c.features.priority < (d.type === "preset" ? 2 : 3)) deny();
        a.saveResource(id, d);
      }
      return all(
        "SELECT * FROM pf_resources WHERE team IS NULL AND owner=? AND (type='preset' AND ?>=2 OR type='template' AND ?>=3) ORDER BY at DESC",
        id,
        c.features.priority,
        c.features.priority,
      );
    }
    if (["usage", "credits", "subscription"].includes(path)) {
      return {
        ...c,
        events: all(
          "SELECT h.kind,h.stamp FROM pf_bill_history h JOIN pf_paid p ON p.mode=h.mode AND h.sub=p.sub WHERE p.account=? ORDER BY h.stamp DESC LIMIT 20",
          id,
        ),
        history: all(
          "SELECT stamp,spent,amount,state,studio FROM pf_jobs WHERE actor=? ORDER BY stamp DESC LIMIT 40",
          id,
        ),
        receipts: all(
          "SELECT txn FROM pf_receipts WHERE account=? AND mode='sandbox'",
          id,
        ),
        stats: all(
          "SELECT studio,count(*) calls,sum(spent) spent,sum(state='cache') hits FROM pf_jobs WHERE actor=? AND period=? GROUP BY studio",
          id,
          c.period,
        ),
      };
    }
    throw error(404, "Unknown operation.", "NOT_FOUND");
  }
  function purge() {
    jobs.cleanup();
    for (const [k, x] of sessions) if (x.until < Date.now()) sessions.delete(k);
  }
  return {
    ...a,
    info,
    identify,
    unlock,
    save,
    remove,
    handle,
    quota,
    purge,
    catalog,
    permitted,
    settings: (u) => ({
      preferences: a.preferences(u.id),
      aiReady:
        quota.ready() &&
        permitted(context(u).plan).some((m) => quota.allowed(m.id)),
      decision: quota.allowed(D),
      embedding: quota.allowed(V),
      live: quota.live(),
    }),
  };
}
module.exports = { platform };
