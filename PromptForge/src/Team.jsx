import { useState, useEffect } from "react";
import { api } from "./client.js";
import { useApp, useTask } from "./hooks.js";
import { Modal, Copy } from "./ui.jsx";
import { blank } from "./prompts.mjs";
export function Team() {
  const { user, refresh, notify, replaceDraft, rows } = useApp();
  const [s, show] = useState(null),
    [busy, run] = useTask();
  const [failure, fail] = useState("");
  useEffect(() => {
    api("workspaces")
      .then(show)
      .catch((e) => fail(e.message));
  }, []);
  if (failure)
    return (
      <Modal title="Team workspace">
        <p>{failure}</p>
      </Modal>
    );
  const send = (data) =>
    run(async () => {
      const result = await api("workspaces", data);
      show(result.ok ? await api("workspaces") : result);
      await refresh();
      notify("Workspace updated");
    });
  const submit =
    (action, extra = {}) =>
    (e) => {
      e.preventDefault();
      const body = Object.fromEntries(new FormData(e.target));
      if (action === "share") {
        const r = rows.project.find((x) => x.id === body.item);
        if (!r) return;
        Object.assign(body, {
          studio: r.studio,
          title: r.title,
          body: r.prompt,
        });
      }
      if (action === "member") body.cap = body.cap === "" ? null : +body.cap;
      send({ ...body, action, ...extra });
    };
  const roles = s?.owner
    ? ["Editor", "Viewer", "Administrator"]
    : ["Editor", "Viewer"];
  return (
    <Modal title={s?.m?.name || "Team workspace"} wide>
      {s && (
        <fieldset disabled={busy} className="flow30">
          {!s.m ? (
            <>
              {s.paused ? (
                <p>
                  Workspace access paused. Ask the workspace owner to check
                  their plan.{" "}
                  <button
                    className="link"
                    onClick={() => send({ action: "leave" })}
                  >
                    Leave inactive team
                  </button>
                </p>
              ) : (
                <>
                  {s.eligible && (
                    <form className="row wrap" onSubmit={submit("create")}>
                      <label>
                        Workspace name
                        <input name="name" required maxLength="60" />
                      </label>
                      <button className="primary">Create workspace</button>
                    </form>
                  )}
                  <p>
                    Join with a private invitation tied to your existing account
                    ID. Active teams use a shared AI balance. Private projects
                    stay private.
                  </p>
                  <form className="row wrap" onSubmit={submit("accept")}>
                    <label>
                      Invitation code
                      <input name="code" required />
                    </label>
                    <button className="secondary">Accept invitation</button>
                  </form>
                </>
              )}
            </>
          ) : (
            <>
              <b>
                {s.m.role} · {s.members.length} / 5 seats · {user.remaining}{" "}
                credits available
              </b>
              {s.manage && (
                <>
                  <form className="row wrap" onSubmit={submit("invite")}>
                    <label>
                      Account ID
                      <input name="name" required />
                    </label>
                    <label>
                      Role
                      <select name="role">
                        {roles.map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </label>
                    <button className="primary">Create invitation</button>
                  </form>
                  {s.invite && (
                    <p className="notice">
                      Share privately within 24 hours · {s.invite}{" "}
                      <Copy text={s.invite} />
                    </p>
                  )}
                  <form className="flow30" onSubmit={submit("rules")}>
                    <label>
                      Brand, terminology, quality criteria and format
                      <textarea
                        name="rules"
                        defaultValue={s.m.rules}
                        maxLength={2000}
                      />
                    </label>
                    <label>
                      Preferred single-pass model
                      <select name="model" defaultValue={s.m.model}>
                        <option value="">Automatic</option>
                        {user.models.map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </label>
                    <button className="secondary">Save team defaults</button>
                  </form>
                </>
              )}
              {s.members.map((x) => (
                <details key={x.id}>
                  <summary>
                    {x.name} · {x.role} · {x.used} used ·{" "}
                    {x.cap ?? "Shared limit"}
                  </summary>
                  {s.manage && roles.includes(x.role) && (
                    <form
                      onSubmit={submit("member", { id: x.id })}
                      className="row wrap"
                    >
                      <label>
                        Role
                        <select name="role" defaultValue={x.role}>
                          {roles.map((r) => (
                            <option key={r}>{r}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Member cap
                        <input
                          name="cap"
                          type="number"
                          min="0"
                          max="3000"
                          defaultValue={x.cap ?? ""}
                        />
                      </label>
                      <button className="secondary">Apply</button>
                      <button
                        type="button"
                        className="link"
                        onClick={() => send({ action: "remove", id: x.id })}
                      >
                        Remove
                      </button>
                    </form>
                  )}
                </details>
              ))}
              <h3>Shared library</h3>
              {s.edit && rows.project.length > 0 && (
                <form className="row wrap" onSubmit={submit("share")}>
                  <label>
                    Saved prompt
                    <select name="item">
                      {rows.project.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Share as
                    <select name="type">
                      <option>project</option>
                      <option>template</option>
                    </select>
                  </label>
                  <label>
                    Folder
                    <input name="folder" />
                  </label>
                  <button className="secondary">Share a copy</button>
                </form>
              )}
              {!s.resources.length && (
                <p>No shared items yet. Save a project to share a copy.</p>
              )}
              {s.resources.map((x) => (
                <details key={x.id}>
                  <summary>
                    {x.folder || "Team"} / {x.title} · {x.type}
                  </summary>
                  <pre>{x.body}</pre>
                  <button
                    className="secondary"
                    onClick={() =>
                      replaceDraft(x.studio, {
                        ...blank(),
                        idea: x.body,
                        title: x.title,
                        output: x.body,
                      })
                    }
                  >
                    Open a copy
                  </button>
                  {s.edit && (s.manage || x.owner === s.m.account) && (
                    <button
                      className="link"
                      onClick={() => send({ action: "delete", id: x.id })}
                    >
                      Unshare
                    </button>
                  )}
                </details>
              ))}
              <details>
                <summary>Workspace activity</summary>
                {s.activity.map((x, i) => (
                  <p key={i}>
                    {new Date(x.at).toLocaleString()} · {x.name} · {x.action}{" "}
                    {x.detail}
                  </p>
                ))}
              </details>
              {!s.owner && (
                <button
                  className="link"
                  onClick={() => send({ action: "leave" })}
                >
                  Leave team
                </button>
              )}
            </>
          )}
        </fieldset>
      )}
    </Modal>
  );
}
export function Preferences() {
  const {
    user,
    settings,
    update,
    openProject,
    replaceDraft,
    studio,
    d,
    notify,
    refreshRows,
    rows,
  } = useApp();
  const [stats, set] = useState(null),
    [assets, list] = useState([]),
    [busy, run] = useTask(),
    [matches, found] = useState([]);
  const rank = user.features.priority;
  return (
    <section className="flow30">
      <h2>Prompt preferences</h2>
      <div className="row wrap">
        {[
          [
            "quality",
            "Default quality",
            rank > 1
              ? ["Balanced", "Quick", "Advanced"]
              : ["Balanced", "Quick"],
          ],
          [
            "start",
            "Starting studio",
            ["Last used", "general", "creative", "video", "game"],
          ],
        ].map(([k, label, values]) => (
          <label key={k}>
            {label}
            <select
              value={settings[k] || values[0]}
              onChange={(e) => update({ [k]: e.target.value })}
            >
              {values.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {[
        ["target", "Default target"],
        ["language", "Output language"],
      ].map(([k, label]) => (
        <label key={k}>
          {label}
          <input
            value={settings[k] || ""}
            placeholder="Automatic"
            maxLength="80"
            onChange={(e) => update({ [k]: e.target.value })}
          />
        </label>
      ))}
      {rank > 1 && (
        <label>
          Custom Gemini instructions
          <textarea
            value={settings.custom || ""}
            maxLength={2000}
            onChange={(e) => update({ custom: e.target.value })}
          />
        </label>
      )}
      {Object.entries({
        score: "Local quality score",
        save: "Save new history and AI results",
        ...(rank >= 4 ? { extended: "Allow extended output" } : {}),
      }).map(([key, title]) => (
        <label key={key} className="check30">
          <input
            type="checkbox"
            checked={settings[key] ?? key !== "extended"}
            onChange={(e) => update({ [key]: e.target.checked })}
          />
          {title}
        </label>
      ))}
      {user.signedIn && (
        <>
          {rank > 1 && (
            <details
              onToggle={(e) => {
                if (e.target.open) run(async () => list(await api("assets")));
              }}
            >
              <summary>My library</summary>
              {!assets.length && (
                <p>Save a preset or template from a studio result.</p>
              )}
              {assets.map((x) => (
                <p key={x.id}>
                  <button
                    className="link"
                    onClick={() =>
                      replaceDraft(
                        x.studio,
                        {
                          ...blank(),
                          title: x.title,
                          ...(x.type === "preset"
                            ? {
                                idea: studio === x.studio ? d.idea : "",
                                options: JSON.parse(x.body),
                              }
                            : { idea: x.body }),
                        },
                        true,
                      )
                    }
                  >
                    {x.title} · {x.type}
                  </button>{" "}
                  <button
                    disabled={busy}
                    onClick={() =>
                      run(async () =>
                        list(await api("assets", { remove: x.id })),
                      )
                    }
                  >
                    Delete
                  </button>
                </p>
              ))}
            </details>
          )}
          <details
            onToggle={(e) => {
              if (e.target.open) run(async () => set(await api("usage")));
            }}
          >
            <summary>Credit activity &amp; privacy</summary>
            {stats && (
              <>
                <p>
                  {stats.pending} pending · {stats.used} spent ·{" "}
                  {stats.remaining} available
                </p>
                {stats.stats.map((x) => (
                  <p key={x.studio}>
                    {x.studio} · {x.calls} jobs · {x.spent} credits · {x.hits}{" "}
                    cache hits
                  </p>
                ))}
                {stats.history.map((x, i) => (
                  <p key={i}>
                    {new Date(x.stamp).toLocaleDateString()} · {x.studio} ·{" "}
                    {x.state} · {x.spent}
                  </p>
                ))}
                {stats.events.map((x, i) => (
                  <p key={i}>
                    {x.stamp.slice(0, 10)} · {x.kind}
                  </p>
                ))}
                {stats.receipts.map((x) => (
                  <p key={x.txn}>Sandbox receipt · {x.txn}</p>
                ))}
              </>
            )}
            <button
              className="link"
              onClick={() => {
                if (
                  confirm(
                    "Erase your history, saved AI answers, cached matches and previous versions? Saved projects and usage counts stay.",
                  )
                )
                  run(async () => {
                    await api("privacy", { erase: true });
                    await refreshRows();
                    notify("History and caches cleared");
                  });
              }}
            >
              Clear history, versions and cache
            </button>
          </details>
          {user.embedding && (
            <details>
              <summary>Find related projects</summary>
              <p>
                Google Embedding 2 receives your query and excerpts from up to
                four recent projects. Up to five provider requests. Only for
                eligible adults. Avoid private content.
              </p>
              <button
                className="secondary"
                onClick={() => {
                  const query = prompt("Search phrase to send to Google");
                  if (
                    query &&
                    confirm(
                      "I am eligible and agree to share these excerpts with Google.",
                    )
                  )
                    run(async () => {
                      const r = await api("ai/assist", {
                        kind: "search",
                        query,
                        confirmed: true,
                      });
                      found(r.rows);
                      if (!r.rows.length) notify("Save a project first");
                    });
                }}
              >
                Search with Google
              </button>
              {matches.map((x) => (
                <button
                  className="link"
                  key={x.id}
                  onClick={() => {
                    const row = rows.project.find((t) => t.id === x.id);
                    if (row) openProject(row);
                  }}
                >
                  {x.title}
                </button>
              ))}
            </details>
          )}
        </>
      )}
    </section>
  );
}
