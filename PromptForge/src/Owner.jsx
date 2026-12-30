import { checkModels, checkReport } from "./checks.mjs";
import { useState, useEffect, useRef } from "react";
import { api, download } from "./client.js";
import { useApp, useTask } from "./hooks.js";
import { Modal } from "./ui.jsx";
const fmt = (v) => Number(v || 0).toLocaleString("en-US");
const money = (n) => "$" + n.toFixed(2);
const modelTests = {
  text: "Test text",
  live: "Test live text",
  classify: "Test classification",
  search: "Test embedding",
};
function Health({ m }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.ceil((m.cooldown - now) / 1000);
  const last = m.last;
  return (
    <div
      className="health32"
      data-alert={seconds > 0 || last?.state === "failed"}
    >
      <strong>
        {seconds > 0
          ? "Cooling down · " + seconds + "s"
          : !m.selected
            ? "Off"
            : !last
              ? "Untested"
              : last.state === "ok"
                ? "Last call succeeded"
                : "Last call failed"}
      </strong>
      {last && (
        <span>
          {last.code || "OK"} · {(last.ms / 1000).toFixed(1)}s ·{" "}
          {new Date(last.at).toLocaleTimeString()}
        </span>
      )}
    </div>
  );
}
function Dashboard() {
  const { user, plans, refresh, notify, go } = useApp(),
    [busy, run] = useTask(),
    [r, set] = useState(null),
    [tab, choose] = useState("Overview"),
    [models, select] = useState([]),
    [query, search] = useState(""),
    [agree, consent] = useState(false);
  const [checks, report] = useState([]);
  const checking = useRef(null);
  useEffect(() => () => checking.current?.abort(), []);
  const [inputs, adjust] = useState({ fee: 0, base: 0, fixed: 0 });
  function install(v) {
    set(v);
    select(v.quota.models.filter((m) => m.selected).map((m) => m.id));
  }
  const load = () =>
    api("admin/overview?q=" + encodeURIComponent(query)).then(install);
  const [failure, fail] = useState("");
  useEffect(() => {
    api("admin/overview")
      .then(install)
      .catch((e) => fail(e.message));
  }, []);
  if (failure) return <p>{failure}</p>;
  const action = (path, body) =>
    run(async () => {
      try {
        await api("admin/" + path, body);
      } catch (e) {
        if (path === "probe") await load();
        throw e;
      }
      await refresh();
      if (path !== "lock") await load();
      notify(path === "probe" ? "Model check passed" : "Updated");
    });
  if (!r) return <p>Loading owner data…</p>;
  const q = r.quota,
    g = q.models[0],
    used = g.rpd ? Math.round((100 * g.allDay) / g.rpd) : 100;
  const selected = q.models
    .filter((m) => m.selected && models.includes(m.id))
    .map((m) => m.id);
  const changed = q.models.some((m) => m.selected !== models.includes(m.id));
  function testModels(ids) {
    if (busy || !ids.length) return;
    if (
      ids.length > 1 &&
      !window.confirm(
        "Run " +
          ids.length +
          " Gemini checks using sample text? This uses up to " +
          ids.length +
          " shared provider requests. No customer credits will be charged.",
      )
    )
      return;
    const controller = new AbortController();
    checking.current = controller;
    run(async () => {
      await checkModels(ids, api, report, controller.signal);
      if (controller.signal.aborted) return;
      await Promise.all([refresh(), load()]);
    });
  }
  const gross = plans.reduce(
      (s, p) => s + (p.cents * r.counts[p.name]) / 100,
      0,
    ),
    fees =
      (gross * inputs.fee) / 100 + (r.total - r.counts.Free) * inputs.fixed,
    profit = gross - fees - inputs.base;
  return (
    <>
      <div className="row wrap">
        <span className="chip30">
          $0 budget · {q.enabled ? "Free tier confirmed" : "AI paused"}
        </span>
        <button className="link" onClick={() => run(load)}>
          Refresh
        </button>
        <button className="link" onClick={() => action("lock", {})}>
          Lock dashboard
        </button>
      </div>
      <div className="filters wrap">
        {["Overview", "Gemini", "Plans", "Accounts", "Estimates", "Audit"].map(
          (t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => choose(t)}>
              {t}
            </button>
          ),
        )}
      </div>
      <fieldset className="flow30" disabled={busy}>
        {tab === "Overview" && (
          <>
            <div className="metrics30">
              {Object.entries({
                Accounts: r.total,
                "Active this month": r.active,
                "Saved projects": r.projects,
                Teams: r.teams,
                "Calls today": r.today,
                "Calls this month": r.totals.requests,
                "Completed jobs": r.events.completed,
                "Failed calls": r.totals.failures,
                "Credits used": r.events.spent,
                "Cache hits": r.events.hits,
                "Multi-pass or batch": r.events.multi,
                Queued: q.waiting,
              }).map(([k, v]) => (
                <div key={k}>
                  <small>{k}</small>
                  <strong>{fmt(v)}</strong>
                </div>
              ))}
            </div>
            <b>
              Shared provider capacity · {g.allDay} / {g.rpd} today
            </b>
            <progress max={g.rpd || 1} value={g.allDay} />
            <small>
              {q.warnings.some((n) => used >= n)
                ? "Capacity alert · " +
                  q.warnings.find((n) => used >= n) +
                  "% reached. "
                : ""}
              Local estimates only. Google may stop requests earlier.{" "}
              {q.active ? "A request is active." : ""}
            </small>
            <button className="primary" onClick={() => choose("Gemini")}>
              Manage Gemini
            </button>
          </>
        )}
        {tab === "Gemini" && (
          <>
            <h3>
              Free usage only ·{" "}
              {q.key ? "Server key configured" : "No valid key"}
            </h3>
            <p>
              <b>Key source · {q.keySource}</b>.{" "}
              {q.keySource?.startsWith("Server")
                ? "This key overrides the private profile. Update it in the original location and restart to apply changes."
                : "Run Set up Gemini.cmd, save and restart to change your key."}{" "}
              Check the key’s exact project in{" "}
              <a
                href="https://aistudio.google.com/projects"
                target="_blank"
                rel="noreferrer"
              >
                Google AI Studio
              </a>
              . Only select models with free access in your project. This app
              cannot read Google billing status.
            </p>
            <div className="checkSummary36">
              <strong>
                {q.models.filter((m) => m.last?.state === "ok").length} of{" "}
                {q.models.length} models succeeded on their latest call today
              </strong>
              <span>
                Each check uses sample data and one request from your shared
                quota. A successful test confirms that operation at the time of
                the check.
              </span>
            </div>
            {q.enabled && changed && (
              <small>
                Confirm and enable your new selection below to test it.
              </small>
            )}
            {q.enabled && !changed && selected.length > 1 && (
              <button
                className="secondary"
                disabled={busy || g.remaining < selected.length}
                onClick={() => testModels(selected)}
              >
                Test selected models · {selected.length} requests
              </button>
            )}
            {checks.length > 0 && (
              <div className="checkSummary36" aria-live="polite">
                <strong>Latest checks in this window</strong>
                {!busy && (
                  <button
                    className="link"
                    onClick={() =>
                      download(checkReport(checks), "Gemini-check")
                    }
                  >
                    Save diagnostic report
                  </button>
                )}
                {checks.map((c) => (
                  <span key={c.model}>
                    <b>{c.model}</b> · {c.state}
                    {c.ms != null ? " · " + (c.ms / 1000).toFixed(1) + "s" : ""}
                    {c.message ? " · " + c.message : ""}
                  </span>
                ))}
              </div>
            )}
            {q.models.map((m) => (
              <div className="model30" key={m.id}>
                <label className="check30">
                  <input
                    type="checkbox"
                    checked={models.includes(m.id)}
                    onChange={(e) => {
                      consent(false);
                      select(
                        e.target.checked
                          ? [...models, m.id]
                          : models.filter((x) => x !== m.id),
                      );
                    }}
                  />
                  <b>{m.id}</b> · {m.kind}
                </label>
                <Health m={m} />
                <small>
                  {m.allowed
                    ? "Enabled"
                    : m.kind === "live"
                      ? "Needs a text check"
                      : "Off"}{" "}
                  · {m.calls} calls · {m.ok || 0} successful ·{" "}
                  {m.latency ?? "—"} ms · {m.remaining} remaining in pool ·{" "}
                  {m.minute}/{m.rpm} per minute · {fmt(m.tokens)}/{fmt(m.tpm)}{" "}
                  input budget
                </small>
                {m.selected && q.enabled && models.includes(m.id) && (
                  <button
                    className="link"
                    disabled={busy || m.remaining <= 0}
                    onClick={() => testModels([m.id])}
                  >
                    {modelTests[m.kind]} · 1 provider request
                  </button>
                )}
              </div>
            ))}
            <small>
              Hydrogen handles technical prompts. Helium handles creative work
              and review. Live is eligible for short, general text only after
              its own exact text check. Changing this selection resets the
              check. Decision 2 classifies text and Embedding 2 supports search.
              Neither writes scripts.
            </small>
            <label className="check30">
              <input
                type="checkbox"
                checked={agree}
                onChange={(e) => consent(e.target.checked)}
              />
              I verified this key’s project is Free tier with no billing
              attached. The selected models have free capacity. Access is
              restricted to eligible adults in permitted regions for
              professional use.
            </label>
            <div className="row wrap">
              <button
                className="primary"
                disabled={!agree || !q.key || !models.length}
                onClick={() => {
                  consent(false);
                  report([]);
                  action("ai", { verified: true, models });
                }}
              >
                Enable until restart or daily reset
              </button>
              <button
                className="secondary"
                onClick={() => action("ai", { verified: false })}
              >
                Pause AI
              </button>
            </div>
            <small>
              Pause before changing billing or project access. No paid fallback.
              Eligibility expires at midnight Pacific time.
            </small>
          </>
        )}
        {tab === "Plans" && (
          <>
            <h3>Preview access · {user.preview || "Full owner"}</h3>
            <p>
              Preview uses a separate usage counter. Real provider attempts
              still count. Full owner runs are exempt from customer credits. No
              payments are created.
            </p>
            {plans.map((p) => (
              <div className="row wrap model30" key={p.name}>
                <button
                  className="secondary"
                  onClick={() => action("preview", { plan: p.name })}
                >
                  {p.name}
                </button>
                <span>
                  {r.counts[p.name]} accounts · {fmt(p.limit)} credits ·{" "}
                  {p.passes} passes
                </span>
              </div>
            ))}
            <div className="row wrap">
              <button
                className="primary"
                onClick={() => action("preview", { plan: "" })}
              >
                Full owner access
              </button>
              <button className="secondary" onClick={() => go("pricing")}>
                Compare features
              </button>
            </div>
            <small>
              Live checkout locked.{" "}
              {r.sandbox.length
                ? "Sandbox plans configured for " + r.sandbox.join(", ")
                : "No sandbox prices enabled."}
            </small>
          </>
        )}
        {tab === "Accounts" && (
          <>
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                run(load);
              }}
            >
              <input
                placeholder="Find account by username"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <button className="secondary">Search</button>
            </form>
            <small>
              Test access leaves the billing agreement untouched. Adjust shared
              credits on the team owner account.
            </small>
            {r.users.map((x) => (
              <details key={x.id}>
                <summary>
                  {x.name} ·{" "}
                  {x.blocked
                    ? "Suspended"
                    : x.plan + " · " + fmt(x.remaining) + " credits left"}
                </summary>
                {user.name !== x.name && (
                  <div className="row wrap">
                    <button
                      className="secondary"
                      onClick={() =>
                        action("users", {
                          action: x.blocked ? "restore" : "suspend",
                          id: x.id,
                        })
                      }
                    >
                      {x.blocked ? "Restore" : "Suspend"}
                    </button>
                    {!x.blocked && (
                      <>
                        <label>
                          30-day test access
                          <select
                            value={
                              x.until_at > r.measuredAt ? x.trial || "" : ""
                            }
                            onChange={(e) =>
                              action("users", {
                                action: "trial",
                                id: x.id,
                                plan: e.target.value,
                              })
                            }
                          >
                            <option value="">No override</option>
                            {plans.map((p) => (
                              <option key={p.name}>{p.name}</option>
                            ))}
                          </select>
                        </label>
                        <button
                          className="secondary"
                          onClick={() => {
                            const v = prompt(
                              "Set the total credit adjustment for this period (−3000 to 3000). Enter 0 to reset.",
                            );
                            if (v !== null)
                              action("users", {
                                action: "credits",
                                id: x.id,
                                amount: Number(v),
                              });
                          }}
                        >
                          Adjust credits
                        </button>
                      </>
                    )}
                  </div>
                )}
              </details>
            ))}
          </>
        )}
        {tab === "Estimates" && (
          <>
            <h3>$0 authorized spend · live revenue unavailable</h3>
            <p>
              {fmt(r.totals.input)} input · {fmt(r.totals.output)} output ·{" "}
              {fmt(r.totals.thinking)} thinking tokens reported this UTC month.
              Text-only paid equivalent {"$" + r.equivalent.toFixed(4)}. This
              comparison uses reported tokens.
            </p>
            {r.byStudio.map((x) => (
              <small key={x.studio}>
                {x.studio} · {x.n} calls · average {x.input ?? "—"} in /{" "}
                {x.output ?? "—"} out
              </small>
            ))}
            <p>
              Cache hit rate{" "}
              {Math.round((100 * r.events.hits) / (r.events.jobs || 1))}%.
              Estimated cost per free call $0. At {g.rpd} requests per day, 30
              days support at most {g.rpd * 30} single passes or{" "}
              {Math.floor((g.rpd * 30) / 4)} four-pass runs before retries. This
              cannot cover all advertised tiers.
            </p>
            <h3>Hypothetical sales at current test plans</h3>
            <div className="row wrap">
              {Object.entries({
                fee: "Fee %",
                fixed: "Fee per sale $",
                base: "Monthly fixed costs $",
              }).map(([k, title]) => (
                <label key={k}>
                  {title}
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={inputs[k]}
                    onChange={(e) =>
                      adjust({ ...inputs, [k]: Math.max(0, +e.target.value) })
                    }
                  />
                </label>
              ))}
            </div>
            <p>
              One sale per assigned paid account · gross {money(gross)} · fees{" "}
              {money(fees)} · margin{" "}
              {gross ? ((profit / gross) * 100).toFixed(1) + "%" : "—"} · profit{" "}
              {money(profit)}. Break-even gross{" "}
              {inputs.fee < 100
                ? money(
                    (inputs.base + (r.total - r.counts.Free) * inputs.fixed) /
                      (1 - inputs.fee / 100),
                  )
                : "—"}
              . No changes to billing.
            </p>
          </>
        )}
        {tab === "Audit" && (
          <>
            {r.ledger.map((x, i) => (
              <small key={i}>
                {new Date(x.at).toLocaleString()} · {x.name} · {x.action}{" "}
                {x.detail}
              </small>
            ))}
          </>
        )}
      </fieldset>
    </>
  );
}
export function Device() {
  const { user, refresh, setDialog } = useApp(),
    [busy, run] = useTask();
  return (
    <Modal title="Owner dashboard" wide={user.admin}>
      {user.admin ? (
        <Dashboard />
      ) : user.signedIn ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const code = e.target.code.value.trim();
            run(async () => {
              await api("admin/unlock", { code });
              await refresh();
            });
          }}
        >
          <p>
            Enter the private owner code printed in the local server window.
            Access lasts up to eight hours on this sign-in. Keep the code
            private.
          </p>
          <label>
            Private owner code
            <input
              required
              type="password"
              name="code"
              maxLength="12"
              autoComplete="off"
            />
          </label>
          <button className="primary" disabled={busy}>
            Unlock dashboard
          </button>
        </form>
      ) : (
        <button className="primary" onClick={() => setDialog({ type: "auth" })}>
          Sign in
        </button>
      )}
    </Modal>
  );
}
