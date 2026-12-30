"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict"),
  crypto = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");
const { createBilling } = require("../src/billing.cjs");
const fail = (status, message) => {
  throw Object.assign(Error(message), { status });
};
function fixture(options = {}) {
  const db = new DatabaseSync(":memory:");
  const env = {
    BILLING_MODE: "sandbox",
    PADDLE_ENV: "sandbox",
    PADDLE_API_KEY: "fixture",
    PADDLE_CLIENT_TOKEN: "test_fixture",
    PADDLE_WEBHOOK_SECRET: "fixture-secret",
    PADDLE_PRICE_PREMIUM: "pri_low",
    PADDLE_PRICE_BUSINESS: "pri_high",
    ...options,
  };
  let creations = 0;
  const seen = [];
  const end = new Date(Date.now() + 30 * 86400000).toISOString();
  async function request(url, x) {
    const path = new URL(url).pathname;
    seen.push({ path, method: x.method, body: x.body && JSON.parse(x.body) });
    let data;
    if (path.startsWith("/prices/"))
      data = {
        status: "active",
        unit_price: {
          currency_code: "USD",
          amount: path.endsWith("low") ? "599" : "1999",
        },
        billing_cycle: { interval: "month", frequency: 1 },
      };
    else if (path === "/transactions") data = { id: "txn_" + ++creations };
    else if (path.startsWith("/transactions/")) data = { status: "draft" };
    else if (path.endsWith("/portal-sessions"))
      data = {
        urls: {
          general: {
            overview: "https://sandbox-customer-portal.paddle.com/example",
          },
        },
      };
    else if (path.startsWith("/subscriptions/"))
      data = {
        customer_id: "ctm_fixture",
        id: "sub_one",
        status: "active",
        updated_at: new Date().toISOString(),
        current_billing_period: { ends_at: end },
      };
    else throw Error("Unexpected provider endpoint");
    return Response.json({ data });
  }
  const b = createBilling(db, fail, env, request);
  const txn = (id = "txn_1", price = "pri_low") => ({
    event_id: crypto.randomUUID(),
    event_type: "transaction.completed",
    occurred_at: new Date().toISOString(),
    data: {
      id,
      status: "completed",
      subscription_id: "sub_one",
      items: [{ quantity: 1, price: { id: price } }],
      billing_period: { ends_at: end },
    },
  });
  const send = async (e) => {
    const raw = Buffer.from(JSON.stringify(e));
    const ts = Math.floor(Date.now() / 1000);
    return b.webhook(
      raw,
      "ts=" +
        ts +
        ";h1=" +
        crypto
          .createHmac("sha256", env.PADDLE_WEBHOOK_SECRET)
          .update(ts + ":")
          .update(raw)
          .digest("hex"),
    );
  };
  return { b, send, txn, seen, db };
}
test("checkout uses the configured price, resumes one transaction and grants only after a signed paid event", async () => {
  const { b, txn, send, seen } = fixture();
  assert.deepEqual(await b.checkout(4, "Premium"), { transaction: "txn_1" });
  assert.equal((await b.checkout(4, "Premium")).transaction, "txn_1");
  assert.equal(seen.filter((x) => x.path === "/transactions").length, 1);
  assert.equal(
    seen.find((x) => x.path === "/transactions").body.items[0].price_id,
    "pri_low",
  );
  assert.equal(b.paidPlan(4), null);
  await assert.rejects(b.webhook(Buffer.from("{}"), "ts=0;h1=invalid"), {
    status: 401,
  });
  await send(txn("txn_foreign"));
  assert.equal(b.paidPlan(4), null);
  const paid = txn();
  await send(paid);
  await send(paid);
  assert.equal(b.paidPlan(4), "Premium");
  assert.equal(b.paidPlan(5), null);
  await b.checkout(4, "Business");
  assert.equal(b.paidPlan(4), "Premium");
  await send(txn("txn_renew", "pri_high"));
  assert.equal(b.paidPlan(4), "Business");
  const t = Date.now();
  const life = (type, when) => ({
    event_id: crypto.randomUUID(),
    event_type: "subscription." + type,
    occurred_at: new Date(when).toISOString(),
    data: { id: "sub_one", status: type },
  });
  await send(life("canceled", t + 2000));
  await send(life("active", t - 10000));
  assert.equal(b.paidPlan(4), null);
});
test("unconfigured checkout and invented plans fail closed", async () => {
  const { b } = fixture({ PADDLE_API_KEY: "" });
  await assert.rejects(b.checkout(3, "Premium"), { status: 503 });
  await assert.rejects(b.checkout(3, "FreePlus"), { status: 422 });
});
test("concurrent checkouts block duplicate creation and unbound transactions grant nothing", async () => {
  const { b, send, txn } = fixture();
  const a = b.checkout(1, "Business");
  await assert.rejects(b.checkout(1, "Premium"), { status: 409 });
  await a;
  await send(txn("txn_1", "pri_low"));
  assert.equal(b.paidPlan(1), null);
});

test("live environment cannot start checkout or issue a portal token", async () => {
  const { b, seen } = fixture({
    PADDLE_ENV: "live",
    BILLING_MODE: "live",
    PADDLE_CLIENT_TOKEN: "live_test",
  });
  await assert.rejects(b.checkout(1, "Premium"), { status: 503 });
  await assert.rejects(b.manage(1, "portal"), { status: 403 });
  assert.deepEqual(seen, []);
});
test("sandbox portal, reconciliation, end-of-cycle cancellation and payment recovery", async () => {
  const { b, send, txn, seen } = fixture();
  await b.checkout(4, "Premium");
  await send(txn());
  await assert.rejects(b.manage(5, "portal"), { status: 404 });
  assert.match((await b.manage(4, "portal")).url, /sandbox/);
  await b.manage(4, "reconcile");
  await b.manage(4, "cancel");
  assert.deepEqual(seen.at(-1).body, { effective_from: "next_billing_period" });
  for (const [i, status] of ["paused", "active"].entries()) {
    await send({
      event_id: crypto.randomUUID(),
      event_type: "subscription." + status,
      occurred_at: new Date(Date.now() + (i + 1) * 2000).toISOString(),
      data: { id: "sub_one", status },
    });
    assert.equal(b.paidPlan(4), i ? "Premium" : null);
  }
});
