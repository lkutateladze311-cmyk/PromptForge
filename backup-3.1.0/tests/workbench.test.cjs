"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { build, blank } = require("../src/prompts.mjs");
const { diff, revise, step, previous } = require("../src/editing.mjs");
const { assess, checkNumbers } = require("../src/review.mjs");
const { planShots, readShots } = require("../src/timing.mjs");
const { clean } = require("../src/cleanup.mjs");
test("undo restores the generated brief, fields and result without rolling back project identity", () => {
  const a = {
    idea: "rain",
    options: { style: "Minimalist" },
    output: "rain at dusk",
    source: JSON.stringify(["rain", { style: "Minimalist" }]),
  };
  let d = revise(blank(), a);
  d = revise(d, { idea: "snow", options: { style: "Photorealistic" } });
  d = revise(d, {
    output: "snowfall",
    source: JSON.stringify([d.idea, d.options]),
  });
  d = revise(d, { id: "123", title: "Scene", updated: 12 });
  d = step(d, "undo");
  assert.deepEqual(d.options, a.options);
  assert.equal(d.output, a.output);
  assert.equal(d.idea, "rain");
  assert.equal(d.id, "123");
  assert.equal(d.updated, 12);
  d = step(d, "redo");
  assert.equal(d.output, "snowfall");
  assert.equal(d.idea, "snow");
  assert.equal(d.options.style, "Photorealistic");
});
test("manual edits coalesce, a branch clears redo, and text history is bounded", () => {
  let d = revise(blank(), { output: "initial" });
  d = revise(d, { output: "f" });
  d = revise(d, { output: "finished" }, true);
  assert.equal(previous(d).length, 1);
  d = step(d, "undo");
  assert.equal(d.output, "initial");
  d = revise(d, { output: "another" });
  assert.deepEqual(d.future, []);
  for (let i = 0; i < 20; i++) d = revise(d, { output: "revision " + i });
  assert.equal(previous(d).length, 8);
  for (let i = 0; i < 10; i++)
    d = revise(d, { output: "abc".repeat(15000) + i });
  assert.ok(previous(d).length <= 3);
});
test("legacy undo moves into the reversible editor", () => {
  const d = {
    ...blank(),
    idea: "Draft",
    output: "Version two",
    undo: "Version one",
    source: JSON.stringify(["Draft", {}]),
  };
  assert.equal(step(d, "undo").output, "Version one");
  assert.equal(step(step(d, "undo"), "redo").output, "Version two");
});
test("comparison preserves punctuation, spaces, emoji and Georgian text", () => {
  for (const [a, b] of [
    ["", "hello"],
    ["Hi!", ""],
    ["  გამარჯობა\n  A! 👋 ", "  გამარჯობა\n  B! 👋 "],
    ["no change", "no change"],
    ["A A B A", "B A A"],
  ]) {
    const result = diff(a, b);
    for (const [key, s] of [
      ["before", a],
      ["after", b],
    ])
      assert.equal(result[key].map((x) => x.text).join(""), s);
    assert.equal(
      result.before
        .filter((x) => !x.changed)
        .map((x) => x.text)
        .join(""),
      result.after
        .filter((x) => !x.changed)
        .map((x) => x.text)
        .join(""),
    );
  }
});
test("long comparisons avoid a large edit matrix", () => {
  const a = "a ".repeat(25000),
    b = "b ".repeat(25000);
  const result = diff(a, b);
  assert.equal(result.exact, false);
  assert.equal(result.after.map((x) => x.text).join(""), b);
});
test("checks pinpoint omitted numerical requirements and ignore equivalent time units", () => {
  assert.deepEqual(
    checkNumbers(
      "A 15-second ad in 9:16 with a $0 budget",
      "Use 15 seconds and keep the budget at $0",
    ),
    ["9:16"],
  );
  assert.deepEqual(
    checkNumbers("60 fps with 8 players", "30 fps for 8 players"),
    ["60 fps"],
  );
});
test("detail checks respond to added fields, ignore markdown links and identify template fields", () => {
  const a = assess("general", "Write a launch plan");
  const b = assess("general", "Write a launch plan\n\nAudience\nFlorists");
  assert(b.score > a.score && b.yes.includes("Audience"));
  assert(
    assess(
      "game",
      "Explain [feature] to the team",
    ).checks[0].variables.includes("[feature]"),
  );
  assert(
    !assess("game", "[guide](https://example.org)").checks.some(
      (t) => t.variables,
    ),
  );
});
test("local cleanup leaves fenced examples and inline code intact", () => {
  const example = "```js\nconst s='teh teh';\n\n\n```";
  assert.equal(
    clean("teh the plan , ready  \n\n\n" + example + "\n`teh`"),
    "the plan, ready\n\n" + example + "\n`teh`",
  );
});
test("scene times accept minutes and timecodes and end on the exact requested boundary", () => {
  for (const value of ["1:30", "1.5 minutes", "90s", "1 min 30 sec"]) {
    const shots = planShots("scene", { duration: value, scenes: "7" });
    assert.equal(shots.length, 7);
    assert.equal(shots.at(-1).end, 90);
    shots.slice(1).forEach((x, i) => assert.equal(x.start, shots[i].end));
  }
});
test("timed storyboards follow the brief and distribute action lines", () => {
  const f = { format: "Timed storyboard", instructions: "Spark\nClimb\nLand" };
  const text = build("video", "A 12-second adventure", f);
  const shots = readShots(text);
  assert.equal(shots.length, 3);
  assert.match(shots[1].raw, /4–8 s\nClimb/);
  assert.equal(readShots(text.replace("4–8", "5–8")).length, 0);
  assert.equal(readShots(text.replace("Total 12", "Total 10")).length, 0);
});
test("invalid, conflicting or ambiguous shot settings do not silently change the brief", () => {
  assert.throws(() =>
    planShots("A 10 to 15 second ad", { scenes: "3", duration: "abc" }),
  );
  assert.throws(
    () => planShots("10 to 15 seconds", { scenes: "3" }),
    /Duration/,
  );
  assert.throws(() => planShots("A short video", { scenes: "3" }), /Duration/);
  assert.throws(
    () => planShots("8 seconds then 10 seconds", { scenes: "3" }),
    /Duration/,
  );
  assert.throws(
    () => planShots("30 seconds", { scenes: "3", clip: "8" }),
    /at least 4/,
  );
  assert.throws(
    () => planShots("30 seconds", { scenes: "3", format: "Single shot" }),
    /single shot/,
  );
  assert.equal(planShots("A 21-second clip", { clip: "5" }).length, 5);
});
test("game repair requests preserve the existing project and cover input timing and stats", () => {
  const x = build(
    "game",
    "Fix M1 combo cooldown, stamina and animations on my existing mobile PvP game.",
  );
  for (const part of [
    "Work in place",
    "Progression checks",
    "Input and cooldowns",
    "Move presentation",
    "two clients",
    "touch controls",
  ])
    assert.ok(x.includes(part));
  assert.doesNotMatch(x, /Design a small playable demo/);
});
test("technical additions stay out of a single-player puzzle outline", () => {
  const x = build("game", "A puzzle in a lighthouse", {
    device: "PC",
    players: "Single-player",
  });
  assert.doesNotMatch(
    x,
    /Input and cooldowns|two clients|Roblox implementation|touch controls/,
  );
});
