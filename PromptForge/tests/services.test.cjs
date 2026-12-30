"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict"),
  { DatabaseSync } = require("node:sqlite");
const workspace = require("../src/workspace.cjs");
const fail = (status, message) => {
  throw Object.assign(Error(message), { status });
};
test("workspace records enforce ownership, persist edits and clear only the owner's history", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(
    "CREATE TABLE accounts(id INTEGER PRIMARY KEY);INSERT INTO accounts VALUES(1),(2)",
  );
  const w = workspace(db, fail),
    base = {
      kind: "project",
      studio: "general",
      prompt: "Draft",
      title: "Proposal",
      folder: "Work",
    };
  const { id } = w.save(1, base);
  w.save(1, { ...base, id, title: "Revised", prompt: "Accepted" });
  assert.equal(w.list(1, "project")[0].title, "Revised");
  assert.throws(() => w.save(2, { ...base, id }), { status: 404 });
  w.remove(2, { id });
  assert.equal(w.list(1, "project").length, 1);
  for (const owner of [1, 2]) w.save(owner, { ...base, kind: "history" });
  w.remove(1, { kind: "history" });
  assert.equal(w.list(2, "history").length, 1);
  w.remove(1, { id });
  assert.equal(w.list(1, "project").length, 0);
});

test("a stale save keeps the newer version of a project", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(
    "CREATE TABLE accounts(id INTEGER PRIMARY KEY); INSERT INTO accounts VALUES(1)",
  );
  const work = workspace(db, fail);
  const original = {
    kind: "project",
    studio: "creative",
    prompt: "First version",
  };
  const snapshot = work.save(1, original);
  const copy = { ...original, ...snapshot };
  work.save(1, { ...copy, prompt: "Approved" });
  assert.throws(() => work.save(1, { ...copy, prompt: "Stale" }), {
    status: 409,
  });
  assert.equal(work.list(1, "project")[0].prompt, "Approved");
  db.close();
});

test("history can reopen a brief with its original options, while older prompts without drafts stay readable", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(
      "CREATE TABLE accounts(id INTEGER PRIMARY KEY); INSERT INTO accounts VALUES(1),(2)",
    );
    const store = workspace(db, fail);
    const item = {
      kind: "history",
      studio: "game",
      title: "Arena",
      prompt: "Design an arena with a clear goal.",
    };
    const draft = {
      idea: "An arena",
      options: { device: "Mobile", engine: "Godot / GDScript" },
    };
    store.save(1, item);
    store.save(1, { ...item, title: "New", draft });
    const rows = store.list(1, "history");
    assert.deepEqual(rows.find((r) => r.title === "New").draft, draft);
    assert.equal(rows.find((r) => r.title === "Arena").draft, null);
    assert.deepEqual(store.list(2, "history"), []);
    assert.throws(
      () =>
        store.save(1, {
          ...item,
          draft: { idea: "bad", options: { device: 10 } },
        }),
      { status: 422 },
    );
  } finally {
    db.close();
  }
});
