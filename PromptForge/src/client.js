/* global promptSpelling */
import { build, blank } from "./prompts.mjs";
export let templates = [];
export function installTemplates(items) {
  templates = items;
}
export const spelling = promptSpelling;
export async function api(route, data, refreshed = false) {
  const res = await fetch("/api/" + route, {
    method: data ? "POST" : "GET",
    headers: {
      "X-PromptForge-Token":
        document.querySelector("meta[name=local-ticket]")?.content || "",
      "Content-Type": "application/json",
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("Start the app with npm start or npm run dev.");
  const value = await res.json();
  // A restart invalidates the per-process page token. Only retry an explicit
  // pre-routing rejection, never a timeout or an ambiguous save.
  if (!refreshed && res.status === 403 && value.code === "STALE_PAGE") {
    const html = await fetch("/", { cache: "no-store", redirect: "error" });
    const match = (await html.text()).match(
      /name="local-ticket" content="([a-zA-Z0-9_-]{43})"/,
    );
    const meta = document.querySelector("meta[name=local-ticket]");
    if (match && meta) {
      meta.content = match[1];
      return api(route, data, true);
    }
  }
  if (!res.ok)
    throw Object.assign(Error(value.error || "Request failed."), {
      code: value.code,
      retryAt: value.retryAt,
      model: value.model,
    });
  return value;
}
export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function write(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    throw Error(
      "Browser storage is full or blocked. Download your prompt before closing.",
    );
  }
}
export function download(text, name, ext = "txt") {
  const a = document.createElement("a");
  a.download =
    (name
      .replace(/[^\p{L}\p{N}_ -]/gu, "")
      .trim()
      .slice(0, 80) || "PromptForge") +
    "." +
    ext;
  saveDownload(a, new Blob([text], { type: "text/plain;charset=utf-8" }));
}
export function saveDownload(a, blob) {
  a.href = URL.createObjectURL(blob);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export const keyFor = (kind) => "pf2." + kind;
export function deviceRows(kind) {
  const rows = read(keyFor(kind), null);
  if (rows) return rows;
  if (kind === "history") return [];
  const all = [];
  for (const [studio, key] of Object.entries({
    general: "promptforge_general_projects",
    creative: "promptforge_projects",
    video: "promptforge_video_projects_v1",
  })) {
    const items = read(key, []);
    if (!Array.isArray(items)) continue;
    for (const item of items) {
      const { refinement, subject, goal, ...options } =
        item.data || item.fields || {};
      const idea = subject || goal || "";
      const prompt =
        item.prompt || refinement?.text || build(studio, idea, options);
      if (prompt)
        all.push({
          kind,
          studio,
          id: studio + "-" + item.id,
          title: item.title || item.name || "Imported prompt",
          prompt,
          updated: Date.parse(item.updatedAt || item.createdAt) || Date.now(),
          draft: { ...blank(), idea, options, output: prompt },
        });
    }
  }
  return all.sort((a, b) => b.updated - a.updated);
}
export const getRows = (kind, user) =>
  user.signedIn
    ? api("work?kind=" + kind + "&owner=" + encodeURIComponent(user.name))
    : deviceRows(kind);
export async function storeRow(item, user) {
  if (user.signedIn)
    return { ...item, ...(await api("work", { ...item, owner: user.name })) };
  const rows = deviceRows(item.kind);
  if (item.id && rows.find((r) => r.id === item.id)?.updated !== item.updated)
    throw Error("This project changed. Reopen it or save a copy.");
  if (item.kind === "project" && !item.id && rows.length >= 5)
    throw Error(
      "Guest project limit reached. Update or remove an existing project.",
    );
  const row = {
    ...item,
    id: item.id || crypto.randomUUID(),
    updated: Date.now(),
  };
  let updated = [row, ...rows.filter((r) => r.id !== row.id)];
  if (item.kind === "history") updated = updated.slice(0, 40);
  write(keyFor(item.kind), updated);
  return row;
}
export async function removeRows(kind, id, user) {
  if (user.signedIn) return api("remove", { kind, id, owner: user.name });
  write(keyFor(kind), id ? deviceRows(kind).filter((r) => r.id !== id) : []);
}

export function announceSession() {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel("pf-accounts");
  channel.postMessage("refresh");
  channel.close();
}

export async function google(link, credentials = {}) {
  const r = await api("google/start", { link, ...credentials });
  location.assign(r.url);
}
