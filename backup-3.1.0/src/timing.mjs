// Work in milliseconds to avoid gaps from independently rounded shot lengths.
const quantity =
  /(\d+(?:\.\d+)?)[\s-]*(milliseconds?|ms|seconds?|secs?|s|minutes?|mins?|m)\b/gi;
function unitTime([, n, units]) {
  return (
    Number(n) *
    (/^milli|^ms$/i.test(units) ? 1 : /^m/i.test(units) ? 60000 : 1000)
  );
}
function parse(text) {
  const value = String(text).trim();
  if (/^\d+(?:\.\d+)?$/.test(value)) return Math.round(+value * 1000);
  const clock = /^(\d+):([0-5]\d(?:\.\d+)?)$/.exec(value);
  if (clock) return Math.round((+clock[1] * 60 + +clock[2]) * 1000);
  const matches = Array.from(value.matchAll(quantity));
  if (
    !matches.length ||
    matches.length > 2 ||
    value.replace(quantity, "").trim() ||
    (matches.length === 2 &&
      (!/^min|^m$/i.test(matches[0][2]) || !/^s/i.test(matches[1][2])))
  ) {
    throw Error("Use seconds, minutes or a time such as 1:30.");
  }
  return Math.round(matches.reduce((sum, m) => sum + unitTime(m), 0));
}
function inferDuration(brief) {
  const values = Array.from(brief.matchAll(quantity)).filter(
    (m) => !/^m$/i.test(m[2]),
  );
  if (
    values.length === 1 &&
    !/\d\s*(?:[-–—]|to|or)\s*$/i.test(
      brief.slice(Math.max(0, values[0].index - 12), values[0].index),
    )
  )
    return Math.round(unitTime(values[0]));
  if (
    values.length === 2 &&
    /^min/i.test(values[0][2]) &&
    /^s/i.test(values[1][2]) &&
    !brief.slice(values[0].index + values[0][0].length, values[1].index).trim()
  )
    return Math.round(unitTime(values[0]) + unitTime(values[1]));
  throw Error("Choose Duration in Video settings to time the shots.");
}
export function planShots(brief, f) {
  const storyboard = /timed storyboard/i.test(f.format);
  if (!(f.scenes || f.clip || storyboard)) return [];
  const ms = f.duration ? parse(f.duration) : inferDuration(brief);
  const max = f.clip ? parse(f.clip) : ms;
  if (
    !Number.isSafeInteger(ms) ||
    ms < 1 ||
    ms > 3600000 ||
    !Number.isSafeInteger(max) ||
    max < 1
  )
    throw Error(
      "Use a positive clip limit and a total duration of up to one hour.",
    );
  const count = f.scenes
    ? Number(f.scenes)
    : Math.max(storyboard ? 3 : 1, Math.ceil(ms / max));
  if (!Number.isInteger(count) || count < 1 || count > 24 || count > ms)
    throw Error("Choose 1–24 scenes and check the total duration.");
  if (ms > count * max)
    throw Error(
      "Choose at least " +
        Math.ceil(ms / max) +
        " scenes for that clip limit, or increase the clip length.",
    );
  if (count > 1 && /single shot/i.test(f.format))
    throw Error(
      "Choose Timed storyboard for multiple scenes, or set one scene for a single shot.",
    );
  const mark = (i) => Math.round((i * ms) / count) / 1000;
  return Array.from({ length: count }, (_, i) => ({
    index: i + 1,
    start: mark(i),
    end: mark(i + 1),
  }));
}
export function writeShots(brief, f, add) {
  const shots = planShots(brief, f);
  if (!shots.length) return;
  const beats = (f.instructions || "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const timed = beats.length === shots.length;
  const looping = /loop/i.test(f.format);
  const lines = shots.map(({ index, start, end }, i) => {
    const first = i === 0,
      last = index === shots.length;
    const beat = timed
      ? beats[i]
      : first
        ? f.context ||
          "Reveal the subject and establish the direction of movement"
        : last
          ? f.extra || "Resolve the main action and show its effect"
          : [
              "Follow the main movement to its turning point",
              "Isolate the detail that shows cause and effect",
              "Show the subject’s response and re-establish position",
            ][(i - 1) % 3];
    const action =
      !timed && f.instructions && ((first && last) || (!first && !last))
        ? " " + f.instructions
        : "";
    return (
      "Scene " +
      index +
      " · " +
      start +
      "–" +
      end +
      " s\n" +
      beat +
      (/[.!?]$/.test(beat) ? "" : ".") +
      action +
      "\nCamera — " +
      (f.lens || ["wide", "medium", "detail"][i % 3]) +
      ", " +
      (f.role || ["slow push in", "side track", "locked frame"][i % 3]) +
      ". Light — " +
      (f.grading || "match the established key light") +
      ". Sound — " +
      (f.sound || "sync ambience to the movement") +
      ". " +
      (last
        ? looping
          ? "Match the opening pose and exposure for a clean loop."
          : "Hold the last composition."
        : "Cut on motion. Match position, wardrobe and screen direction.")
    );
  });
  add("Shot list", lines.join("\n\n"));
  add(
    "Assembly",
    "Trim to the listed boundaries without overlap. Total " +
      shots.at(-1).end +
      " seconds.",
  );
}
// Read the editor's actual text so manual edits, history and undo cannot leave a stale timeline.
export function readShots(text) {
  const start = text.lastIndexOf("Shot list\n"),
    end = text.lastIndexOf("\n\nAssembly\n");
  if (start < 0 || end < start) return [];
  const parts = text.slice(start + 10, end).split(/\n\n(?=Scene \d+ · )/);
  if (parts.length > 24) return [];
  const result = [];
  for (const part of parts) {
    const m = /^Scene (\d+) · ([\d.]+)–([\d.]+) s\n([\s\S]+)$/.exec(part);
    if (
      !m ||
      +m[1] !== result.length + 1 ||
      +m[2] !== (result.at(-1)?.end || 0) ||
      !(+m[3] > +m[2]) ||
      +m[3] > 3600
    )
      return [];
    result.push({
      index: +m[1],
      start: +m[2],
      end: +m[3],
      text: m[4],
      raw: part,
    });
  }
  const total = /\bTotal ([\d.]+) seconds\./.exec(text.slice(end));
  return +total?.[1] === result.at(-1)?.end ? result : [];
}
