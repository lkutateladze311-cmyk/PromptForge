import { useState } from "react";
import { clean } from "./cleanup.mjs";
import { api, download } from "./client.js";
import { useApp, useTask } from "./hooks.js";
import { Modal, Copy } from "./ui.jsx";
import { Compare } from "./Review.jsx";
import { assess } from "./quality.mjs";
import { modes } from "./prompts.mjs";
export function Quality({ studio, text, original }) {
  const a = assess(studio, text),
    b = assess(studio, original || "");
  return (
    <details className="score30">
      <summary>
        Local quality check · {original ? b.score + " → " : ""}
        {a.score}/100 · ~{Math.ceil(text.length / 4)} tokens
      </summary>
      <p>
        Heuristic based on visible words and structure. It cannot verify factual
        accuracy.
      </p>
      {a.yes.length > 0 && <p>Found {a.yes.join(", ").toLowerCase()}.</p>}
      {a.missing.map((x) => (
        <p key={x}>{x}</p>
      ))}
    </details>
  );
}
const director = {
  game: "Game architect",
  general: "Writing director",
  creative: "Art director",
  video: "Cinematic director",
};
export function Improve() {
  const {
      user,
      d,
      studio,
      patch,
      setDialog,
      go,
      refresh,
      refreshRows,
      settings,
    } = useApp(),
    f = user.features;
  const [quality, mode] = useState(
      f.priority > 1 && settings.quality === "Advanced"
        ? "Advanced"
        : settings.quality === "Quick"
          ? "Quick"
          : "Balanced",
    ),
    [passes, setPasses] = useState(f.passes),
    [direction, set] = useState(modes[studio].goals[0]),
    [manual, pin] = useState(user.prefs?.manual || ""),
    [extra, edit] = useState(""),
    [variations, vary] = useState(1),
    [fresh, force] = useState(false),
    [consent, accept] = useState(false),
    [result, show] = useState(null),
    [index, select] = useState(0),
    [phase, progress] = useState(""),
    [message, warn] = useState(""),
    [thinking, reason] = useState("low"),
    [quote, price] = useState(null);
  const [busy, run] = useTask(),
    [last, remember] = useState(null),
    [allowWait, pace] = useState(false);
  const quick = quality === "Quick",
    count = quality === "Professional" ? passes : 1;
  const items = [
    d.output,
    ...(quick ? "" : extra)
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
  ];
  const data = {
    allowWait,
    studio,
    items,
    quality,
    passes: count,
    direction,
    variations: quick ? 1 : variations,
    fresh,
    save: settings.save !== false,
    manual: !quick && count === 1 ? manual : "",
    custom: f.priority > 1 ? settings.custom || "" : "",
    target: d.options.target || d.options.engine || settings.target || "",
    format: d.options.format || "",
    language: d.options.language || settings.language || "",
    thinking,
    length: settings.extended && f.priority >= 4 ? "Extended" : "",
    scope: user.scope,
    owner: user.name,
  };
  const sig = JSON.stringify(data),
    total = quick ? 0 : count * items.length * variations,
    estimate = quote?.sig === sig ? quote : null;
  const cost = estimate?.cached || user.full ? 0 : total;
  const paceLimit = estimate?.minuteLimit || 5;
  const hit = estimate?.cached;
  const resume = !!message && last?.sig === sig;
  const blocked =
    !quick &&
    !hit &&
    !resume &&
    estimate &&
    (estimate.capacity < total ||
      !estimate.available ||
      (!user.full && estimate.remaining < total));
  const can =
    quick ||
    hit ||
    ((estimate?.available ?? user.aiReady) && consent && !blocked);
  function inspect() {
    run(async () => {
      const q = await api("ai/estimate", data);
      price({ ...q, sig });
      if (q.cached) warn("");
    });
  }
  function send(resume = false) {
    if (busy || !can) return;
    run(async () => {
      warn("");
      progress("Checking the brief");
      const id = resume && last?.sig === sig ? last.id : crypto.randomUUID();
      remember({ sig, id });
      let timer,
        cacheOnly = false;
      try {
        if (!quick) {
          const q = await api("ai/estimate", data);
          price({ ...q, sig });
          cacheOnly = !!(q.cached || hit);
          if (
            !q.cached &&
            !resume &&
            (q.capacity < total || (!user.full && q.remaining < total))
          )
            throw Error(
              "This workflow exceeds available capacity or credits. Try one pass or Quick.",
            );
          if (estimate?.cached && !q.cached)
            throw Error(
              "The cached result expired. Check the new credit cost before confirming.",
            );
          progress(cacheOnly ? "Reading local cache" : "Selecting a model");
          timer = setInterval(
            () =>
              api("ai/status?id=" + id)
                .then((x) => progress(x.phase))
                .catch(() => {}),
            850,
          );
        }
        const r = quick
          ? {
              results: [clean(d.output)],
              model: "Local cleanup",
              creditsUsed: 0,
            }
          : await api("improve", {
              ...data,
              id,
              resume,
              authorized: cacheOnly ? 0 : total,
              confirmed: !cacheOnly && consent,
            });
        select(0);
        show(r);
        remember(null);
        if (!quick) await Promise.all([refresh(), refreshRows()]);
      } catch (e) {
        warn(e.message);
      } finally {
        clearInterval(timer);
        progress("");
      }
    });
  }
  const text = result?.results[index];
  return (
    <Modal title="Improve with AI" wide locked={busy}>
      {result ? (
        <>
          <div className="row wrap">
            {result.results.map((_, i) => (
              <button
                key={i}
                className={index === i ? "primary" : "secondary"}
                onClick={() => select(i)}
              >
                Result {i + 1}
              </button>
            ))}
          </div>
          <Compare
            before={items[Math.floor(index / variations)] || d.output}
            after={text}
          />
          {settings.score !== false && (
            <Quality
              studio={studio}
              text={text}
              original={items[Math.floor(index / variations)]}
            />
          )}
          <p>
            {result.cached ? "Saved result" : result.model} ·{" "}
            {result.creditsUsed} credits used
          </p>
          <div className="row wrap">
            <button
              className="secondary"
              onClick={() => {
                show(null);
                price(null);
              }}
            >
              Back
            </button>
            <Copy text={text} />
            <button
              className="secondary"
              onClick={() => download(text, d.title || studio)}
            >
              Download
            </button>
            <button
              className="primary"
              onClick={() => {
                patch({
                  output: text,
                  source: d.source || JSON.stringify([d.idea, d.options]),
                });
                setDialog(null);
              }}
            >
              Use this result
            </button>
          </div>
        </>
      ) : (
        <>
          <fieldset className="flow30" disabled={busy}>
            <div className="filters wrap">
              {[
                "Quick",
                "Balanced",
                ...(f.priority > 1 ? ["Advanced"] : []),
                ...(f.passes > 1 ? ["Professional"] : []),
              ].map((k) => (
                <button
                  key={k}
                  aria-pressed={quality === k}
                  onClick={() => mode(k)}
                >
                  {k}
                </button>
              ))}
            </div>
            {quick ? (
              <p>
                Remove duplicate words, fix common typos and tidy spacing on
                this device. Only the current prompt changes.
              </p>
            ) : (
              <>
                <div className="row wrap">
                  {quality === "Professional" && (
                    <label>
                      {director[studio]}
                      <select
                        value={passes}
                        onChange={(e) => setPasses(+e.target.value)}
                      >
                        {Array.from({ length: f.passes - 1 }, (_, i) => (
                          <option value={i + 2} key={i}>
                            {i + 2} passes
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {f.manual && count === 1 && (
                    <label>
                      Model
                      <select
                        value={manual}
                        onChange={(e) => pin(e.target.value)}
                      >
                        <option value="">Automatic</option>
                        {user.models.map((m) => (
                          <option key={m}>{m}</option>
                        ))}
                      </select>
                    </label>
                  )}
                  {f.priority >= 4 && (
                    <>
                      <label>
                        Reasoning
                        <select
                          value={thinking}
                          onChange={(e) => reason(e.target.value)}
                        >
                          {["low", "medium", "high"].map((t) => (
                            <option key={t}>{t}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Variations
                        <select
                          value={variations}
                          onChange={(e) => vary(+e.target.value)}
                        >
                          {[1, 2, 3, 4].map((i) => (
                            <option key={i}>{i}</option>
                          ))}
                        </select>
                      </label>
                    </>
                  )}
                </div>
                <label>
                  Editing direction
                  <textarea
                    value={direction}
                    rows="2"
                    maxLength="500"
                    onChange={(e) => set(e.target.value)}
                  />
                </label>
                <div className="filters wrap">
                  {modes[studio].goals.map((x) => (
                    <button
                      key={x}
                      aria-pressed={direction === x}
                      onClick={() => set(x)}
                    >
                      {x}
                    </button>
                  ))}
                </div>
                {f.batch > 1 && (
                  <details>
                    <summary>Batch · up to {f.batch} results</summary>
                    <label>
                      Additional prompts, one per line
                      <textarea
                        rows="3"
                        value={extra}
                        onChange={(e) => edit(e.target.value)}
                      />
                    </label>
                  </details>
                )}
                <label className="check30">
                  <input
                    type="checkbox"
                    checked={fresh}
                    onChange={(e) => force(e.target.checked)}
                  />{" "}
                  Regenerate even if cached
                </label>
                {hit ? (
                  <p className="reuse31">
                    Exact match found on this computer. Reuse the saved answer
                    without sending your prompt to Google.
                  </p>
                ) : user.signedIn && (estimate?.available ?? user.aiReady) ? (
                  <>
                    <p className="aiPrivacy">
                      Gemini free tier · Google may use and review prompts to
                      improve products. Leave out confidential and personal
                      information. Only use for eligible professional work.{" "}
                      {user.team?.rules && "Workspace guidelines are included."}
                    </p>
                    <label className="check30">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => accept(e.target.checked)}
                      />{" "}
                      I am 18+ in an eligible region and agree to send this
                      content to Google.
                    </label>
                  </>
                ) : (
                  <div className="notice">
                    {estimate && user.aiReady
                      ? "The selected route is unavailable."
                      : "AI is paused."}{" "}
                    <button className="link" onClick={() => mode("Quick")}>
                      Use Quick locally
                    </button>{" "}
                    <button
                      className="link"
                      onClick={() =>
                        user.signedIn
                          ? go("settings")
                          : setDialog({ type: "auth" })
                      }
                    >
                      {user.signedIn ? "Open settings" : "Sign in"}
                    </button>
                  </div>
                )}
                {user.signedIn && (
                  <div className="row wrap">
                    <button className="link" onClick={inspect}>
                      {user.aiReady
                        ? "Check routing & cost"
                        : "Check saved results"}
                    </button>
                    {user.decision && !hit && user.aiReady && (
                      <button
                        disabled={!consent}
                        className="link"
                        onClick={() =>
                          run(async () =>
                            warn(
                              "Decision 2 classified the brief as " +
                                (
                                  await api("ai/assist", {
                                    kind: "classify",
                                    query: d.output.trim().slice(0, 2300),
                                    confirmed: true,
                                  })
                                ).category +
                                ".",
                            ),
                          )
                        }
                      >
                        Classify · 1 provider request
                      </button>
                    )}
                  </div>
                )}
                {estimate && (
                  <div className="quote31" role="status">
                    <strong>
                      {hit
                        ? "Saved result"
                        : !estimate.available
                          ? "No available route"
                          : "Estimated usage"}
                    </strong>
                    {estimate.available &&
                      !hit &&
                      estimate.routes.map((route) => (
                        <span key={route}>
                          {route
                            .replaceAll("gemini-4-", "")
                            .replaceAll("gemini-", "")}
                        </span>
                      ))}
                    {!estimate.available && !hit && (
                      <span>
                        No exact cached match. Try local cleanup or review the
                        free project in Settings.
                      </span>
                    )}
                    {(estimate.available || hit) && (
                      <span>
                        {estimate.requests} provider{" "}
                        {estimate.requests === 1 ? "request" : "requests"} ·{" "}
                        {estimate.capacity} left today ·{" "}
                        {estimate.remainingMinute} left this minute
                      </span>
                    )}
                    {blocked && estimate.available && (
                      <span>
                        Reduce the number of passes or try Quick. This exceeds
                        the available quota or credit balance.
                      </span>
                    )}
                  </div>
                )}
              </>
            )}
          </fieldset>
          {message && (
            <p role="alert" className="notice">
              {message}
            </p>
          )}
          {!hit && total > paceLimit && (
            <label className="check30 pace30">
              <input
                type="checkbox"
                checked={allowWait}
                onChange={(e) => pace(e.target.checked)}
              />
              Allow a longer batch with pauses between minute windows. Daily
              limits still apply.
            </label>
          )}
          {!quick && items.length * variations > f.batch && (
            <p role="alert">
              Limit this batch to {f.batch} results, including variations.
            </p>
          )}
          <div className="row wrap cost30">
            <small>
              {hit
                ? "Saved on device"
                : quick
                  ? "On device"
                  : user.full
                    ? "Owner · quota applies"
                    : (user.remaining ?? 0) + " credits available"}
              {!quick && !hit
                ? " · " +
                  total +
                  (total === 1 ? " planned pass" : " planned passes")
                : ""}
            </small>
            {busy ? (
              <>
                <span role="status">{phase}</span>
                <button
                  className="secondary"
                  onClick={() =>
                    last && api("ai/cancel", { id: last.id }).catch(() => {})
                  }
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                {count > 1 && (
                  <button className="link" onClick={() => mode("Balanced")}>
                    Use one pass
                  </button>
                )}
                <button
                  className="primary"
                  disabled={
                    !can ||
                    (!quick && items.length * variations > f.batch) ||
                    (!hit && total > paceLimit && !allowWait)
                  }
                  onClick={() => send(!!message && last?.sig === sig)}
                >
                  {hit
                    ? "Reuse result"
                    : message && last?.sig === sig
                      ? "Resume"
                      : quick
                        ? "Clean up"
                        : "Improve prompt"}{" "}
                  · {cost} credit{cost === 1 ? "" : "s"}
                </button>
              </>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
export function ResultTools() {
  const { d, user, studio, patch, notify } = useApp(),
    [versions, open] = useState([]),
    [busy, run] = useTask();
  const p = user.features.priority;
  const save = (type) =>
    run(async () => {
      const title = prompt("Name this " + type, d.title || "");
      if (!title) return;
      await api("assets", {
        type,
        studio,
        body: type === "preset" ? JSON.stringify(d.options) : d.output,
        title,
      });
      notify("Saved in Settings → My library");
    });
  return (
    <div>
      {p > 1 && (
        <div className="row wrap extras30">
          <button
            onClick={() =>
              download(
                "# " + (d.title || "Prompt") + "\n\n" + d.output,
                d.title || studio,
                "md",
              )
            }
          >
            Markdown
          </button>
          <button
            onClick={() =>
              download(
                JSON.stringify(
                  {
                    studio,
                    idea: d.idea,
                    prompt: d.output,
                    options: d.options,
                  },
                  null,
                  2,
                ),
                d.title || studio,
                "json",
              )
            }
          >
            JSON
          </button>
          <button disabled={busy} onClick={() => save("preset")}>
            Save preset
          </button>
          {p >= 3 && (
            <button disabled={busy} onClick={() => save("template")}>
              Save template
            </button>
          )}
          {d.id && (
            <button
              onClick={() =>
                run(async () => {
                  const x = await api(
                    "versions?id=" + encodeURIComponent(d.id),
                  );
                  open(x);
                  if (!x.length) notify("No previous versions yet");
                })
              }
            >
              Versions
            </button>
          )}
        </div>
      )}
      {versions.length > 0 && (
        <details open>
          <summary>Previous versions</summary>
          {versions.map((v) => (
            <details key={v.at}>
              <summary>{new Date(v.at).toLocaleString()}</summary>
              <pre>{v.prompt}</pre>
              <button
                className="secondary"
                onClick={() => {
                  patch({ output: v.prompt });
                  open([]);
                }}
              >
                Restore text
              </button>
            </details>
          ))}
        </details>
      )}
    </div>
  );
}
