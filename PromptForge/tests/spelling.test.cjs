"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const engine = require("node:vm").runInThisContext(
  "(()=>{" + fs.readFileSync(path.join(__dirname,"../public/spelling-engine.js"),"utf8") +
  "\nreturn promptSpelling;})()"
);

function fixed(text, exceptions = []) {
  const edits = engine.scan(text, new Set(exceptions)).edits;
  return engine.replace(text, edits, text.length, text.length).value;
}

test("autocorrect handles contractions, transposed letters and studio vocabulary", () => {
  assert.equal(
    fixed("registr before the securty update is publisd"),
    "register before the security update is published",
  );
  assert.equal(fixed("it dont worls"), "it doesn't work");
  assert.equal(
    fixed("I dont need a new templete"),
    "I don't need a new template",
  );
  assert.equal(fixed("whaterver is neccesery"), "whatever is necessary");
  assert.equal(fixed("Hello worls"), "Hello world");
  assert.equal(fixed("worls"), "worls");
  assert.equal(
    fixed("TEH promtp — Cinemtaic ligthing and dramtaic camra movment."),
    "THE prompt — Cinematic lighting and dramatic camera movement.",
  );
});
test("the personal dictionary and protected content survive a batch", () => {
  const keep = [
    "Teh",
    "teh",
    "iPromt",
    "https://teh.test/promt",
    "teh@example.org",
    "promt.js",
    "teh-file",
    "promt_method",
    "C:\\teh\\promt",
    "@promt",
    "[promt to keep]",
    "{{promt}}",
    "\x60promt\x60",
    "\x60\x60\x60js\nlet promt = 2;\n\x60\x60\x60",
    "ქართული",
    "résumé",
  ].join(" ");
  assert.equal(fixed(keep + " promt", ["teh"]), keep + " prompt");
  assert.equal(fixed("\x60\x60\x60\npromt\nteh"), "\x60\x60\x60\npromt\nteh");
});
test("partial input checks protect earlier text and account for cursor movement", () => {
  const text = "teh promt is neccesery";
  const edits = engine.scan(text, new Set(), 4, 9).edits;
  assert.deepEqual(engine.replace(text, edits, 4, 9), {
    value: "teh prompt is neccesery",
    start: 4,
    end: 10,
  });
  const many = engine.scan(text, new Set()).edits;
  const result = engine.replace(text, many, text.length, text.length);
  assert.equal(result.value, "the prompt is necessary");
  assert.equal(result.start, result.value.length);
});
test("dictionary suggestions are optional and skip known words", () => {
  const words = new Set(
    fs
      .readFileSync(path.join(__dirname, "../public/english.txt"), "utf8")
      .split("\n"),
  );
  assert.ok(words.size > 100000);
  assert.equal(fixed("landscpae"), "landscpae");
  assert.ok(engine.alternatives("landscpae", words).includes("landscape"));
  assert.deepEqual(engine.alternatives("mountain", words), []);
});
