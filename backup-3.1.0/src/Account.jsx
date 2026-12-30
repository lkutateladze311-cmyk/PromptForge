import { Preferences } from "./Team.jsx";
import { useState, useEffect } from "react";
import {
  LogOut,
  UserRound,
  ShieldCheck,
  Waypoints,
  SpellCheck,
  KeyRound,
  ArrowRight,
} from "./vendor/icons.mjs";
import { useApp, useTask } from "./hooks.js";
import { Progress } from "./ui.jsx";
import { Connections } from "./Providers.jsx";
import { api, announceSession } from "./client.js";

function Router() {
  const { user, refresh, notify } = useApp(),
    [busy, run] = useTask(),
    [p, set] = useState({
      manual: "",
      preferred: "",
      optimization: "Balanced",
      ...user.prefs,
    });
  if (!user.features.manual)
    return (
      <p>
        Automatic ·{" "}
        {user.plan === "Free"
          ? "Hydrogen for general and technical work."
          : "Hydrogen for technical work and Helium for creative direction."}{" "}
        You can keep editing locally when capacity runs out.
      </p>
    );
  const select = (key, label, list, empty) => (
    <label>
      {label}
      <select
        value={p[key]}
        onChange={(e) => set({ ...p, [key]: e.target.value })}
      >
        {empty && <option value="">{empty}</option>}
        {list.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="stack">
      {select("manual", "Model", user.models, "Automatic")}
      {!p.manual && (
        <>
          {select("optimization", "Optimize for", [
            "Balanced",
            "Fastest",
            "Lowest Cost",
            "Best Quality",
          ])}
          {select("preferred", "Preferred model", user.models, "No preference")}
        </>
      )}
      <small>
        {user.models.length === 1
          ? "Your plan has one model."
          : "Automatic routing considers the task, your preference, and available models."}{" "}
        Manual mode uses only your chosen model.
      </small>
      <button
        className="secondary"
        disabled={busy}
        onClick={() =>
          run(async () => {
            await api("router", { ...p, owner: user.name });
            await refresh();
            notify("Routing saved");
          })
        }
      >
        Save routing
      </button>
    </div>
  );
}
export function Settings() {
  const { user, device, go, setDialog, settings, update, refresh } = useApp(),
    [busy, run] = useTask();
  const logout = (all) =>
    run(async () => {
      await api(all ? "logout-all" : "logout", { owner: user.name });
      try {
        sessionStorage.removeItem("pf2.tab." + user.name);
      } catch {
        /* Storage blocked. */
      }
      announceSession();
      await refresh();
    });
  return (
    <>
      <h1>Settings</h1>
      <p>Manage writing preferences, account access, and AI.</p>
      <div className="row wrap tools30">
        {device && (
          <button
            className="secondary"
            onClick={() => setDialog({ type: "device" })}
          >
            <KeyRound />
            Owner dashboard
          </button>
        )}
        {user.signedIn && (
          <button
            className="secondary"
            onClick={() => setDialog({ type: "team" })}
          >
            Team workspace
          </button>
        )}
      </div>
      <Connections />
      <div className="panels">
        <section>
          <h2>
            <UserRound />
            Account
          </h2>
          {user.signedIn ? (
            <>
              <p>
                {user.email || user.name} · {user.plan}
                <br />
                <small>
                  {user.localAccount
                    ? "Local username · " + user.name
                    : "Account ID · " + user.name}
                </small>
              </p>
              <p>
                {user.remaining} of {user.limit} AI credits available
              </p>
              <div className="stack">
                <button className="secondary" onClick={() => go("pricing")}>
                  Manage plan
                </button>
                {user.localAccount && (
                  <button
                    className="secondary"
                    onClick={() =>
                      setDialog({ type: "auth", initial: "change" })
                    }
                  >
                    <KeyRound />
                    Change password
                  </button>
                )}
                <button disabled={busy} onClick={() => logout(false)}>
                  <LogOut />
                  Sign out
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    if (confirm("Sign out on all devices?")) logout(true);
                  }}
                >
                  Sign out everywhere
                </button>
              </div>
            </>
          ) : (
            <>
              <p>
                Guest workspace · Projects stay in this browser. Sign in to keep
                projects and history in your account.
              </p>
              <button
                className="secondary"
                onClick={() => setDialog({ type: "auth" })}
              >
                Sign in or register <ArrowRight />
              </button>
            </>
          )}
        </section>
        <section>
          <h2>
            <SpellCheck />
            Writing defaults
          </h2>
          <p>
            Fix common English typing mistakes in your brief. Use the spelling
            button to check manually.
          </p>
          <label className="row">
            Autocorrect
            <input
              className="switch"
              type="checkbox"
              checked={settings.autocorrect}
              onChange={(e) => update({ autocorrect: e.target.checked })}
            />
          </label>
          <label>
            Personal dictionary
            <textarea
              rows={3}
              value={settings.dictionary}
              placeholder="Words to ignore, separated by commas"
              onChange={(e) => update({ dictionary: e.target.value })}
            />
          </label>
        </section>
        <section>
          <h2>
            <Waypoints />
            AI router
          </h2>
          {user.signedIn ? (
            <Router key={user.plan} />
          ) : (
            <>
              <p>
                Sign in to choose automatic or manual routing for account
                improvements. Your local builder works offline.
              </p>
              <button
                className="secondary"
                onClick={() => setDialog({ type: "auth" })}
              >
                Sign in
              </button>
            </>
          )}
        </section>
        <section>
          <h2>
            <ShieldCheck />
            Provider status
          </h2>
          <b>Google Gemini · Free only</b>
          <p>
            {user.aiReady
              ? "Enabled within verified free model limits."
              : "Paused. The local prompt builder is available."}
          </p>
          <small>
            Separate Google quotas apply across all accounts. Google may review
            free-tier content and use it to improve products. Keep sensitive
            details out of prompts.
          </small>
        </section>
        <Preferences />
      </div>
    </>
  );
}
export function Plans() {
  const { user, billing, plans, setDialog, refresh } = useApp(),
    [busy, run] = useTask(),
    [tries, tick] = useState(0);
  const payment = new URLSearchParams(location.search).get("payment");
  const change =
    billing.subscription && billing.subscription.status !== "canceled";
  useEffect(() => {
    if (payment === "pending" && !billing.confirmed && tries < 8) {
      const t = setTimeout(() => {
        run(refresh);
        tick(tries + 1);
      }, 2500);
      return () => clearTimeout(t);
    }
  }, [payment, billing.confirmed, tries, refresh, run]);
  function buy(plan) {
    if (!user.signedIn) return setDialog({ type: "auth" });
    if (
      change &&
      !confirm(
        "Change to " +
          plan.name +
          " for $" +
          (plan.cents / 100).toFixed(2) +
          " per month at renewal?",
      )
    )
      return;
    run(async () => {
      const r = await api("purchase", { plan: plan.name, owner: user.name });
      if (r.transaction)
        location.assign("/checkout?_ptxn=" + encodeURIComponent(r.transaction));
      else alert(r.message);
    });
  }
  const sandbox = billing.enabled.length > 0;
  const features = (p) => [
    p.limit.toLocaleString("en-US") +
      (p.seats > 1 ? " shared credits" : " AI credits"),
    "All four studios",
    p.manual ? "Manual + auto" : "Automatic AI routing",
    p.passes === 1 ? "Single-pass editing" : "Up to " + p.passes + " passes",
    p.templates
      ? p.templates + " templates"
      : p.seats > 1
        ? "All + shared templates"
        : "All templates",
    p.projects ? p.projects + " projects" : "Unlimited projects*",
    p.seats > 1 ? "5 team seats" : "1 personal seat",
  ];
  return (
    <div className="pricing30">
      <h1>Choose your plan</h1>
      <p>Create better prompts with tools designed for your workflow.</p>
      <div className="strip30">
        {sandbox
          ? "Sandbox checkout only. No real payments."
          : "Paid plans are coming soon. You can continue using PromptForge Free."}
      </div>
      {payment && sandbox && (
        <p>
          {billing.confirmed
            ? "Verified sandbox payment."
            : "Awaiting a verified sandbox event."}
        </p>
      )}
      <div className="cards30">
        {plans.map((p) => {
          const active = user.signedIn && user.plan === p.name,
            ready = sandbox && billing.enabled.includes(p.name) && !user.admin;
          return (
            <article key={p.name} className={p.priority === 3 ? "popular" : ""}>
              <small>{p.badge || " "}</small>
              <h2>{p.name}</h2>
              <div className="price30">
                <b>{p.cents ? "$" + (p.cents / 100).toFixed(2) : "$0"}</b> /
                month
              </div>
              <button
                className={
                  p.priority === 3 || p.priority === 1 ? "primary" : "secondary"
                }
                disabled={
                  busy || active || (p.priority === 1 ? user.signedIn : !ready)
                }
                onClick={() =>
                  p.priority === 1
                    ? setDialog({ type: "auth", initial: "register" })
                    : buy(p)
                }
              >
                <Progress busy={busy}>
                  {active
                    ? "Current plan"
                    : p.priority === 1
                      ? user.signedIn
                        ? "Free"
                        : "Get started free"
                      : ready
                        ? "Test upgrade"
                        : "Coming soon"}
                </Progress>
              </button>
              <ul>
                {features(p).map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
      <p>* Storage safeguards apply. Credits do not reserve Google capacity.</p>
      {billing.portal && sandbox && (
        <div className="row wrap">
          {["portal", "cancel", "reconcile"].map((k) => (
            <button
              className="secondary"
              key={k}
              disabled={busy}
              onClick={() =>
                run(async () => {
                  if (
                    k === "cancel" &&
                    !confirm(
                      "Cancel the sandbox subscription at the next billing period?",
                    )
                  )
                    return;
                  const r = await api("billing/manage", {
                    action: k,
                    owner: user.name,
                  });
                  if (r.url) location.assign(r.url);
                  else {
                    alert(r.message);
                    await refresh();
                  }
                })
              }
            >
              {
                {
                  portal: "Sandbox portal",
                  cancel: "Schedule cancellation",
                  reconcile: "Refresh status",
                }[k]
              }
            </button>
          ))}
        </div>
      )}
      <details>
        <summary>Compare all features</summary>
        <div className="table30">
          <table>
            <thead>
              <tr>
                <th>Feature</th>
                {plans.map((p) => (
                  <th key={p.name}>{p.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries({
                Credits: (p) => p.limit,
                Passes: (p) => p.passes,
                Templates: (p) => p.templates ?? "All",
                Projects: (p) => p.projects ?? "Unlimited*",
                Versions: (p) => p.versions ?? "All",
                "Batch results": (p) => p.batch,
                Seats: (p) => p.seats,
                "Manual model": (p) => (p.manual ? "Yes" : "—"),
                Export: (p) => (p.priority > 1 ? "TXT, MD, JSON" : "TXT"),
              }).map(([k, value]) => (
                <tr key={k}>
                  <th>{k}</th>
                  {plans.map((p) => (
                    <td key={p.name}>{value(p)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <h2>Frequently asked questions</h2>
      {Object.entries({
        "What is an AI credit?":
          "One successful generation pass. Building prompts locally and exact cached answers are free.",
        "When do credits reset?":
          "Free and test allowances reset on the first day of each UTC month. Verified sandbox renewals follow the subscription period.",
        "What does a professional workflow cost?":
          "Two to four credits per prompt and variation. Check the total before you run it.",
        "Can I change plans?":
          "Paid checkout is closed for free testing. The owner can preview plans or grant temporary access.",
        "Can I cancel?":
          "There are no new live subscriptions in this version. Existing customers should use their original Paddle portal.",
        "Do I need an API key?": "No. The server owner manages the Gemini key.",
        "What happens at capacity?":
          "AI pauses and unused credits stay available through the current period. Local editing still works.",
        "How is data handled?":
          "Account projects use local SQLite. Only explicit AI requests send content to Google. Free-tier data may be reviewed. Avoid sensitive information.",
      }).map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
