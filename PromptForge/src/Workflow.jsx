import { useState, useEffect } from "react";
import { ScriptSetup, ScriptResult } from "./ScriptStudio.jsx";
import { suggestFormat } from "./scripts.mjs";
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
function Activity({ phase }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = setInterval(
      () => setSeconds(Math.floor((Date.now() - start) / 1000)),
      1000,
    );
    return () => clearInterval(id);
  }, []);
  return (
    <div className="activity34">
      <progress aria-label="Working" />
      <div>
        <strong role="status">{phase || "Checking availability"}</strong> ·{" "}
        {seconds}s
        <small>
          Keep this tab open. Your result will appear here automatically.
        </small>
      </div>
    </div>
  );
}
export function Improve({ scriptBrief, savedScript }) {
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
  const writing = typeof scriptBrief === "string" || !!savedScript;
  const [brief, setBrief] = useState(scriptBrief ?? "");
  const [scriptCount, setScriptCount] = useState(
    savedScript?.result?.fileCount || 1,
  );
  const [task, setTask] = useState("create");
  const [profile, setProfile] = useState(savedScript?.profile || 0);
  const [previous, setPrevious] = useState(null);
  const invalidInput = writing && !brief.trim();
  const [format, setFormat] = useState(
    () =>
      savedScript?.format ||
      suggestFormat(studio, d.options.engine, scriptBrief),
  );
  const [quality, mode] = useState(
      writing
        ? "Balanced"
        : f.priority > 1 && settings.quality === "Advanced"
          ? "Advanced"
          : settings.quality === "Quick"
            ? "Quick"
            : "Balanced",
    ),
    [passes, setPasses] = useState(f.passes),
    [direction, set] = useState(writing ? "" : modes[studio].goals[0]),
    [manual, pin] = useState(writing ? "" : user.prefs?.manual || ""),
    [extra, edit] = useState(""),
    [variations, vary] = useState(1),
    [fresh, force] = useState(false),
    [consent, accept] = useState(false),
    [result, show] = useState(savedScript?.result || null),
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
    writing ? brief : d.output,
    ...(quick ? "" : extra)
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
  ];
  const data = {
    ...(writing
      ? {
          script: format,
          scriptTask: task,
          scriptProfile: profile,
          scriptCount,
        }
      : {}),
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
  // Preview is strictly local: the estimate endpoint never dispatches to Gemini.
  useEffect(() => {
    if (quick || !user.signedIn || result || busy || invalidInput) return;
    let current = true;
    const timer = setTimeout(() => {
      api("ai/estimate", JSON.parse(sig))
        .then((q) => {
          if (current) price({ ...q, sig });
        })
        .catch(() => {}); // Explicit check reports validation errors.
    }, 400);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [sig, quick, user.signedIn, user.aiReady, busy, result, invalidInput]);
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
  const [failure, failed] = useState(null),
    [clock, tick] = useState(Date.now);
  const until = Math.max(
    estimate?.retryAt || 0,
    resume ? 0 : estimate?.minuteRetryAt || 0,
    failure?.sig === sig ? failure.retryAt || 0 : 0,
  );
  const wait =
    hit || quick ? 0 : Math.max(0, Math.ceil((until - clock) / 1000));
  useEffect(() => {
    if (!until || busy || result || quick || hit) return;
    let current = true;
    const timer = setInterval(() => {
      const now = Date.now();
      tick(now);
      if (now >= until) {
        clearInterval(timer);
        api("ai/estimate", JSON.parse(sig))
          .then((q) => {
            if (current) price({ ...q, sig });
          })
          .catch(() => {});
      }
    }, 500);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [until, sig, busy, result, quick, hit]);
  const can =
    quick ||
    hit ||
    ((estimate?.available ?? user.aiReady) && consent && !blocked && !wait);
  function inspect() {
    run(async () => {
      const q = await api("ai/estimate", data);
      price({ ...q, sig });
      if (q.cached) warn("");
    });
  }
  function send(resume = false) {
    if (busy || !can || invalidInput) return;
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
          if (
            !q.cached &&
            (!q.available ||
              q.retryAt > Date.now() ||
              (!resume && q.minuteRetryAt > Date.now()))
          ) {
            throw Object.assign(
              Error(
                "This route is temporarily unavailable. Check routing and retry when ready.",
              ),
              {
                retryAt: Math.max(
                  q.retryAt || 0,
                  resume ? 0 : q.minuteRetryAt || 0,
                ),
              },
            );
          }
          cacheOnly = !!(q.cached || hit);
          if (
            !q.cached &&
            !resume &&
            (q.capacity < total || (!user.full && q.remaining < total))
          )
            throw Error("This workflow exceeds available capacity or credits.");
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
        const view = writing
          ? {
              ...r,
              fileCount: scriptCount,
              ...(task !== "create" ? { previous: brief } : {}),
            }
          : r;
        show(view);
        setPrevious(null);
        if (writing && settings.save !== false)
          patch({ lastScript: { format, profile, result: view } });
        remember(null);
        if (!quick) await Promise.allSettled([refresh(), refreshRows()]);
      } catch (e) {
        tick(Date.now());
        failed({ sig, retryAt: e.retryAt });
        warn([e.model, e.code, e.message].filter(Boolean).join(" · "));
        if (!quick) {
          // Update the shared budget after unsuccessful provider attempts too.
          await Promise.allSettled([
            refresh(),
            api("ai/estimate", data).then((q) => price({ ...q, sig })),
          ]);
        }
      } finally {
        clearInterval(timer);
        progress("");
      }
    });
  }
  const text = result?.results[index];
  return (
    <Modal
      title={
        writing
          ? result
            ? result.fileCount > 1
              ? "Script workspace"
              : "Your script"
            : "Write script"
          : "Improve with AI"
      }
      wide
      locked={busy}
    >
      {writing && result ? (
        <ScriptResult
          result={result}
          format={format}
          profile={profile}
          close={() => setDialog(null)}
          onEdit={(edited) => {
            const updated = { ...result, edited };
            show(updated);
            if (settings.save !== false)
              patch({ lastScript: { format, profile, result: updated } });
          }}
          revise={(value) => {
            setPrevious({ result, format, profile });
            setBrief(value);
            setTask("refine");
            set("");
            accept(false);
            force(false);
            price(null);
            warn("");
            show(null);
          }}
          back={
            savedScript
              ? null
              : () => {
                  setPrevious({ result, format, profile });
                  show(null);
                  price(null);
                  accept(false);
                }
          }
        />
      ) : result ? (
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
          <fieldset
            className={writing ? "flow30 writing35" : "flow30"}
            disabled={busy}
          >
            {writing ? (
              <ScriptSetup
                fileCount={scriptCount}
                setFileCount={(n) => {
                  setScriptCount(n);
                  accept(false);
                  if (format === "luau" && n > 1) setProfile(0);
                }}
                format={format}
                changeFormat={(k) => {
                  setFormat(k);
                  setProfile(0);
                  accept(false);
                  if (task === "repair" && ["video", "dialogue"].includes(k))
                    setTask("refine");
                }}
                profile={profile}
                setProfile={(v) => {
                  setProfile(v);
                  accept(false);
                }}
                task={task}
                changeTask={(v) => {
                  setTask(v);
                  accept(false);
                }}
                brief={brief}
                update={(v) => {
                  setBrief(v);
                  accept(false);
                }}
                direction={direction}
                set={(v) => {
                  set(v);
                  accept(false);
                }}
                manual={manual}
                pin={(v) => {
                  pin(v);
                  accept(false);
                }}
              />
            ) : (
              <>
                <div className="workflowIntro33">
                  <strong>Choose your refinement</strong>
                  <span>
                    Quick stays on this device. Balanced uses one free provider
                    request. Advanced and Professional follow your plan limits.
                  </span>
                </div>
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
              </>
            )}
            {quick ? (
              <p>
                Remove duplicate words, fix common typos and tidy spacing on
                this device. Only the current prompt changes.
              </p>
            ) : (
              <>
                {!writing && (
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
                    {!writing && f.priority >= 4 && (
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
                )}
                {!writing && (
                  <>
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
                  </>
                )}
                <label className="check30 fresh35">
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
                    {!writing && (
                      <button className="link" onClick={() => mode("Quick")}>
                        Use Quick locally
                      </button>
                    )}{" "}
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
                {user.signedIn && !writing && (
                  <div className="row wrap">
                    <button className="link" onClick={inspect}>
                      {user.aiReady
                        ? "Check routing & cost"
                        : "Check saved results"}
                    </button>
                    {!writing && user.decision && !hit && user.aiReady && (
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
                        No exact cached match. Review the free project in
                        Settings.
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
                        This request exceeds the available quota or credit
                        balance.
                      </span>
                    )}
                  </div>
                )}
              </>
            )}
          </fieldset>
          {wait > 0 && (
            <div className="wait32">
              Checking availability again in {wait}s. Keep this tab open.{" "}
              {!writing && (
                <button
                  className="link"
                  onClick={() => {
                    mode("Quick");
                    warn("");
                  }}
                >
                  Use local cleanup
                </button>
              )}
            </div>
          )}
          {message && (!failure || failure.sig === sig) && (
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
          {busy && phase && <Activity phase={phase} />}
          {wait === 0 && until > 0 && !busy && !hit && !blocked && (
            <small role="status">Cooldown ended. Submit when ready.</small>
          )}
          <div className={"row wrap cost30" + (writing ? " send35" : "")}>
            {previous && !busy && (
              <button
                className="secondary"
                onClick={() => {
                  show(previous.result);
                  setScriptCount(previous.result.fileCount || 1);
                  setProfile(previous.profile);
                  setFormat(previous.format);
                  setPrevious(null);
                }}
              >
                Return to script
              </button>
            )}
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
                    invalidInput ||
                    (!quick && items.length * variations > f.batch) ||
                    (!hit && total > paceLimit && !allowWait)
                  }
                  onClick={() => send(!!message && last?.sig === sig)}
                >
                  {wait
                    ? "Wait " + wait + "s"
                    : hit
                      ? "Reuse result"
                      : message && last?.sig === sig
                        ? "Resume"
                        : quick
                          ? "Clean up"
                          : writing
                            ? scriptCount > 1
                              ? {
                                  create: "Generate",
                                  repair: "Fix",
                                  refine: "Revise",
                                }[task] +
                                " " +
                                scriptCount +
                                " scripts"
                              : task === "repair"
                                ? "Fix script"
                                : task === "refine"
                                  ? "Revise script"
                                  : "Generate script"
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
