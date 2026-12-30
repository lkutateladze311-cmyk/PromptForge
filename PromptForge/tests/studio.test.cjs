const test = require("node:test"),
  assert = require("node:assert/strict"),
  fs = require("node:fs"),
  vm = require("node:vm");
const { catalog } = require("../src/templates.mjs");
const { fromTemplate, placeholders, build } = require("../src/prompts.mjs");
const data = vm.runInNewContext(
  "var module={};" +
    fs.readFileSync(__dirname + "/../src/collections.cjs", "utf8") +
    ";collections",
);
const all = catalog(data);
test("all 269 template records produce prompts and have previews", () => {
  assert.equal(all.length, 269);
  assert.equal(new Set(all.map((t) => t.id)).size, all.length);
  for (const t of all) {
    const params = Object.fromEntries(
      placeholders(t).map((k) => [k, "detail"]),
    );
    const { idea, options } = fromTemplate(t, params);
    const prompt = build(t.studio, idea, options);
    assert.ok(idea && prompt.includes(idea), t.title);
    assert.doesNotMatch(prompt, /undefined|\[[^\]]+\]/);
    assert.ok(fs.existsSync(__dirname + "/../public" + t.picture), t.picture);
  }
});
test("text presets and constraints are reflected in local output", () => {
  assert.match(
    build("general", "Build a React app", { tone: "Playful" }),
    /runnable code[\s\S]*Playful/,
  );
  assert.match(
    build("general", "Write an email", { constraints: "Under 50 words" }),
    /Under 50 words/,
  );
  assert.equal(build("general", "   "), "");
});
test("motion and image controls stay separate", () => {
  const video = build("video", "A blue wheel", {
    duration: "8",
    extra: "Fade to black",
    sound: "Waves",
  });
  assert.match(video, /8 seconds[\s\S]*Fade to black[\s\S]*Waves/);
  const photo = build("creative", "Paper", {
    negative: "dust",
    style: "Editorial",
    camera: "Macro",
  });
  assert.match(photo, /an editorial image[\s\S]*Macro[\s\S]*dust/);
  assert.doesNotMatch(photo, /seconds/);
});
test("upgrading a legacy project keeps the prompt and supports editable settings", () => {
  const { DatabaseSync } = require("node:sqlite");
  const db = new DatabaseSync(":memory:");
  db.exec(
    "CREATE TABLE work_items(id TEXT PRIMARY KEY,account INTEGER,kind TEXT,studio TEXT,title TEXT,prompt TEXT,folder TEXT,updated INTEGER);INSERT INTO work_items VALUES('old',5,'project','creative','Photo','A boat','',1)",
  );
  const work = require("../src/workspace.cjs")(db, (_, msg) => {
    throw Error(msg);
  });
  const old = work.list(5, "project")[0];
  assert.equal(old.prompt, "A boat");
  const draft = { idea: "A boat", options: { lighting: "Moonlight" } };
  work.save(5, { ...old, draft });
  assert.deepEqual(work.list(5, "project")[0].draft, draft);
  db.close();
});

test("game prompts preserve requested mechanics and add only applicable platform checks", () => {
  const online = build("game", "Rescue a climber", {
    engine: "Roblox Studio / Luau",
    players: "Online co-op",
    device: "PC and mobile",
    systems: "Use a rope",
    deliverable: "Playable prototype",
  });
  for (const term of [
    "Luau",
    "two clients",
    "touch controls",
    "Use a rope",
    "runnable code",
  ])
    assert.ok(online.includes(term));
  const solo = build("game", "Lunar survival", {
    players: "Single-player",
    device: "PC",
  });
  assert.doesNotMatch(solo, /two clients|touch controls/);
});
