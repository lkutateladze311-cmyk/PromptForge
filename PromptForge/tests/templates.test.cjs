"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

test("each studio record has a usable brief and a local preview with the correct cache key", () => {
  const root = path.join(__dirname, "..", "public");
  const source = fs.readFileSync(
    path.join(root, "../src/collections.cjs"),
    "utf8",
  );
  const { collections, studioInfo } = vm.runInNewContext(
    "var module={};" + source + ";({collections,studioInfo})",
  );
  const expected = { creative: 120, general: 107, video: 32 };
  function preview(file) {
    assert.match(file, /^previews\/[a-zA-Z0-9]+-[a-f0-9]{12}\.webp$/);
    const bytes = fs.readFileSync(path.join(root, file));
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
    const hash = crypto
      .createHash("sha256")
      .update(bytes)
      .digest("hex")
      .slice(0, 12);
    assert.ok(file.endsWith("-" + hash + ".webp"), file);
  }
  for (const [studio, count] of Object.entries(expected)) {
    preview(studioInfo[studio].art);
    const { records, pictures } = collections[studio];
    assert.ok(Object.keys(records).length >= count);
    for (const [key, item] of Object.entries(records)) {
      assert.ok(item.category && (item.subject || item.goal), key);
      preview(pictures[key]);
    }
  }
});
