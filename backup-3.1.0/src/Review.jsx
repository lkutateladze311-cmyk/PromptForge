import { useMemo, useState } from "react";
import { useApp } from "./hooks.js";
import { Copy } from "./ui.jsx";
import { assess, checkNumbers } from "./review.mjs";
import { diff, previous } from "./editing.mjs";
import { readShots } from "./timing.mjs";
import {
  Plus,
  Check,
  ChevronDown,
  ArrowRight,
  FileText,
  Waypoints,
  Video,
  ChevronRight,
  SlidersHorizontal,
  X,
} from "./vendor/icons.mjs";

function DetailsForm({ item, apply, close }) {
  const [value, set] = useState("");
  return (
    <form
      className="answer31"
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) apply(value.trim());
      }}
    >
      <label>
        {item.question}
        <textarea
          rows="3"
          autoFocus
          value={value}
          maxLength={800}
          placeholder={item.hint}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
        />
      </label>
      <div>
        <button type="button" onClick={close}>
          Cancel
        </button>
        <button className="primary" disabled={!value.trim()}>
          Add detail
        </button>
      </div>
    </form>
  );
}
export function Review({ onChange, edit, editing }) {
  const { d, studio, patch, notify } = useApp();
  const [open, toggle] = useState(""),
    [expanded, more] = useState(false);
  const result = useMemo(() => assess(studio, d.output), [studio, d.output]);
  const base = useMemo(() => assess(studio, d.idea), [studio, d.idea]);
  const gaps = result.checks.filter((t) => !t.ok);
  const numbers = checkNumbers(d.idea, d.output);
  const active = gaps.find((t) => t.name === open);
  function apply(value) {
    const output = d.output.trimEnd() + "\n\n" + active.name + "\n" + value;
    if (output.length > 60000) {
      notify("Shorten the prompt before adding this detail.", true);
      return;
    }
    patch({ output });
    toggle("");
    onChange();
    notify(active.name + " added to your prompt");
  }
  return (
    <section
      className="review31"
      id="review31"
      tabIndex={-1}
      aria-label="Local prompt review"
    >
      <div className="reviewTitle">
        <SlidersHorizontal />
        <h3>Prompt review</h3>
        <span>Local</span>
      </div>
      <div className="meterRow">
        <div className="dial31">
          <svg viewBox="0 0 76 76" aria-hidden="true">
            <circle cx="38" cy="38" r="34" />
            <circle
              cx="38"
              cy="38"
              r="34"
              pathLength="100"
              strokeDasharray={result.score + " 100"}
            />
          </svg>
          <b>{result.score}</b>
        </div>
        <div>
          <strong>Detail coverage</strong>
          <span>
            Brief {base.score} <ArrowRight /> Prompt {result.score}
          </span>
          <small>
            {result.yes.length} of {result.checks.length} checks met
          </small>
        </div>
      </div>
      {numbers.length > 0 && (
        <div className="numbers31">
          Check these figures from your brief before copying
          <strong>{numbers.join(" · ")}</strong>
        </div>
      )}
      {gaps.length > 0 ? (
        <div className="missing31">
          <h4>Refine your prompt</h4>
          {gaps
            .filter((x, i) => expanded || i < 3 || x === active)
            .map((item) => (
              <div className="gap31" key={item.name}>
                <button
                  aria-label={"Review " + item.name}
                  aria-expanded={active === item}
                  disabled={editing}
                  onClick={() => toggle(active === item ? "" : item.name)}
                >
                  <span>{item.name}</span>
                  {active === item ? <X /> : <Plus />}
                </button>
                {active === item &&
                  (item.variables ? (
                    <div className="numbers31">
                      {item.variables.join(", ")}
                      <button
                        className="link"
                        onClick={() => {
                          edit();
                          toggle("");
                        }}
                      >
                        Edit placeholders
                      </button>
                    </div>
                  ) : (
                    <DetailsForm
                      item={item}
                      apply={apply}
                      close={() => toggle("")}
                    />
                  ))}
              </div>
            ))}
          {gaps.length > 3 && (
            <button className="more31" onClick={() => more(!expanded)}>
              {expanded ? "Show fewer" : "Show " + (gaps.length - 3) + " more"}{" "}
              <ChevronDown />
            </button>
          )}
          {editing && <small>Finish editing to add a detail.</small>}
        </div>
      ) : (
        <p className="all31">
          <Check /> All check categories detected
        </p>
      )}
      <details className="found31">
        <summary>
          How this is scored <ChevronDown />
        </summary>
        <p>
          Each check looks for words or structure in the text. English cues can
          miss details in other languages. This score can't judge accuracy.
        </p>
        {result.yes.map((x) => (
          <span key={x}>
            <Check />
            {x}
          </span>
        ))}
      </details>
      <small className="cost31label">On this device · 0 credits</small>
    </section>
  );
}
export function Compare({ before, after, from = "Original", to = "Improved" }) {
  const pieces = useMemo(() => diff(before, after), [before, after]);
  const [marked, mark] = useState(true);
  const figures = checkNumbers(before, after);
  return (
    <div className="compare31">
      <div className="diffHeader">
        <label>
          <input
            type="checkbox"
            checked={marked}
            onChange={(e) => mark(e.target.checked)}
          />{" "}
          Highlight changes
        </label>
        <small>
          {before === after
            ? "No text changes"
            : pieces.exact
              ? "Word comparison"
              : "Long text · changed passage"}
        </small>
      </div>
      {figures.length > 0 && (
        <p className="numbers31">
          Double-check these original values · {figures.join(", ")}
        </p>
      )}
      <div className="diffPanes">
        {[pieces.before, pieces.after].map((parts, i) => (
          <section key={i}>
            <div>
              <b>{i ? to : from}</b>
              <small>
                {(i ? after : before).match(/\S+/g)?.length || 0} words
              </small>
            </div>
            <pre>
              {parts.map(({ changed, text }, k) =>
                changed && marked ? <mark key={k}>{text}</mark> : text,
              )}
            </pre>
          </section>
        ))}
      </div>
    </div>
  );
}
function ShotList({ shots }) {
  const [selected, set] = useState(0);
  const active = shots[selected] || shots[0],
    total = shots.at(-1).end;
  return (
    <div className="shots31">
      <div className="shotTop">
        <strong>
          {shots.length} {shots.length === 1 ? "shot" : "shots"}
        </strong>
        <small>{total} seconds</small>
      </div>
      <div className="track31" aria-label="Shot timeline">
        {shots.map((shot) => (
          <button
            key={shot.index}
            aria-label={"Jump to shot " + shot.index}
            title={shot.start + "–" + shot.end + " s"}
            style={{ flexGrow: shot.end - shot.start }}
            aria-pressed={active === shot}
            onClick={() => set(shot.index - 1)}
          />
        ))}
      </div>
      <div className="shotSelect">
        {shots.map((shot) => (
          <button
            key={shot.index}
            aria-pressed={active === shot}
            onClick={() => set(shot.index - 1)}
          >
            Shot {shot.index}
          </button>
        ))}
      </div>
      <div className="single31">
        <div>
          <b>Shot {active.index}</b>
          <span>
            {active.start}–{active.end} s
          </span>
          <Copy label="Copy shot" small text={active.raw} />
        </div>
        <p>{active.text}</p>
      </div>
      <div className="shotNav">
        <button
          className="secondary"
          disabled={active.index === 1}
          onClick={() => set(active.index - 2)}
        >
          Previous
        </button>
        <button
          className="secondary"
          disabled={active.index === shots.length}
          onClick={() => set(active.index)}
        >
          Next shot <ChevronRight />
        </button>
      </div>
    </div>
  );
}
export function ResultViews({ tab, choose, children, editing }) {
  const { d, studio, settings } = useApp(),
    last = previous(d).at(-1)?.output,
    [origin, set] = useState("previous");
  const shots = studio === "video" ? readShots(d.output) : [];
  const selected =
    editing || (!shots.length && tab === "Shots") ? "Prompt" : tab;
  const prior = origin === "previous" && last;
  return (
    <>
      {!editing && (
        <div className="views31" role="group" aria-label="Result view">
          {[
            ["Prompt", FileText],
            ["Compare", Waypoints],
            ...(shots.length ? [["Shots", Video]] : []),
          ].map(([name, Icon]) => (
            <button
              key={name}
              aria-pressed={selected === name}
              onClick={() => choose(name)}
            >
              <Icon />
              {name}
            </button>
          ))}
          {settings.score !== false && (
            <button
              className="jump31"
              onClick={() => {
                const panel = document.getElementById("review31");
                panel?.focus({ preventScroll: true });
                panel?.scrollIntoView({ block: "start" });
              }}
            >
              Review <ChevronDown />
            </button>
          )}
        </div>
      )}
      {selected === "Prompt" ? (
        children
      ) : selected === "Shots" ? (
        <ShotList shots={shots} />
      ) : (
        <>
          {last && (
            <label className="origin31">
              Compare with
              <select value={origin} onChange={(e) => set(e.target.value)}>
                <option value="previous">Previous result</option>
                <option value="brief">Original brief</option>
              </select>
            </label>
          )}
          <Compare
            before={prior || d.idea}
            after={d.output}
            from={prior ? "Previous" : "Brief"}
            to="Current prompt"
          />
        </>
      )}
    </>
  );
}
