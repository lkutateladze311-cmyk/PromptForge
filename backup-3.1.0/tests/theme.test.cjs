"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const read = (name) =>
  fs.readFileSync(path.resolve(__dirname, "..", name), "utf8");

function load(storage) {
  const html = read("index.html");
  const meta = {
    content: html.match(/name="theme-color" content="([^"]+)"/)[1],
  };
  const dataset = { theme: html.match(/data-theme="([^"]+)"/)[1] };
  const icon = {};
  const document = {
    documentElement: { dataset },
    querySelector: (selector) => (selector === "link[rel=icon]" ? icon : meta),
  };
  const window = {};
  vm.runInNewContext(read("public/theme.js"), {
    window,
    document,
    localStorage: storage,
  });
  return {
    state: () => [dataset.theme, meta.content, icon.href],
    apply: window.promptForgeTheme.apply,
  };
}

const classic = ["classic", "#101011", "/mark.svg"];
test("Classic opens on first visit and on upgrade from earlier releases", () => {
  for (const old of [null, "light", "dark", "midnight", "graphite"]) {
    const storage = {
      getItem: (key) => (key === "pf.appearance" ? old : null),
    };
    assert.deepEqual(load(storage).state(), classic);
  }
  assert.deepEqual(load({ getItem: () => "unknown" }).state(), classic);
});

test("theme switch updates the favicon and persists across reloads", () => {
  const db = new Map();
  const storage = {
    getItem: (key) => db.get(key),
    setItem: (key, value) => db.set(key, value),
  };
  const page = load(storage);
  for (const expected of [
    ["midnight", "#131419", "/mark-violet.svg"],
    ["graphite", "#202021", "/mark-violet.svg"],
    classic,
  ]) {
    page.apply(expected[0]);
    assert.deepEqual(page.state(), expected);
    assert.deepEqual(load(storage).state(), expected);
  }
});

test("disabled storage still allows switching for this tab", () => {
  const blocked = () => {
    throw Error("Storage unavailable");
  };
  const page = load({ getItem: blocked, setItem: blocked });
  assert.deepEqual(page.state(), classic);
  page.apply("midnight");
  assert.equal(page.state()[0], "midnight");
  page.apply("classic");
  assert.deepEqual(page.state(), classic);
});
