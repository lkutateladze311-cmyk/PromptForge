import { useState, useRef, useEffect } from "react";
import {
  ChevronDown,
  SlidersHorizontal,
  Dices,
  Download,
  Save,
  Undo2,
  SpellCheck,
  Check,
  ArrowRight,
  WandSparkles,
  Plus,
  X,
  RotateCcw,
} from "./vendor/icons.mjs";
import {
  IconButton,
  Copy,
  Mode,
  Modal,
  Progress,
  Library,
  Projects,
} from "./ui.jsx";
import { useApp, useTask } from "./hooks.js";
import { modes, build, fields, fromTemplate } from "./prompts.mjs";
import { Review, ResultViews } from "./Review.jsx";
import { previous } from "./editing.mjs";
import { ResultTools } from "./Workflow.jsx";
import { extras } from "./quality.mjs";
import { templates, spelling, storeRow, download } from "./client.js";

const quickFields = {
  general: ["tone", "format", "language"],
  creative: ["style", "format", "lighting"],
  video: ["duration", "aspect", "style"],
  game: ["engine", "device", "genre"],
};
function QuickControls({ studio, d, patch }) {
  return (
    <div className="quickControls" role="group" aria-label="Prompt options">
      {quickFields[studio].map((key) => {
        const [, name, raw] = fields[studio].find(([k]) => k === key);
        const value = d.options[key] || "";
        const choices = raw.split("|");
        if (value && !choices.includes(value)) choices.unshift(value);
        const format = (v) =>
          key === "duration" && /^\d+$/.test(v) ? v + " seconds" : v;
        const title =
          key === "duration"
            ? "Duration"
            : key === "device"
              ? "Platform"
              : name;
        return (
          <label
            className={value ? "hasValue" : ""}
            title={value ? title + " · " + format(value) : title}
            key={key}
          >
            <span>{value ? format(value) : title}</span>
            <ChevronDown />
            <select
              aria-label={title}
              value={value}
              onChange={(e) =>
                patch({ options: { ...d.options, [key]: e.target.value } })
              }
            >
              <option value="">{title} · Auto</option>
              {choices.map((v) => (
                <option key={v} value={v}>
                  {format(v)}
                </option>
              ))}
            </select>
          </label>
        );
      })}
    </div>
  );
}

function Options({ studio, d, patch }) {
  const { user } = useApp();
  return (
    <div className="options">
      <div className="row">
        <h3>{modes[studio].label} settings</h3>
        <button className="link" onClick={() => patch({ options: {} })}>
          <RotateCcw />
          Reset fields
        </button>
      </div>
      <div className="fieldgrid">
        {[
          ...fields[studio],
          ...(user.features.priority > 1
            ? extras[studio].filter(
                ([k]) =>
                  user.features.priority >= 3 ||
                  !["scenes", "clip", "mode"].includes(k),
              )
            : []),
        ].map(([k, label, choices]) => {
          const props = {
            value: d.options[k] || "",
            onChange: (e) =>
              patch({ options: { ...d.options, [k]: e.target.value } }),
            placeholder: choices ? "Choose or type…" : "Optional",
            maxLength: choices ? 200 : 3500,
          };
          return (
            <label className={choices ? "" : "span"} key={k}>
              {label}
              {choices ? (
                <>
                  <input list={studio + k} {...props} />
                  <datalist id={studio + k}>
                    {choices.split("|").map((v) => (
                      <option key={v} value={v} />
                    ))}
                  </datalist>
                </>
              ) : (
                <textarea rows={2} {...props} />
              )}
            </label>
          );
        })}
      </div>
    </div>
  );
}

function Pen() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m3.5 20.5 1.2-5.3 12-12a2.2 2.2 0 0 1 3.1 0l1 1a2.2 2.2 0 0 1 0 3.1l-12 12-5.3 1.2ZM15 5l4 4" />
    </svg>
  );
}
// Render known section headers as plain React nodes. The saved, copied and
// downloaded text stays identical to the prompt in the editor.
function ResponseText({ value }) {
  return (
    <div className="readResult" aria-label="Prompt result">
      {value.split(/\n{2,}/).map((part, i) => {
        const lines = part.split("\n");
        const section =
          lines.length > 1 && /^[A-Za-z][A-Za-z &]{1,30}$/.test(lines[0]);
        return (
          <div key={i}>
            {section && <strong>{lines[0]}</strong>}
            {section ? lines.slice(1).join("\n") : part}
          </div>
        );
      })}
    </div>
  );
}
export function Studio() {
  const {
    studio,
    changeStudio,
    user,
    refresh,
    d,
    patch,
    setDialog,
    replaceDraft,
    settings,
    notify,
    log,
    openOptions,
    toggleOptions,
  } = useApp();
  const input = useRef(),
    result = useRef(),
    timer = useRef(),
    fileInput = useRef(),
    [large, enlarge] = useState(false),
    [busyFile, reading] = useState(false),
    manual = useRef(false),
    [view, choose] = useState("Prompt"),
    [editingBrief, setEditingBrief] = useState(false),
    [editingResult, setEditingResult] = useState(false),
    [correction, fix] = useState(),
    [suggest, suggestWord] = useState(null);
  const active = modes[studio];
  useEffect(() => () => clearTimeout(timer.current), []);
  function correct(node, manual = false) {
    clearTimeout(timer.current);
    if (!node || node.disabled) return node?.value;
    const text = node.value,
      ignored = new Set(settings.dictionary.toLowerCase().split(/[\s,]+/));
    const { edits, words } = spelling.scan(text, ignored);
    if (edits.length) {
      const { value, start, end } = spelling.replace(
        text,
        edits,
        node.selectionStart,
        node.selectionEnd,
      );
      fix({ before: text, after: value });
      patch({ idea: value });
      requestAnimationFrame(() => {
        if (node.value === value) node.setSelectionRange(start, end);
      });
      return value;
    }
    if (manual)
      fetch("/english.txt")
        .then((r) => r.text())
        .then((raw) => {
          const dictionary = new Set(raw.split("\n"));
          for (const w of words.slice(0, 60)) {
            const items = spelling.alternatives(w.raw, dictionary);
            if (items.length) {
              suggestWord({ ...w, items, text });
              return;
            }
          }
          notify("No spelling changes found.");
        })
        .catch(() => notify("Dictionary unavailable.", true));
    return text;
  }
  async function importFile(file) {
    if (!file || busyFile) return;
    clearTimeout(timer.current);
    if (!/\.(txt|md|csv|json|markdown)$/i.test(file.name) || file.size > 48000)
      return notify("Choose a small .txt, .md, .csv or .json file.", true);
    reading(true);
    try {
      const text = (await file.text()).trim();
      if (!text || text.includes("\u0000"))
        return notify("This file has no readable text.", true);
      const idea = [d.idea.trimEnd(), text].filter(Boolean).join("\n\n");
      if (idea.length > 12000)
        return notify("The combined text exceeds 12,000 characters.", true);
      patch({ idea });
      fix(null);
      suggestWord(null);
      notify("Added text from " + file.name);
      requestAnimationFrame(() => {
        input.current?.focus();
        input.current?.setSelectionRange(idea.length, idea.length);
      });
    } catch {
      notify("Could not read this file.", true);
    } finally {
      reading(false);
    }
  }
  function generate(refine = false) {
    clearTimeout(timer.current);
    enlarge(false);
    const idea =
      settings.autocorrect && correction?.before !== d.idea
        ? correct(input.current)
        : d.idea;
    if (!idea?.trim()) {
      notify("Describe your idea first.", true);
      input.current.focus();
      return;
    }
    let output;
    try {
      output = build(studio, idea, {
        ...d.options,
        target: d.options.target || settings.target,
        language: d.options.language || settings.language,
      });
    } catch (e) {
      notify(e.message, true);
      return;
    }
    if (output.length > 30000) {
      notify("Shorten the brief or some of its fields.", true);
      return;
    }
    patch({
      output,
      idea,
      source: JSON.stringify([idea, d.options]),
    });
    if (refine === true) setDialog({ type: "improve" });
    toggleOptions(false);
    setEditingBrief(false);
    setEditingResult(false);
    choose("Prompt");
    manual.current = false;
    log(output, d.id ? idea : d.title || idea, { idea, options: d.options });
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      result.current?.focus({ preventScroll: true });
    });
  }
  function surprise() {
    const list = templates.filter(
      (t) =>
        !t.locked &&
        t.studio === studio &&
        t.title !== d.title &&
        !JSON.stringify(t.record).includes("["),
    );
    const item =
      list[Math.floor(Math.random() * list.length)] ||
      templates.find((t) => !t.locked && t.studio === studio);
    replaceDraft(studio, fromTemplate(item), false);
  }
  const count = Object.values(d.options).filter(Boolean).length;

  const changed = d.source && d.source !== JSON.stringify([d.idea, d.options]);
  const answered = !!(d.output || d.source);
  const briefVisible = !answered || editingBrief;
  function writeScript(useOutput = false) {
    clearTimeout(timer.current);
    const options = Object.entries(d.options)
      .filter(([, v]) => v)
      .map(([key, value]) => key + " = " + value);
    const brief = useOutput ? d.output : [d.idea.trim(), ...options].join("\n");
    if (brief.length > 30000)
      return notify(
        "Shorten the brief to 30,000 characters before writing a script.",
        true,
      );
    enlarge(false);
    setDialog({ type: "improve", scriptBrief: brief });
  }
  function editBrief() {
    setEditingBrief(true);
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      input.current?.focus({ preventScroll: true });
    });
  }
  function editOutput() {
    manual.current = false;
    choose("Prompt");
    setEditingResult(!editingResult);
  }
  function stepOutput(action) {
    manual.current = false;
    setEditingBrief(false);
    setEditingResult(false);
    toggleOptions(false);
    choose("Prompt");
    patch({}, action);
  }
  const headings = {
    general: "What will you create?",
    creative: "What do you want to capture?",
    video: "What scene do you imagine?",
    game: "What game will you build?",
  };
  const review = answered && !editingBrief && settings.score !== false;
  return (
    <div
      className={
        "workbench" +
        (answered ? " answered" : "") +
        (review ? " reviewing31" : "")
      }
    >
      {!answered && (
        <div className="intro">
          <img
            className="ribbon"
            src="/ribbon.webp"
            fetchPriority="high"
            alt=""
          />
          <h1>{headings[studio]}</h1>
        </div>
      )}
      <div className="maker">
        {!answered && (
          <div className="budget33" aria-label="AI availability">
            <span className="budgetStatus33">
              <i
                data-ready={
                  !!user.aiReady && (user.providerBudget?.remaining ?? 0) > 0
                }
              />
              {!user.signedIn
                ? "Local builder ready"
                : !user.aiReady
                  ? "Gemini paused"
                  : user.providerBudget?.remaining === 0
                    ? "Daily AI limit reached"
                    : "Gemini free tier"}
            </span>
            {user.signedIn && user.providerBudget ? (
              <span
                className="budgetCount33"
                title="Shared provider quota at the last refresh"
              >
                <span>
                  {user.providerBudget.remaining}/{user.providerBudget.daily}{" "}
                  requests left
                </span>
                <progress
                  aria-label="Daily provider requests remaining"
                  value={user.providerBudget.remaining}
                  max={Math.max(1, user.providerBudget.daily)}
                />
              </span>
            ) : (
              <span className="budgetCount33">No credits used locally</span>
            )}
            <button
              className="link"
              title={
                user.signedIn
                  ? "Refresh provider capacity"
                  : "About the prompt engine"
              }
              onClick={() =>
                user.signedIn
                  ? refresh().catch(() =>
                      notify("Could not refresh capacity.", true),
                    )
                  : setDialog({ type: "engine" })
              }
            >
              {user.signedIn ? <RotateCcw /> : <ChevronDown />}
            </button>
          </div>
        )}
        {settings.save !== false && d.lastScript && (
          <button
            className="last34"
            onClick={() =>
              setDialog({ type: "improve", savedScript: d.lastScript })
            }
          >
            <Pen />
            Open last script <ArrowRight />
          </button>
        )}
        {answered && !editingBrief && (
          <div className="request">
            <button className="bubble" onClick={editBrief} title="Edit brief">
              {d.idea || d.title || "Edit brief"}
            </button>
            <div className="meta">
              <Mode studio={studio} />
              <span>·</span>
              <button onClick={editBrief}>
                <Pen />
                Edit brief
              </button>
            </div>
          </div>
        )}
        {answered && editingBrief && (
          <div className="row briefTitle">
            <h2>Edit brief</h2>
            <button
              onClick={() => {
                toggleOptions(false);
                setEditingBrief(false);
              }}
            >
              Close
              <X />
            </button>
          </div>
        )}
        {briefVisible && (
          <div className={"composer" + (large ? " wideEdit31" : "")}>
            {(large || d.idea.length > 0) && (
              <button
                className="size31"
                title={large ? "Collapse editor" : "Expand editor"}
                aria-label={large ? "Collapse editor" : "Expand editor"}
                aria-pressed={large}
                onClick={() => {
                  enlarge(!large);
                  input.current?.focus();
                }}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path
                    d={
                      large
                        ? "M4 10h6V4M20 14h-6v6M10 10 3 3m11 11 7 7"
                        : "M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"
                    }
                  />
                </svg>
              </button>
            )}
            {large && (
              <div className="wideHead31">
                <Mode studio={studio} />
                <span>
                  {d.idea.length.toLocaleString()} / 12,000 characters
                </span>
              </div>
            )}
            {d.title && <div className="tag">{d.title}</div>}
            <textarea
              ref={input}
              className="idea"
              aria-label="Your idea"
              spellCheck
              maxLength={12000}
              value={d.idea}
              placeholder={active.hint}
              rows={answered ? 2 : 3}
              disabled={busyFile}
              onPaste={(e) => {
                const t = e.currentTarget,
                  pasted = e.clipboardData
                    .getData("text/plain")
                    .replace(/\r\n?/g, "\n");
                if (
                  t.value.length -
                    (t.selectionEnd - t.selectionStart) +
                    pasted.length >
                  12000
                ) {
                  e.preventDefault();
                  notify(
                    "Paste exceeds 12,000 characters. Your existing brief is unchanged. Split it into smaller parts.",
                    true,
                  );
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape" && large) {
                  e.preventDefault();
                  enlarge(false);
                  return;
                }
                if (large && !(e.ctrlKey || e.metaKey)) return;
                if (
                  e.key === "Enter" &&
                  !e.nativeEvent.isComposing &&
                  !e.shiftKey &&
                  !e.altKey &&
                  (e.ctrlKey ||
                    e.metaKey ||
                    matchMedia("(pointer:fine)").matches)
                ) {
                  e.preventDefault();
                  if (!e.repeat) generate();
                }
              }}
              onChange={(e) => {
                patch({ idea: e.target.value });
                fix(null);
                suggestWord(null);
                clearTimeout(timer.current);
                if (settings.autocorrect && !e.nativeEvent.isComposing)
                  timer.current = setTimeout(() => correct(input.current), 900);
              }}
            />
            {correction?.after === d.idea && (
              <button
                className="link correction"
                onClick={() => patch({ idea: correction.before })}
              >
                <Undo2 />
                Undo spelling fix
              </button>
            )}
            {suggest && suggest.text === d.idea && (
              <div className="suggest">
                Replace “{suggest.raw}” with{" "}
                {suggest.items.map((w) => (
                  <button
                    key={w}
                    onClick={() => {
                      const value =
                        d.idea.slice(0, suggest.start) +
                        w +
                        d.idea.slice(suggest.end);
                      patch({ idea: value });
                      fix({ before: d.idea, after: value });
                      suggestWord(null);
                    }}
                  >
                    {w}
                  </button>
                ))}
                <IconButton label="Dismiss" onClick={() => suggestWord(null)}>
                  <X />
                </IconButton>
              </div>
            )}
            {openOptions ? (
              <Options studio={studio} d={d} patch={patch} />
            ) : (
              (d.idea || count > 0) && (
                <QuickControls studio={studio} d={d} patch={patch} />
              )
            )}
            <div className="row actions">
              <input
                type="file"
                ref={fileInput}
                accept=".txt,.md,.markdown,.csv,.json"
                hidden
                aria-label="Import text"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  importFile(file);
                }}
              />
              <IconButton
                className="attach"
                label="Add text from a file"
                disabled={busyFile}
                onClick={() => fileInput.current?.click()}
              >
                <Plus />
              </IconButton>
              <button
                aria-label="Customize"
                className={"customize " + (openOptions ? "chosen" : "")}
                aria-expanded={openOptions}
                title="Customize prompt"
                onClick={() => toggleOptions(!openOptions)}
              >
                <SlidersHorizontal />
                <span>Customize</span>
                {count > 0 && <em>{count}</em>}
              </button>
              <button
                className="random"
                title="Surprise me"
                aria-label="Surprise me"
                onClick={surprise}
              >
                <Dices />
                <span>Surprise me</span>
              </button>
              {d.idea && (
                <IconButton
                  label="Check spelling"
                  className="checker"
                  onClick={() => correct(input.current, true)}
                >
                  <SpellCheck />
                </IconButton>
              )}
              <div className="spacer" />
              {
                <button
                  className="write34"
                  disabled={busyFile}
                  onClick={() => writeScript()}
                >
                  <Pen />
                  Write script
                </button>
              }
              {d.idea.trim() ? (
                <button
                  className="direct32"
                  disabled={busyFile}
                  onClick={() => generate(true)}
                >
                  <WandSparkles />
                  Improve with AI
                </button>
              ) : d.idea.length > 9999 ? (
                <small className="counter">
                  {d.idea.length.toLocaleString()} / 12,000
                </small>
              ) : (
                <button
                  className="engine"
                  aria-label="Prompt engine"
                  title="Prompt engine"
                  onClick={() => setDialog({ type: "engine" })}
                >
                  <span>Local builder</span>
                  <ChevronDown />
                </button>
              )}
              <button
                className="primary generate"
                disabled={busyFile || !d.idea.trim()}
                aria-label={d.source ? "Regenerate" : "Generate prompt"}
                title={
                  d.source ? "Regenerate (Enter)" : "Generate prompt (Enter)"
                }
                onClick={generate}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 20V4M5 11l7-7 7 7" />
                </svg>
              </button>
            </div>
          </div>
        )}
        {briefVisible && (
          <div className="tabs" role="group" aria-label="Choose studio">
            {Object.keys(modes).map((s) => (
              <button
                key={s}
                className={s}
                aria-pressed={s === studio}
                onClick={() => changeStudio(s)}
              >
                <Mode studio={s} />
              </button>
            ))}
          </div>
        )}
        {answered && (
          <div
            className="output"
            ref={result}
            tabIndex={-1}
            aria-label="Your prompt"
          >
            <div className="row heading">
              <h2>
                <img width="30" height="22" src="/ribbon.webp" alt="" />
                Your prompt
              </h2>
              <div className="row outputMeta">
                <small>
                  {d.output.match(/\S+/g)?.length || 0} words
                  <span> · {d.output.length} characters</span>
                </small>
                <button
                  className="secondary"
                  disabled={editingResult && !d.output.trim()}
                  onClick={editOutput}
                >
                  {editingResult ? (
                    <>
                      <Check />
                      Done
                    </>
                  ) : (
                    <>
                      <Pen />
                      Edit prompt
                    </>
                  )}
                </button>
              </div>
            </div>
            {changed && (
              <p className="notice">
                Your brief changed. Generate again to update this result.
              </p>
            )}
            <ResultViews
              tab={view}
              choose={choose}
              editing={editingResult || !d.output}
            >
              {editingResult || !d.output ? (
                <textarea
                  autoFocus
                  className="result"
                  maxLength={60000}
                  aria-label="Prompt result"
                  rows={Math.min(
                    15,
                    Math.max(6, d.output.split("\n").length + 2),
                  )}
                  value={d.output}
                  onChange={(e) => {
                    setEditingResult(true);
                    patch(
                      { output: e.target.value },
                      manual.current ? "typing" : "edit",
                    );
                    manual.current = true;
                  }}
                />
              ) : (
                <ResponseText value={d.output} />
              )}
            </ResultViews>
            <div className="row wrap resultTools">
              <button
                className="ai"
                disabled={!d.output.trim() || editingResult}
                onClick={() => {
                  choose("Prompt");
                  setDialog({ type: "improve" });
                }}
              >
                <WandSparkles />
                Improve with AI
              </button>
              <button
                className="secondary"
                disabled={!d.output.trim() || editingResult}
                onClick={() => writeScript(true)}
              >
                <Pen />
                Write script
              </button>
              {previous(d).length > 0 && (
                <IconButton
                  label="Undo result"
                  onClick={() => stepOutput("undo")}
                >
                  <Undo2 />
                </IconButton>
              )}
              {d.future?.length > 0 && (
                <IconButton
                  className="redo31"
                  label="Redo result"
                  onClick={() => stepOutput("redo")}
                >
                  <Undo2 />
                </IconButton>
              )}
              <div className="spacer" />
              <IconButton
                label="Download text"
                disabled={!d.output.trim()}
                onClick={() => download(d.output, d.title || d.idea)}
              >
                <Download />
              </IconButton>
              <button
                className="secondary"
                disabled={!d.output.trim()}
                onClick={() => setDialog({ type: "save" })}
              >
                <Save />
                Save
              </button>
              <Copy text={d.output} />
            </div>
            <ResultTools />
          </div>
        )}
      </div>
      {review && (
        <Review
          key={studio}
          editing={editingResult || !d.output}
          edit={editOutput}
          onChange={() => choose("Prompt")}
        />
      )}
      {!answered && !openOptions && (
        <>
          <Library featured key={studio} />
          <Projects recent />
        </>
      )}
    </div>
  );
}
export function SaveProject() {
  const { user, d, studio, patch, notify, setDialog, refreshRows } = useApp(),
    [busy, run] = useTask();
  const [title, name] = useState(
      (d.title || d.idea || "Untitled prompt").split("\n")[0].slice(0, 120),
    ),
    [folder, file] = useState(d.folder || "");
  function save(copy) {
    if (!title.trim()) return notify("Enter a project title.", true);
    run(async () => {
      const row = await storeRow(
        {
          kind: "project",
          studio,
          title: title.trim(),
          folder: folder.trim(),
          prompt: d.output,
          draft: { idea: d.idea, options: d.options },
          ...(copy ? {} : { id: d.id, updated: d.updated }),
        },
        user,
      );
      patch({
        title: row.title,
        folder: row.folder,
        id: row.id,
        updated: row.updated,
      });
      setDialog(null);
      notify("Project saved");
      await refreshRows();
    });
  }
  return (
    <Modal title="Save project" locked={busy}>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          save(false);
        }}
      >
        <small>
          {user.signedIn
            ? "Saved to your account."
            : "Stored in this browser. Download a copy to keep it elsewhere."}
        </small>
        <label>
          Project title
          <input
            autoFocus
            required
            value={title}
            maxLength={120}
            onChange={(e) => name(e.target.value)}
          />
        </label>
        <label>
          Folder
          <input
            placeholder="Optional"
            value={folder}
            maxLength={80}
            onChange={(e) => file(e.target.value)}
          />
        </label>
        <div className="row">
          {d.id && (
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => save(true)}
            >
              Save a copy
            </button>
          )}
          <button className="primary grow" disabled={busy}>
            <Progress busy={busy}>
              <Save />
              {d.id ? "Update project" : "Save project"}
            </Progress>
          </button>
        </div>
      </form>
    </Modal>
  );
}
function Access() {
  const { setDialog, user } = useApp();
  return (
    <>
      <p>Local generation is free. Sign in to use {user.aiProvider}.</p>
      <div className="row wrap">
        <button className="primary" onClick={() => setDialog({ type: "auth" })}>
          Sign in <ArrowRight />
        </button>
      </div>
    </>
  );
}
export function Engine() {
  const { user, go, setDialog, device } = useApp();
  return (
    <Modal title="Prompt engine">
      <h3>Local builder</h3>
      <p>
        Generate prompts instantly using studio rules. No AI credits are used.{" "}
        {user.signedIn
          ? "Your history syncs to your account."
          : "Projects and history stay in this browser."}
      </p>
      <h3>AI refinement · {"Google Gemini"}</h3>
      {user.signedIn ? (
        <>
          <p>
            {user.full
              ? "Full owner access. Provider limits still apply."
              : user.remaining +
                " of " +
                user.limit +
                " AI credits available."}{" "}
            {user.aiReady
              ? "Choose Improve with AI after building a prompt."
              : "Gemini is paused. You can still use local review and check for saved results."}
          </p>
          {device && (
            <button
              className="primary"
              onClick={() => setDialog({ type: "device" })}
            >
              Owner dashboard <ArrowRight />
            </button>
          )}
          <button className="secondary" onClick={() => go("settings")}>
            Settings
            <ArrowRight />
          </button>
        </>
      ) : (
        <Access />
      )}
    </Modal>
  );
}
