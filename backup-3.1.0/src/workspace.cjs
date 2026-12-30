"use strict";
const { randomUUID } = require("node:crypto");
function workspace(db, fail) {
  db.exec(`CREATE TABLE IF NOT EXISTS work_items(id TEXT PRIMARY KEY, account INTEGER NOT NULL REFERENCES accounts(id), kind TEXT NOT NULL,studio TEXT NOT NULL,title TEXT NOT NULL,prompt TEXT NOT NULL,folder TEXT NOT NULL, updated INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS work_account ON work_items(account,kind,updated)`);
  if (
    !db
      .prepare("PRAGMA table_info(work_items)")
      .all()
      .some((c) => c.name === "draft")
  )
    db.exec("ALTER TABLE work_items ADD COLUMN draft TEXT");
  function save(account, data) {
    let draft = null;
    if (data.draft && (data.kind === "project" || data.kind === "history")) {
      const { idea, options } = data.draft;
      if (
        typeof idea !== "string" ||
        !options ||
        Array.isArray(options) ||
        typeof options !== "object" ||
        Object.values(options).some((v) => typeof v !== "string")
      )
        fail(422, "Invalid project fields.");
      draft = JSON.stringify({ idea, options });
      if (draft.length > 45000) fail(422, "Shorten the project fields.");
    }
    const { kind, studio, prompt } = data;
    if (
      !["project", "history"].includes(kind) ||
      !["general", "creative", "video", "game"].includes(studio) ||
      typeof prompt !== "string" ||
      !prompt.trim() ||
      prompt.length > 60000
    )
      fail(422, "Enter a prompt of up to 60,000 characters.");
    const title =
      String(data.title || prompt.trim().split("\n")[0])
        .trim()
        .slice(0, 120) || "Untitled prompt";
    const folder = String(data.folder || "")
      .trim()
      .slice(0, 80);
    const id = data.id || randomUUID();
    let updated = Date.now();
    if (data.id) {
      const exists = db
        .prepare(
          "SELECT updated FROM work_items WHERE id=? AND account=? AND kind='project'",
        )
        .get(id, account);
      if (!exists)
        fail(404, "Project unavailable. Save a copy to keep your changes.");
      const expected = data.updated ?? exists.updated;
      updated = Math.max(updated, exists.updated + 1);
      const edit =
        db.prepare(`UPDATE work_items SET title=?,prompt=?,folder=?,draft=?,updated=?
        WHERE id=? AND account=? AND kind='project' AND updated=?`);
      if (
        !edit.run(title, prompt, folder, draft, updated, id, account, expected)
          .changes
      )
        fail(
          409,
          "This project changed in another tab. Save a copy or reopen the latest version.",
        );
    } else {
      db.prepare(
        "INSERT INTO work_items (id,account,kind,studio,title,prompt,folder,updated,draft) VALUES(?,?,?,?,?,?,?,?,?)",
      ).run(id, account, kind, studio, title, prompt, folder, updated, draft);
    }
    return { id, updated };
  }
  function list(account, kind) {
    return db
      .prepare(
        "SELECT id,kind,studio,title,prompt,folder,updated,draft FROM work_items WHERE account=? AND kind=? ORDER BY updated DESC",
      )
      .all(account, kind)
      .map((row) => ({ ...row, draft: JSON.parse(row.draft) }));
  }
  function remove(account, { id, kind }) {
    if (id)
      db.prepare("DELETE FROM work_items WHERE account=? AND id=?").run(
        account,
        id,
      );
    else if (kind === "history")
      db.prepare(
        "DELETE FROM work_items WHERE account=? AND kind='history'",
      ).run(account);
    else fail(400, "Choose an item.");
    return { ok: true };
  }
  return { save, list, remove };
}
module.exports = workspace;
