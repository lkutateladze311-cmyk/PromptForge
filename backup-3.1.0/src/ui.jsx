import { useApp, useTask } from "./hooks.js";
import { useState, useEffect, useRef } from "react";
import {
  Type,
  Image,
  Video,
  X,
  Check,
  LoaderCircle,
  Search,
  Bookmark,
  ArrowRight,
  Copy as CopyIcon,
  FolderOpen,
  Trash2,
  Plus,
  History,
} from "./vendor/icons.mjs";
import { modes, placeholders, fromTemplate } from "./prompts.mjs";
import { templates, removeRows } from "./client.js";
function Gamepad() {
  return (
    <svg
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M8 5h8q4 0 5 6l1 6a2.5 2.5 0 0 1-4.3 2L15 16H9l-2.7 3A2.5 2.5 0 0 1 2 17l1-6q1-6 5-6Z" />
      <path d="M6 11h4M8 9v4M15 12h.1M17.5 9.5h.1" />
    </svg>
  );
}
const icons = { general: Type, creative: Image, video: Video, game: Gamepad };
export function Mode({ studio }) {
  const Icon = icons[studio];
  return (
    <>
      <Icon />
      {modes[studio].label}
    </>
  );
}
export function IconButton({ label, children, className = "", ...props }) {
  return (
    <button
      className={"icon " + className}
      title={label}
      aria-label={label}
      {...props}
    >
      {children}
    </button>
  );
}
export function Progress({ busy, children }) {
  return busy ? (
    <>
      <LoaderCircle className="spin" />
      Working…
    </>
  ) : (
    children
  );
}
export function Modal({
  title,
  children,
  wide = false,
  locked = false,
  variant = "",
  onClose,
}) {
  const { setDialog, toast } = useApp(),
    el = useRef();
  useEffect(() => {
    let node = el.current;
    node.showModal();
    return () => node.close();
  }, []);
  const close = () => {
    if (!locked) {
      if (onClose) onClose();
      else setDialog(null);
    }
  };
  return (
    <dialog
      aria-label={title}
      ref={el}
      className={wide ? "wide" : variant}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === el.current) close();
      }}
    >
      {variant === "auth" && (
        <div className="authArt" aria-hidden="true">
          <div>
            <img src="/mark.svg" width="27" height="27" alt="" />
            PromptForge
          </div>
          <div className="authCaption">
            <b>
              Your creative
              <br />
              workspace.
            </b>
            <span>
              Text &nbsp; / &nbsp; Photo &nbsp; / &nbsp; Video &nbsp; / &nbsp;
              Game
            </span>
          </div>
        </div>
      )}
      <div className="inside">
        <div className="row heading">
          <h2>
            {variant === "auth" && (
              <img src="/mark.svg" width="29" height="29" alt="" />
            )}
            {title}
          </h2>
          <IconButton label="Close" disabled={locked} onClick={close}>
            <X />
          </IconButton>
        </div>
        {children}
        {toast && !onClose && !variant && (
          <p role="status" className="notice">
            {toast.text}
          </p>
        )}
      </div>
    </dialog>
  );
}
export function Copy({ text, small = false, label = "Copy prompt" }) {
  const { notify } = useApp(),
    [ok, set] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      set(true);
      setTimeout(() => set(false), 1600);
    } catch {
      notify("Clipboard blocked. Select your prompt and press Ctrl+C.", true);
    }
  }
  return (
    <button
      title={label}
      aria-label={label}
      className={small ? "icon" : "primary"}
      onClick={copy}
      disabled={!text}
    >
      {ok ? <Check /> : <CopyIcon />}
      {!small && (ok ? "Copied" : label)}
    </button>
  );
}
export function SearchBox({
  value,
  onChange,
  placeholder = "Search templates…",
  autoFocus = false,
}) {
  return (
    <div className="searchbox">
      <Search />
      <input
        type="search"
        aria-label={placeholder}
        autoFocus={autoFocus}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
export function Empty({ icon: Icon, title, detail, action, click }) {
  return (
    <div className="empty">
      <Icon />
      <h3>{title}</h3>
      <p>{detail}</p>
      {action && (
        <button className="secondary" onClick={click}>
          {action}
          <ArrowRight />
        </button>
      )}
    </div>
  );
}
function Card({ item }) {
  const { stars, favorite, setDialog } = useApp(),
    selected = stars.includes(item.id);
  return (
    <article className={"tile " + item.studio}>
      <button
        className="cover"
        onClick={() => setDialog({ type: "template", item })}
      >
        <img loading="lazy" alt="" src={item.picture} />
        <span className="badge">
          <Mode studio={item.studio} />
          {item.locked && " · " + item.tier}
        </span>
        <span className="caption">{item.title}</span>
      </button>
      <IconButton
        label={(selected ? "Unfavorite " : "Favorite ") + item.title}
        aria-pressed={selected}
        className={"star " + (selected ? "marked" : "")}
        onClick={() => favorite(item.id)}
      >
        <Bookmark />
      </IconButton>
    </article>
  );
}
export function Preview({ item: original }) {
  const { replaceDraft, go, settings, update } = useApp(),
    [values, set] = useState({});
  const item = templates.find((t) => t.id === original.id) || original;
  if (item.locked)
    return (
      <Modal title={item.title}>
        <div className="pic">
          <img src={item.picture} alt="" />
        </div>
        <p>
          Available with {item.tier} or higher · {item.category}
        </p>
        <button className="primary" onClick={() => go("pricing")}>
          Compare plans
        </button>
      </Modal>
    );
  const fields = placeholders(item),
    d = fromTemplate(item, values);
  return (
    <Modal title={item.title}>
      <div className="pic">
        <img src={item.picture} alt="" />
        <span className="badge">
          <Mode studio={item.studio} />
        </span>
      </div>
      <p className="eyebrow">
        {item.category} · {item.difficulty} · {item.platform}
      </p>
      <p className="bright">{d.idea}</p>
      {!fields.length && (
        <label>
          Adapt the brief
          <textarea
            rows={3}
            value={values.brief ?? d.idea}
            onChange={(e) => set({ brief: e.target.value })}
          />
        </label>
      )}
      {fields.length > 0 && (
        <div className="stack">
          <small>Fill in the brackets now or edit them in the studio.</small>
          {fields.map((k) => (
            <label key={k}>
              {k}
              <input
                maxLength={500}
                placeholder={"[" + k + "]"}
                value={values[k] || ""}
                onChange={(e) => set({ ...values, [k]: e.target.value })}
              />
            </label>
          ))}
        </div>
      )}
      <details>
        <summary>Prompt details</summary>
        {Object.entries(d.options)
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <p key={k}>
              <b>{k}</b> · {v}
            </p>
          ))}
      </details>
      <button
        className="primary block"
        onClick={() => {
          update({
            recent: [
              item.id,
              ...(settings.recent || []).filter((x) => x !== item.id),
            ].slice(0, 16),
          });
          replaceDraft(
            item.studio,
            { ...d, idea: values.brief || d.idea },
            true,
          );
        }}
      >
        Use template <ArrowRight />
      </button>
    </Modal>
  );
}
function Filter({ mode, setMode }) {
  return (
    <div className="filters">
      {["all", ...Object.keys(modes)].map((k) => (
        <button key={k} aria-pressed={mode === k} onClick={() => setMode(k)}>
          {k === "all" ? "All" : <Mode studio={k} />}
        </button>
      ))}
    </div>
  );
}
// Keep each studio’s preview strip varied, even when templates share artwork.
const featuredByStudio = () =>
  Object.fromEntries(
    Object.keys(modes).map((studio) => {
      const seen = new Set();
      const items = templates.filter((t, i) => {
        if (t.studio !== studio && !(studio === "general" && i < 4))
          return false;
        if (seen.has(t.picture)) return false;
        seen.add(t.picture);
        return true;
      });
      return [studio, items];
    }),
  );
function variedCovers(items) {
  const seen = new Set(),
    first = [],
    rest = [];
  for (const item of items) {
    if (first.length < 16 && !seen.has(item.picture)) {
      first.push(item);
      seen.add(item.picture);
    } else rest.push(item);
  }
  return [...first, ...rest];
}
export function Library({ featured = false, saved = false }) {
  const { go, stars, studio, settings } = useApp();
  const [view, setView] = useState("All templates");
  const [q, query] = useState(""),
    [type, mode] = useState("all"),
    [cat, setCat] = useState(""),
    [limit, more] = useState(16);
  const group = templates.filter(
    (t) =>
      (view === "All templates" ||
        (view === "Recently used"
          ? settings.recent?.includes(t.id)
          : !t.locked)) &&
      (!saved || stars.includes(t.id)) &&
      (type === "all" || t.studio === type),
  );
  const [page, turn] = useState(0);
  const picks = featuredByStudio()[studio];
  const pages = Math.ceil(picks.length / 4);
  const filtered = featured
    ? Array.from(
        { length: Math.min(4, picks.length) },
        (_, i) => picks[(page * 4 + i) % picks.length],
      )
    : group.filter(
        (t) =>
          (!cat || cat === t.category) &&
          [t.title, t.category, ...Object.values(t.record || {})]
            .join(" ")
            .toLowerCase()
            .includes(q.toLowerCase().trim()),
      );
  const results =
    featured || saved || q || cat || type !== "all"
      ? filtered
      : variedCovers(filtered);
  function reset(t) {
    mode(t);
    setCat("");
    more(16);
  }
  return (
    <section className={featured ? "featured" : ""}>
      {featured ? (
        <div className="row heading">
          <h2>Featured templates</h2>
          <div className="browseStrip">
            {pages > 1 && (
              <>
                <IconButton
                  label="Previous templates"
                  onClick={() => turn((p) => (p + pages - 1) % pages)}
                >
                  <ArrowRight />
                </IconButton>
                <IconButton
                  label="Next templates"
                  onClick={() => turn((p) => (p + 1) % pages)}
                >
                  <ArrowRight />
                </IconButton>
              </>
            )}
            <button className="link" onClick={() => go("templates")}>
              View all <ArrowRight />
            </button>
          </div>
        </div>
      ) : (
        <>
          <h1>{saved ? "Favorites" : "Template library"}</h1>
          <p>
            {saved
              ? "Templates you bookmarked in this workspace."
              : templates.filter((t) => !t.locked).length +
                " included · " +
                templates.length +
                " ready-to-edit prompts for writing, photography, video, and games."}
          </p>
          <div className="toolbar">
            <Filter mode={type} setMode={reset} />
            <select
              aria-label="Availability"
              value={view}
              onChange={(e) => setView(e.target.value)}
            >
              <option>All templates</option>
              <option>Included</option>
              <option>Recently used</option>
            </select>
            <button
              className="link"
              onClick={() => {
                reset("all");
                query("");
                setView("All templates");
              }}
            >
              Clear filters
            </button>
            <SearchBox value={q} onChange={query} />
            <select
              aria-label="Filter by category"
              value={cat}
              onChange={(e) => setCat(e.target.value)}
            >
              <option value="">All categories</option>
              {[...new Set(group.map((t) => t.category))].sort().map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <small>{results.length} templates</small>
        </>
      )}
      {results.length ? (
        <div className="tiles" aria-live={featured ? "polite" : undefined}>
          {results.slice(0, limit).map((t) => (
            <Card key={t.id} item={t} />
          ))}
        </div>
      ) : (
        <Empty
          icon={saved ? Bookmark : Search}
          title={saved && !stars.length ? "No favorites yet" : "No matches"}
          detail={
            saved && !stars.length
              ? "Use the bookmark on any template to save it here."
              : "Try a different search or category."
          }
          action={saved && !stars.length ? "Browse templates" : "Reset filters"}
          click={() => {
            reset("all");
            query("");
            if (saved && !stars.length) go("templates");
          }}
        />
      )}
      {limit < results.length && (
        <button className="secondary more" onClick={() => more(limit + 24)}>
          Show more <Plus />
        </button>
      )}
    </section>
  );
}
export function Projects({ kind = "project", recent = false }) {
  const {
    rows,
    openProject,
    go,
    refreshRows,
    user,
    notify,
    newDraft,
    setDialog,
  } = useApp();
  const [q, query] = useState(""),
    [type, mode] = useState("all"),
    [folder, choose] = useState("");
  const history = kind === "history",
    all = rows[kind],
    list = all.filter(
      (r) =>
        (!folder || r.folder === folder) &&
        (type === "all" || type === r.studio) &&
        [r.title, r.prompt, r.folder]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    );
  const [busy, run] = useTask();
  function remove(id) {
    setDialog({
      type: "confirm",
      title: id
        ? "Delete this " + (history ? "prompt" : "project") + "?"
        : "Clear all history?",
      detail: id
        ? "This item will be permanently deleted."
        : "All generated prompts will be removed from history. Saved projects are kept.",
      action: id ? "Delete" : "Clear all",
      proceed: () =>
        run(async () => {
          await removeRows(kind, id, user);
          choose("");
          await refreshRows();
          notify("Deleted");
        }),
    });
  }
  if (recent && !all.length) return null;
  return (
    <section className={recent ? "recent" : ""}>
      {recent ? (
        <div className="row heading">
          <h2>Recent projects</h2>
          {!!all.length && (
            <button className="link" onClick={() => go("projects")}>
              View all <ArrowRight />
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="row">
            <h1>{history ? "History" : "My projects"}</h1>
            {history ? (
              !!all.length && (
                <button onClick={() => remove()} disabled={busy}>
                  <Trash2 />
                  Clear history
                </button>
              )
            ) : (
              <button className="secondary" onClick={() => newDraft()}>
                <Plus />
                New prompt
              </button>
            )}
          </div>
          <p>
            {history
              ? "Generated prompts and AI improvements"
              : "Saved prompts and their studio settings"}{" "}
            {user.signedIn ? "in your account." : "on this browser."}
          </p>
          <div className="toolbar">
            <Filter mode={type} setMode={mode} />
            <SearchBox
              placeholder={"Search " + (history ? "history" : "projects") + "…"}
              value={q}
              onChange={query}
            />
            {!history && (
              <select
                value={folder}
                aria-label="Folder"
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">All folders</option>
                {[...new Set(all.map((i) => i.folder).filter(Boolean))].map(
                  (f) => (
                    <option key={f}>{f}</option>
                  ),
                )}
              </select>
            )}
          </div>
        </>
      )}
      {!list.length ? (
        <Empty
          icon={history ? History : FolderOpen}
          title={
            all.length
              ? "No matches"
              : history
                ? "No prompts yet"
                : "No saved projects yet"
          }
          detail={
            all.length
              ? "Try a different filter."
              : history
                ? "Build a prompt to start your history."
                : "Save a prompt in the studio to pick up where you left off."
          }
          action={!recent && !all.length ? "Open studio" : ""}
          click={() => go("studio")}
        />
      ) : (
        <div className="list">
          {list.slice(0, recent ? 3 : undefined).map((r) => {
            const Icon = icons[r.studio];
            return (
              <div className="record" key={r.id}>
                <button onClick={() => openProject(r)}>
                  <span className="sq">
                    <Icon />
                  </span>
                  <span className="grow">
                    <b>{r.title}</b>
                    <small>
                      {r.folder && r.folder + " / "}
                      {r.prompt}
                    </small>
                  </span>
                  <time>{new Date(r.updated).toLocaleDateString()}</time>
                </button>
                <Copy text={r.prompt} small />
                <IconButton
                  label={"Delete " + r.title}
                  disabled={busy}
                  onClick={() => remove(r.id)}
                >
                  <Trash2 />
                </IconButton>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
export function Finder() {
  const { go, setDialog, rows, openProject, pages } = useApp(),
    [q, set] = useState("");
  const [index, highlight] = useState(0);
  const matches = (s) => s.toLowerCase().includes(q.trim().toLowerCase());
  const results = [
    ...Object.entries(pages).map(([k, [title, Icon]]) => ({
      title,
      Icon,
      sub: "Page",
      run: () => go(k),
    })),
    ...rows.project.map((r) => ({
      title: r.title,
      sub: "Project",
      Icon: FolderOpen,
      run: () => openProject(r),
    })),
    ...rows.history.map((r) => ({
      title: r.title,
      sub: "History",
      Icon: History,
      run: () => openProject(r),
    })),
    ...templates.map((t) => ({
      title: t.title,
      sub: modes[t.studio].label,
      Icon: icons[t.studio],
      run: () => setDialog({ type: "template", item: t }),
    })),
  ]
    .filter((i) => matches(i.title + " " + i.sub))
    .slice(0, 12);
  return (
    <Modal title="Search workspace">
      <div
        onKeyDown={(e) => {
          if (
            e.target.tagName !== "INPUT" ||
            !results.length ||
            e.nativeEvent.isComposing
          )
            return;
          if (e.key === "Enter") results[index]?.run();
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const next =
              (index + (e.key === "ArrowDown" ? 1 : -1) + results.length) %
              results.length;
            highlight(next);
            const rows = e.currentTarget.querySelectorAll(".finder button");
            rows[next]?.scrollIntoView({ block: "nearest" });
          }
        }}
      >
        <SearchBox
          autoFocus
          value={q}
          onChange={(v) => {
            set(v);
            highlight(0);
          }}
          placeholder="Search prompts, projects and templates…"
        />
        <div className="finder">
          {results.map(({ title, sub, Icon, run }, i) => (
            <button
              key={i}
              className={index === i ? "active" : ""}
              onMouseMove={() => highlight(i)}
              onClick={run}
            >
              <Icon />
              <b>{title}</b>
              <small>{sub}</small>
            </button>
          ))}
          {!results.length && <p>No results</p>}
        </div>
      </div>
    </Modal>
  );
}
