"use strict";
const crypto = require("node:crypto");
const plans = require("./plans.json");
const byPlan = (p) => "PADDLE_PRICE_" + p.toUpperCase().replaceAll(" ", "_");
function createBilling(db, fail, env = process.env, request = fetch) {
  const mode =
    env.BILLING_MODE === "sandbox" &&
    env.PADDLE_ENV !== "live" &&
    env.PADDLE_ENVIRONMENT !== "live" &&
    env.NODE_ENV !== "production"
      ? "sandbox"
      : "disabled";
  const token = env.PADDLE_CLIENT_TOKEN || "";
  const ready = Boolean(
    mode === "sandbox" &&
    env.PADDLE_API_KEY &&
    env.PADDLE_WEBHOOK_SECRET &&
    token.startsWith("test_"),
  );
  const api = "https://sandbox-api.paddle.com";
  if (mode === "disabled") env = {};
  const prices = Object.fromEntries(
    Object.keys(plans)
      .filter((p) => p !== "Free" && env[byPlan(p)])
      .map((p) => [p, env[byPlan(p)]]),
  );
  if (new Set(Object.values(prices)).size !== Object.keys(prices).length)
    throw Error("Each Paddle plan needs a distinct price ID.");
  db.exec(`CREATE TABLE IF NOT EXISTS pf_checkout(account INTEGER,mode TEXT,plan TEXT,txn TEXT,PRIMARY KEY(account,mode),UNIQUE(mode,txn));
  CREATE TABLE IF NOT EXISTS pf_paid(account INTEGER,mode TEXT,sub TEXT,plan TEXT,until_at INTEGER,stamp TEXT,PRIMARY KEY(mode,sub));
  CREATE TABLE IF NOT EXISTS pf_life(mode TEXT,sub TEXT,status TEXT,stamp TEXT,PRIMARY KEY(mode,sub));
  CREATE TABLE IF NOT EXISTS pf_receipts(mode TEXT,txn TEXT,account INTEGER,PRIMARY KEY(mode,txn));
  CREATE TABLE IF NOT EXISTS pf_bill_history(mode TEXT,event TEXT,kind TEXT,stamp TEXT,sub TEXT,PRIMARY KEY(mode,event));
  CREATE TABLE IF NOT EXISTS pf_events(mode TEXT,id TEXT,PRIMARY KEY(mode,id));`);
  const locked = new Set();
  async function provider(path, method = "GET", body) {
    const r = await request(api + path, {
      method,
      headers: {
        Authorization: "Bearer " + env.PADDLE_API_KEY,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok)
      fail(
        502,
        "Billing provider unavailable. Check your subscription before trying again.",
      );
    return (await r.json()).data;
  }
  function subscription(id) {
    // Existing verified periods remain readable even when checkout is disabled.
    const readMode = ready ? "sandbox" : "live";
    return db
      .prepare(
        `SELECT p.*,coalesce(l.status,'active') AS status FROM pf_paid p LEFT JOIN pf_life l ON p.mode=l.mode AND p.sub=l.sub WHERE p.account=? AND p.mode=? ORDER BY p.until_at DESC LIMIT 1`,
      )
      .get(id, readMode);
  }
  function paidPlan(id) {
    const sub = subscription(id);
    return sub &&
      sub.until_at > Date.now() &&
      !["paused", "canceled"].includes(sub.status)
      ? sub.plan
      : null;
  }
  async function checkout(account, plan) {
    if (!Object.hasOwn(plans, plan) || plan === "Free")
      fail(422, "Select a paid plan.");
    if (!ready || !prices[plan])
      fail(503, "Checkout has not been configured for this plan.");
    if (locked.has(account)) fail(409, "A billing request is in progress.");
    locked.add(account);
    try {
      // Check the merchant catalog before presenting a financial commitment.
      const price = await provider(
        "/prices/" + encodeURIComponent(prices[plan]),
      );
      if (
        price.status !== "active" ||
        price.unit_price?.currency_code !== "USD" ||
        Number(price.unit_price.amount) !== plans[plan].cents ||
        price.billing_cycle?.interval !== "month" ||
        price.billing_cycle.frequency !== 1 ||
        price.trial_period ||
        price.unit_price_overrides?.length
      )
        fail(409, "The merchant price does not match this monthly plan.");
      const existing = subscription(account);
      if (existing && existing.status !== "canceled") {
        if (existing.status !== "active")
          fail(409, "Manage your current subscription before changing plans.");
        if (existing.plan === plan) fail(409, "This is your current plan.");
        await provider(
          "/subscriptions/" + encodeURIComponent(existing.sub),
          "PATCH",
          {
            items: [{ price_id: prices[plan], quantity: 1 }],
            proration_billing_mode: "do_not_bill",
          },
        );
        return {
          message:
            "Plan change submitted. The new allowance starts after the next confirmed monthly payment.",
        };
      }
      const old = db
        .prepare("SELECT * FROM pf_checkout WHERE account=? AND mode=?")
        .get(account, mode);
      if (old) {
        const txn = await provider(
          "/transactions/" + encodeURIComponent(old.txn),
        );
        if (["draft", "ready"].includes(txn.status)) {
          if (old.plan === plan) return { transaction: old.txn };
          await provider(
            "/transactions/" + encodeURIComponent(old.txn),
            "PATCH",
            { status: "canceled" },
          );
        } else if (txn.status !== "canceled")
          fail(409, "Waiting for confirmation of your previous checkout.");
      }
      const txn = await provider("/transactions", "POST", {
        items: [{ price_id: prices[plan], quantity: 1 }],
        collection_mode: "automatic",
      });
      db.prepare("INSERT OR REPLACE INTO pf_checkout VALUES(?,?,?,?)").run(
        account,
        mode,
        plan,
        txn.id,
      );
      return { transaction: txn.id };
    } finally {
      locked.delete(account);
    }
  }
  function signature(raw, header) {
    const parts = String(header || "").split(";"),
      ts = parts.find((x) => x.startsWith("ts="))?.slice(3);
    if (
      !env.PADDLE_WEBHOOK_SECRET ||
      !/^\d+$/.test(ts || "") ||
      Math.abs(Date.now() / 1000 - Number(ts)) > 5
    )
      return false;
    const expected = crypto
      .createHmac("sha256", env.PADDLE_WEBHOOK_SECRET)
      .update(ts + ":")
      .update(raw)
      .digest();
    return parts
      .filter((x) => /^h1=[a-f\d]{64}$/i.test(x))
      .some((x) =>
        crypto.timingSafeEqual(expected, Buffer.from(x.slice(3), "hex")),
      );
  }
  async function webhook(raw, header) {
    if (!ready) fail(403, "Sandbox disabled.");
    if (!signature(raw, header)) fail(401, "Invalid billing signature.");
    let e;
    try {
      e = JSON.parse(raw);
    } catch {
      fail(400, "Invalid billing event.");
    }
    if (
      !e.event_id ||
      !e.data?.id ||
      !Number.isFinite(Date.parse(e.occurred_at))
    )
      fail(400, "Incomplete billing event.");
    if (
      db
        .prepare("SELECT 1 FROM pf_events WHERE mode=? AND id=?")
        .get(mode, e.event_id)
    )
      return;
    const d = e.data,
      stamp = new Date(e.occurred_at).toISOString();
    let grant;
    if (
      e.event_type === "transaction.completed" &&
      d.status === "completed" &&
      d.subscription_id
    ) {
      const order = db
        .prepare("SELECT * FROM pf_checkout WHERE mode=? AND txn=?")
        .get(mode, d.id);
      const prior = db
        .prepare("SELECT * FROM pf_paid WHERE mode=? AND sub=?")
        .get(mode, d.subscription_id);
      const plan = Object.keys(prices).find(
        (p) => prices[p] === d.items?.[0]?.price?.id,
      );
      if (
        (order || prior) &&
        plan &&
        d.items.length === 1 &&
        d.items[0].quantity === 1 &&
        (!order || order.plan === plan)
      ) {
        const sub = await provider(
          "/subscriptions/" + encodeURIComponent(d.subscription_id),
        );
        if (
          sub.id !== d.subscription_id ||
          (order && prior && order.account !== prior.account)
        )
          fail(409, "Subscription identity mismatch.");
        const end = Date.parse(
          d.billing_period?.ends_at || sub.current_billing_period?.ends_at,
        );
        if (!Number.isFinite(end))
          fail(503, "Awaiting billing period details.");
        grant = { account: order?.account ?? prior.account, plan, end, sub };
      }
    }
    db.exec("BEGIN IMMEDIATE");
    try {
      if (
        db
          .prepare("INSERT OR IGNORE INTO pf_events VALUES(?,?)")
          .run(mode, e.event_id).changes
      ) {
        db.prepare(
          "INSERT OR IGNORE INTO pf_bill_history VALUES(?,?,?,?,?)",
        ).run(
          mode,
          e.event_id,
          e.event_type,
          stamp,
          d.subscription_id || d.id || null,
        );
        if (grant) {
          db.prepare("INSERT OR IGNORE INTO pf_receipts VALUES(?,?,?)").run(
            mode,
            d.id,
            grant.account,
          );
          db.prepare(
            `INSERT INTO pf_paid VALUES(?,?,?,?,?,?) ON CONFLICT(mode,sub) DO UPDATE SET plan=excluded.plan,until_at=excluded.until_at,stamp=excluded.stamp WHERE excluded.stamp>=pf_paid.stamp AND excluded.until_at>=pf_paid.until_at AND excluded.account=pf_paid.account`,
          ).run(
            grant.account,
            mode,
            d.subscription_id,
            grant.plan,
            grant.end,
            stamp,
          );
          db.prepare("DELETE FROM pf_checkout WHERE mode=? AND txn=?").run(
            mode,
            d.id,
          );
          writeLife(
            grant.sub.id,
            grant.sub.status,
            grant.sub.updated_at || stamp,
          );
        } else if (e.event_type.startsWith("subscription.") && d.status)
          writeLife(d.id, d.status, stamp);
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }
  function writeLife(id, status, time) {
    db.prepare(
      `INSERT INTO pf_life VALUES(?,?,?,?) ON CONFLICT(mode,sub) DO UPDATE SET status=excluded.status,stamp=excluded.stamp WHERE excluded.stamp>=pf_life.stamp`,
    ).run(mode, id, status, new Date(time).toISOString());
  }
  function info(id, txn) {
    const sub = id ? subscription(id) : null;
    const confirmed = Boolean(
      id &&
      txn &&
      db
        .prepare(
          "SELECT 1 FROM pf_receipts WHERE mode=? AND txn=? AND account=?",
        )
        .get(mode, txn, id),
    );
    return {
      mode,
      confirmed,
      clientToken: ready ? token : "",
      enabled: ready ? Object.keys(prices) : [],
      subscription: sub
        ? { status: sub.status, plan: sub.plan, until: sub.until_at }
        : null,
      portal: Boolean(sub && ready),
    };
  }
  async function manage(id, action) {
    if (!ready || mode !== "sandbox") fail(403, "Sandbox billing is disabled.");
    const record = subscription(id);
    if (!record) fail(404, "No verified sandbox subscription.");
    const path = "/subscriptions/" + encodeURIComponent(record.sub);
    const current = await provider(path);
    if (current.id !== record.sub || !current.customer_id)
      fail(409, "Check subscription ownership.");
    if (action === "portal") {
      const result = await provider(
        "/customers/" +
          encodeURIComponent(current.customer_id) +
          "/portal-sessions",
        "POST",
        { subscription_ids: [record.sub] },
      );
      const url = result.urls?.general?.overview;
      if (!/^https:\/\/[a-z0-9.-]+\.paddle\.com\//i.test(url))
        fail(502, "Invalid sandbox portal response.");
      return { url };
    }
    if (action === "cancel") {
      if (current.status !== "active" || current.scheduled_change)
        fail(409, "Check the existing schedule in your sandbox portal.");
      await provider(path + "/cancel", "POST", {
        effective_from: "next_billing_period",
      });
      return {
        message: "Cancellation submitted for the next sandbox billing period.",
      };
    }
    if (action !== "reconcile" || !current.updated_at)
      fail(422, "Select a supported billing action.");
    writeLife(record.sub, current.status, current.updated_at);
    return {
      message:
        "Sandbox status refreshed. Paid access requires a signed completion event.",
    };
  }
  return { checkout, webhook, paidPlan, info, subscription, manage };
}
module.exports = { createBilling };
