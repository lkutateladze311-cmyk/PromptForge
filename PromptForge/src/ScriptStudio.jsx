import { useEffect, useMemo, useRef, useState } from "react";
import {
  formats,
  profiles,
  inspectScript,
  scriptExtension,
} from "./scripts.mjs";
import { useApp } from "./hooks.js";
import { Copy } from "./ui.jsx";
import { Compare } from "./Review.jsx";
import { saveDownload } from "./client.js";
import { packFiles, unpackFiles } from "./bundle.mjs";
import { archive } from "./archive.mjs";
function saveAs(name, blob) {
  const link = document.createElement("a");
  link.download = name;
  saveDownload(link, blob);
}

import { Check, Download, WandSparkles, Undo2, Plus } from "./vendor/icons.mjs";
import "./ScriptStudio.css";

const badges = {
  luau: "Lu",
  js: "JS",
  py: "Py",
  cs: "C#",
  gd: "Gd",
  video: "▶",
  dialogue: "Aa",
};
function Symbol35({ format }) {
  return (
    <span aria-hidden="true" className={"symbol35 " + format}>
      {badges[format]}
    </span>
  );
}
const taskNames = { create: "Create", repair: "Fix bugs", refine: "Revise" };
const hints = {
  luau: "Example — Add a two-second cooldown to a checkpoint reward and reset it when a player leaves.",
  js: "Example — Filter a searchable list as the user types. Include an empty state and a reset button.",
  py: "Example — Read a CSV and print the totals per category. Skip invalid rows with a warning.",
  gd: "Example — Add jumps, coyote time and a short input buffer to a platformer.",
  cs: "Example — Follow a moving target with smooth damping and configurable limits.",
  video:
    "Example — A bike courier races the sunrise. End on the first light hitting the skyline.",
  dialogue:
    "Example — Two old friends recognize each other on the last tram. Neither wants to speak first.",
};
export function ScriptSetup({
  fileCount,
  setFileCount,
  format,
  changeFormat,
  profile,
  setProfile,
  task,
  changeTask,
  brief,
  update,
  direction,
  set,
  manual,
  pin,
}) {
  const { notify, user } = useApp(),
    uploader = useRef(null);
  const [reading, read] = useState(false);
  async function loadFile(files) {
    const file = files[0];
    if (!file) return;
    if (files.length > 5)
      return notify("Select up to five scripts at once.", true);
    if (files.reduce((sum, f) => sum + f.size, 0) > 120000)
      return notify("Choose a text file up to 30,000 characters.", true);
    const extension = file.name.split(".").pop().toLowerCase();
    if (files.some((f) => f.name.split(".").pop().toLowerCase() !== extension))
      return notify("Choose scripts with the same extension.", true);
    read(true);
    try {
      const group = await Promise.all(
        files.map(async (f) => ({
          name: f.name.replace(/\.lua$/i, ".luau").replace(/\.md$/i, ".txt"),
          text: new TextDecoder("utf-8", { fatal: true })
            .decode(await f.arrayBuffer())
            .replace(/\r\n?/g, "\n"),
        })),
      );
      const text = files.length > 1 ? packFiles(group) : group[0].text;
      if (!text.trim() || text.includes("\0") || text.length > 30000)
        throw Error();
      const inferred = {
        luau: "luau",
        lua: "luau",
        js: "js",
        mjs: "js",
        cjs: "js",
        py: "py",
        cs: "cs",
        gd: "gd",
      }[extension];
      const target =
        typeof inferred === "string"
          ? inferred
          : files.length > 1 && formats[format].ext !== "txt"
            ? "dialogue"
            : format;
      const selected = extension === "mjs" ? 2 : extension === "cjs" ? 3 : 0;
      if (
        files.length > 1 &&
        !unpackFiles(text, target, selected, files.length)
      )
        return notify(
          "Choose complete, uniquely named scripts. Use short filenames starting with a letter, without spaces or extra dots except .server or .client.",
          true,
        );
      if (
        brief.trim() &&
        !window.confirm(
          "Replace the input with the selected files? Your studio draft will stay unchanged.",
        )
      )
        return;
      setFileCount(files.length);
      changeFormat(target);
      if (extension === "mjs") setProfile(2);
      if (extension === "cjs") setProfile(3);
      update(text);
      changeTask("refine");
    } catch {
      notify("Choose a readable UTF-8 script with 1–30,000 characters.", true);
    } finally {
      read(false);
    }
  }
  return (
    <div className="setup35">
      <div className="formats34" role="group" aria-label="Script format">
        {Object.entries(formats).map(([k, v]) => (
          <button
            key={k}
            type="button"
            onClick={() => changeFormat(k)}
            aria-pressed={k === format}
          >
            <Symbol35 format={k} />
            <span>{v.label}</span>
            {k === format && <Check />}
          </button>
        ))}
      </div>
      <div className="spec35">
        <div className="task35" role="group" aria-label="Script task">
          {Object.entries(taskNames)
            .filter(([k]) => k !== "repair" || formats[format].ext !== "txt")
            .map(([k, name]) => (
              <button
                key={k}
                aria-pressed={k === task}
                onClick={() => changeTask(k)}
              >
                {name}
              </button>
            ))}
        </div>
        <div className="count36">
          <div>
            <strong>Scripts</strong>
            <small>
              {fileCount === 1
                ? "Single file"
                : formats[format].ext === "txt"
                  ? "Separate scripts · One request"
                  : "Linked files · One request"}
            </small>
          </div>
          <div role="group" aria-label="Number of scripts">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                type="button"
                key={n}
                aria-label={n + (n === 1 ? " script" : " scripts")}
                aria-pressed={n === fileCount}
                onClick={() => setFileCount(n)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
        <div className="row wrap">
          {format === "luau" && fileCount > 1 ? (
            <div className="auto36">
              <strong>Roblox project</strong>
              <small>Script types and Explorer placement included</small>
            </div>
          ) : (
            <label>
              {profiles[format].name}
              <select
                value={profile}
                onChange={(e) => setProfile(Number(e.target.value))}
              >
                {profiles[format].choices.map((value, i) => (
                  <option value={i} key={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          )}
          {user.features.manual && (
            <label>
              Model
              <select value={manual} onChange={(e) => pin(e.target.value)}>
                <option value="">Automatic</option>
                {user.models.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div className="inputTitle35">
          <strong>
            {task === "create"
              ? "Your brief"
              : fileCount > 1
                ? "Project source"
                : "Existing script"}
          </strong>
          <input
            hidden
            type="file"
            multiple
            ref={uploader}
            accept=".luau,.lua,.js,.cjs,.mjs,.py,.cs,.gd,.txt,.md"
            onChange={(e) => {
              loadFile(Array.from(e.target.files || []));
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={reading}
            className="link"
            onClick={() => uploader.current?.click()}
          >
            <Plus />
            Import files
          </button>
        </div>
        <textarea
          aria-label="Script input"
          disabled={reading}
          rows={4}
          spellCheck={task === "create"}
          value={brief}
          maxLength={30000}
          placeholder={
            task === "create"
              ? format === "luau" && fileCount > 1
                ? "Example — Sprint system with server stamina checks, a mobile button, and shared movement settings."
                : hints[format]
              : "Paste your current script or import a file…"
          }
          onChange={(e) => update(e.target.value)}
          onPaste={(e) => {
            const el = e.currentTarget;
            if (
              el.value.length -
                (el.selectionEnd - el.selectionStart) +
                e.clipboardData.getData("text/plain").replace(/\r\n?/g, "\n")
                  .length >
              30000
            ) {
              e.preventDefault();
              notify(
                "Too long to paste. Select a section of 30,000 characters or less.",
                true,
              );
            }
          }}
        />
        <label>
          {task === "repair"
            ? "Error or unexpected behavior"
            : task === "refine"
              ? "What should change?"
              : "Additional requirements"}
          <textarea
            rows={2}
            maxLength={500}
            value={direction}
            onChange={(e) => set(e.target.value)}
            placeholder={
              task === "repair"
                ? "Paste the error and describe the expected result…"
                : task === "refine"
                  ? "Describe your changes and what to keep…"
                  : formats[format].ext === "txt"
                    ? "Voice, audience or pacing…"
                    : "Inputs, placement or constraints…"
            }
          />
        </label>
      </div>
    </div>
  );
}
const keywords = new Set(
  "function local end then if elseif else for while repeat do return in of true false nil let const var class public private void using async await break continue export import from def elif and or not None True False try except finally raise pass with new this static extends func signal onready".split(
    " ",
  ),
);
function paint(line, format) {
  if (line.length > 1200) return line;
  const comment =
    format === "luau" ? "--" : format === "py" || format === "gd" ? "#" : "//";
  const parts =
    line.match(
      /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|[a-zA-Z_]+\w*|\d+\.?\d*|--|\/\/|\s+|./gu,
    ) || [];
  const i = parts.indexOf(comment);
  if (i >= 0) parts.splice(i, parts.length, parts.slice(i).join(""));
  return parts.map((part, n) => {
    const kind =
      n === i
        ? "comment"
        : keywords.has(part)
          ? "keyword"
          : /^['"]/.test(part)
            ? "string"
            : /^\d/.test(part)
              ? "number"
              : parts[n + 1] === "("
                ? "call"
                : "";
    return kind ? (
      <span className={kind} key={n}>
        {part}
      </span>
    ) : (
      part
    );
  });
}
function Source({ text, format, wrap }) {
  const lines = useMemo(() => text.split("\n"), [text]);
  const code = formats[format].ext !== "txt";
  return (
    <pre
      tabIndex={0}
      aria-label="Script preview"
      className={"source35" + (wrap ? " wrap34" : "")}
    >
      <code>
        {lines.length > 1800
          ? text
          : lines.map((line, i) => (
              <span key={i} className="line35" data-line={i + 1}>
                {code ? paint(line, format) : line}
                {i === lines.length - 1 ? "" : "\n"}
              </span>
            ))}
      </code>
    </pre>
  );
}
export function ScriptResult({
  result,
  format,
  profile,
  close,
  back,
  revise,
  onEdit,
}) {
  const { settings } = useApp();
  const count = result.fileCount || 1;
  const multi = count > 1;
  const spec = formats[format],
    extension = scriptExtension(format, profile);
  const originals = useMemo(
    () =>
      multi
        ? unpackFiles(result.results[0], format, profile, count)
        : [{ name: "PromptForgeScript." + extension, text: result.results[0] }],
    [count, extension, multi, format, profile, result.results],
  );
  const [index, focus] = useState(0);
  const files = originals.map((f, i) => ({
    ...f,
    text: (multi ? result.edited?.[i] : result.edited) ?? f.text,
  }));
  const { name, text } = files[index];
  const initial = originals[index].text;
  const update = (value) =>
    onEdit(multi ? files.map((f, i) => (i === index ? value : f.text)) : value);
  const complete = files.every((f) => f.text.trim());
  const assembled = multi ? packFiles(files) : text;
  const prior = multi
    ? unpackFiles(result.previous, format, profile, count)?.find(
        (f) => f.name === name,
      )?.text
    : result.previous;
  const effectiveProfile =
    format === "luau" && multi
      ? name.endsWith(".server.luau")
        ? 1
        : name.endsWith(".client.luau")
          ? 2
          : 3
      : profile;
  const [wrap, toggle] = useState(
      () =>
        spec.ext === "txt" || window.matchMedia("(max-width: 760px)").matches,
    ),
    [tab, select] = useState("Preview");
  const node = useRef();
  useEffect(() => {
    node.current?.closest("dialog")?.scrollTo(0, 0);
  }, []);
  const notes = inspectScript(
    format,
    text,
    effectiveProfile,
    multi ? name : "",
  );
  const reference = prior ?? initial;
  const modified = text !== initial;
  const tabs = [
    "Preview",
    "Edit",
    ...(prior !== undefined || modified || tab === "Compare"
      ? ["Compare"]
      : []),
  ];
  return (
    <section ref={node} className="script34 file35">
      <div className="fileTitle35">
        <Symbol35 format={format} />
        <div>
          <strong>
            {multi ? spec.label + " · " + count + " scripts" : name}
          </strong>
          <small>
            {result.cached ? "Saved result" : result.model} ·{" "}
            {result.creditsUsed} credits used ·{" "}
            {files.reduce((n, f) => n + f.text.split("\n").length, 0)} lines
          </small>
        </div>
        {multi && (
          <button
            className="primary zip36"
            disabled={!complete}
            onClick={() => saveAs("PromptForge-Scripts.zip", archive(files))}
          >
            <Download /> Download ZIP
          </button>
        )}
        {!multi && (
          <button
            className="secondary"
            disabled={!text.trim()}
            onClick={() =>
              saveAs(
                name,
                new Blob([text], { type: "text/plain;charset=utf-8" }),
              )
            }
          >
            <Download />
            Download .{extension}
          </button>
        )}
      </div>
      <div className={multi ? "workspace36" : "single36"}>
        {multi && (
          <nav className="files36" aria-label="Project files">
            <strong>Project files</strong>
            {files.map((file, i) => (
              <button
                type="button"
                key={file.name}
                aria-pressed={index === i}
                onClick={() => {
                  focus(i);
                  select("Preview");
                }}
              >
                <span className="fileName36">{file.name}</span>
                <small>
                  {format === "luau"
                    ? file.name.endsWith(".server.luau")
                      ? "Server Script"
                      : file.name.endsWith(".client.luau")
                        ? "LocalScript"
                        : "ModuleScript"
                    : file.text.split("\n").length + " lines"}
                  {originals[i].text !== file.text ? " · Edited" : ""}
                </small>
              </button>
            ))}
          </nav>
        )}
        <div className="window35" key={name}>
          {multi && (
            <div className="active36">
              <strong>{name}</strong>
              <button
                className="link"
                disabled={!text.trim()}
                onClick={() =>
                  saveAs(
                    name,
                    new Blob([text], { type: "text/plain;charset=utf-8" }),
                  )
                }
              >
                <Download />
                Save file
              </button>
            </div>
          )}
          <div className="bar35">
            {tabs.map((k) => (
              <button
                key={k}
                aria-pressed={tab === k}
                onClick={() => select(k)}
              >
                {k}
              </button>
            ))}
            <div className="spacer" />
            {tab !== "Compare" && (
              <button onClick={() => toggle(!wrap)} aria-pressed={wrap}>
                {wrap ? "Unwrap" : "Wrap lines"}
              </button>
            )}
          </div>
          {tab === "Edit" ? (
            <textarea
              aria-label="Edit script"
              value={text}
              autoFocus
              wrap={wrap ? "soft" : "off"}
              spellCheck={false}
              maxLength={30000}
              onChange={(e) => update(e.target.value)}
            />
          ) : tab === "Compare" ? (
            <Compare
              before={reference}
              after={text}
              from={prior !== undefined ? "Previous script" : "Generated"}
              to="Current"
            />
          ) : (
            <Source text={text} format={format} wrap={wrap} />
          )}
          <div className="foot35">
            <small>
              {text.length.toLocaleString()} characters ·{" "}
              {modified ? "Edited locally" : spec.label}
            </small>
            {modified && (
              <button
                className="link"
                onClick={() => {
                  if (
                    window.confirm(
                      "Discard your edits and restore the generated version?",
                    )
                  ) {
                    update(initial);
                    select("Preview");
                  }
                }}
              >
                <Undo2 />
                Reset edits
              </button>
            )}
          </div>
        </div>
      </div>
      {multi && !complete && (
        <small role="alert">
          Every file needs content before you can export the ZIP or revise this
          project.
        </small>
      )}
      {multi && assembled.length > 30000 && (
        <small>
          To revise the full set, shorten it to 30,000 characters. ZIP export is
          still available.
        </small>
      )}
      {notes.length > 0 && (
        <div className="issues35">
          <strong>Local review</strong>
          {notes.map((x) => (
            <div key={x}>{x}</div>
          ))}
        </div>
      )}
      <small>
        {spec.ext !== "txt"
          ? "Code hasn’t been run. Test it in a separate project. "
          : ""}
        {settings.save === false
          ? "Download before closing. History is off."
          : "Edits stay in this tab. Download a copy to keep them."}
      </small>
      <div className="row wrap end35">
        {back && (
          <button className="secondary" onClick={back}>
            Back
          </button>
        )}
        <button className="secondary" onClick={close}>
          Done
        </button>
        <div className="spacer" />
        <button
          className="secondary"
          disabled={!complete || assembled.length > 30000}
          onClick={() => revise(assembled)}
        >
          <WandSparkles />
          {multi ? "Revise all with AI" : "Revise with AI"}
        </button>
        <Copy
          key={name}
          text={text}
          label={multi ? "Copy file" : "Copy script"}
        />
      </div>
    </section>
  );
}
