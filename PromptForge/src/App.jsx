import { useState, useRef, useEffect, useCallback } from "react";
import {
  Sparkles,
  LayoutGrid,
  Bookmark,
  FolderOpen,
  History,
  Settings,
  Search,
  PanelLeft,
  X,
  LogOut,
  ChevronDown,
  Menu,
  HelpCircle,
  Crown,
  Check,
  AlertCircle,
  ArrowUpRight,
  FileText,
} from "./vendor/icons.mjs";
import "./App.css";
import {
  Modal,
  IconButton,
  Projects,
  Library,
  Finder,
  Preview,
  Mode,
} from "./ui.jsx";
import { Improve } from "./Workflow.jsx";
import { Device } from "./Owner.jsx";
import { Team } from "./Team.jsx";
import "./Forge.css";
import { Engine, Studio, SaveProject } from "./Studio.jsx";
import { Plans, Settings as Preferences } from "./Account.jsx";
import { SigninSetup, LinkGoogle } from "./Providers.jsx";
import "./Experience.css";
import "./Workbench.css";
import { revise, step } from "./editing.mjs";
import { Auth, Recovery } from "./Auth.jsx";
import {
  api,
  announceSession,
  read,
  write,
  getRows,
  storeRow,
  installTemplates,
} from "./client.js";
import { AppState, useApp } from "./hooks.js";
import { modes, blank } from "./prompts.mjs";
const pages = {
  studio: ["Prompt studio", Sparkles],
  templates: ["Templates", LayoutGrid],
  projects: ["My projects", FolderOpen],
  favorites: ["Favorites", Bookmark],
  history: ["History", History],
  settings: ["Settings", Settings],
  pricing: ["Plans & billing", Crown],
};
const current = () =>
  Object.hasOwn(pages, location.pathname.slice(1))
    ? location.pathname.slice(1)
    : "studio";
const dialogs = {
  auth: Auth,
  setup: SigninSetup,
  linkGoogle: LinkGoogle,
  device: Device,
  team: Team,
  template: Preview,
  save: SaveProject,
  improve: Improve,
  engine: Engine,
  find: Finder,
  help: Help,
  confirm: ConfirmChange,
};
function Help() {
  return (
    <Modal title="Using PromptForge">
      <h3>Build a prompt</h3>
      <p>
        Choose Text, Photo, Video, or Game. Type an idea, use a template, or
        press + to add text from a file. Open Customize to set specific
        requirements. Each studio remembers its own draft. Choose Write script
        for actual source code, a timed video script or dialogue. Select the
        format and one to five scripts. Use Import files to revise existing
        work, Download ZIP to keep a set, or Fix bugs for code repairs. Remove
        secrets and personal information before sending. Review your input and
        confirm once. Keep the tab open for the result. Cooldowns update
        automatically without resending your request.
      </p>
      <h3>Refine and save</h3>
      <p>
        Press the arrow to generate a local prompt. Select Edit prompt to change
        the result. Copy it to your preferred AI tool to create the final
        content. Use Compare to check changes or open Prompt review to add
        details locally. Save your project after editing.
      </p>
      <h3>Keyboard shortcuts</h3>
      <p>
        Enter · Generate your prompt on a computer
        <br />
        Shift + Enter · Add a new line
        <br />
        In the expanded editor, Enter adds a line. Ctrl + Enter generates.
        <br />
        Ctrl + S · Save a prompt
        <br />
        Ctrl + K · Search the workspace
        <br />
        Alt + N · New prompt
        <br />
        Esc · Close a dialog
      </p>
    </Modal>
  );
}
function Profile() {
  const { user, go, setDialog, refresh, notify } = useApp();
  const [open, setOpen] = useState(false);
  const area = useRef();
  useEffect(() => {
    if (!open) return;
    const outside = (e) => {
      if (!area.current?.contains(e.target)) setOpen(false);
    };
    const escape = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        area.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  if (!user.signedIn)
    return (
      <>
        <button
          className="signin primary"
          onClick={() => setDialog({ type: "auth" })}
        >
          Sign in
        </button>
        {user.localReady && (
          <button
            className="signup secondary"
            onClick={() => setDialog({ type: "auth", initial: "register" })}
          >
            Sign up for free
          </button>
        )}
      </>
    );
  const label = user.email?.split("@")[0] || user.name;
  return (
    <div className="profile" ref={area}>
      <button
        className="who"
        aria-label="Account menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <b>{label.slice(0, 1).toUpperCase()}</b>
        <span>{label}</span>
        <ChevronDown />
      </button>
      {open && (
        <div className="accountMenu">
          <strong>{user.email || user.name}</strong>
          <small>
            {user.plan} plan ·{" "}
            {user.localAccount ? "This computer" : "Online account"}
          </small>
          <button
            onClick={() => {
              setOpen(false);
              go("settings");
            }}
          >
            <Settings />
            Account settings
          </button>
          <button
            onClick={() => {
              setOpen(false);
              go("projects");
            }}
          >
            <FolderOpen />
            My projects
          </button>
          <button
            onClick={async () => {
              setOpen(false);
              try {
                await api("logout", { owner: user.name });
                announceSession();
                await refresh();
              } catch (e) {
                notify(e.message, true);
              }
            }}
          >
            <LogOut />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}
function ConfirmChange({ title, detail, action, proceed, cancel }) {
  const { setDialog } = useApp();
  const back = () => setDialog(cancel || null);
  return (
    <Modal title={title} onClose={back}>
      <p>{detail}</p>
      <div className="row end">
        <button className="secondary" onClick={back}>
          Cancel
        </button>
        <button
          className="primary"
          onClick={() => {
            setDialog(null);
            proceed();
          }}
        >
          {action}
        </button>
      </div>
    </Modal>
  );
}

function ThemeButton() {
  const { palettes, apply } = window.promptForgeTheme;
  const [theme, setTheme] = useState(
    () => document.documentElement.dataset.theme,
  );
  const index = palettes.findIndex((item) => item.id === theme);
  const next = palettes[(index + 1) % palettes.length];
  function toggle() {
    apply(next.id);
    setTheme(next.id);
  }
  return (
    <IconButton
      label={`Use ${next.label} theme`}
      onClick={toggle}
      className="themeToggle"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {next.id === "graphite" ? (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" />
          </>
        ) : next.id === "classic" ? (
          <>
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="4" fill="#ff8b50" stroke="none" />
          </>
        ) : (
          <path d="M21 13A9.1 9.1 0 0 1 11 3 9.1 9.1 0 1 0 21 13Z" />
        )}
      </svg>
    </IconButton>
  );
}

function StudioMenu() {
  const { studio, changeStudio, go, page } = useApp();
  const el = useRef();
  const [open, toggle] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (!el.current?.contains(e.target)) toggle(false);
    };
    const key = (e) => {
      if (e.key === "Escape") {
        toggle(false);
        el.current?.querySelector("button").focus();
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("focusin", close);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("focusin", close);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <div ref={el} className="studioMenu">
      <button
        className="menuTitle"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        Prompt studio <ChevronDown />
      </button>
      {open && (
        <div className="studioPopup" aria-label="Choose studio">
          {Object.keys(modes).map((k) => (
            <button
              key={k}
              className={k}
              onClick={() => {
                toggle(false);
                changeStudio(k);
                go("studio");
              }}
            >
              <Mode studio={k} />
              {k === studio && page === "studio" && <Check />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Frame({ children }) {
  const { user, go, page, newDraft, setDialog, rows, openProject, stars } =
    useApp();
  const [collapsed, collapse] = useState(() => read("pf2.collapse", false));
  const [open, drawer] = useState(false);
  const panel = useRef(),
    menu = useRef();
  function navigate(p) {
    drawer(false);
    go(p);
  }
  function toggleSidebar() {
    const next = !collapsed;
    collapse(next);
    try {
      write("pf2.collapse", next);
    } catch {
      /* keep state in memory */
    }
  }
  useEffect(() => {
    if (!open) return;
    const opener = menu.current?.querySelector(".hamburger");
    panel.current?.querySelector(".drawerClose")?.focus();
    const close = (e) => {
      if (e.key === "Escape") drawer(false);
    };
    const larger = window.matchMedia("(min-width: 901px)");
    const reset = () => {
      if (larger.matches) drawer(false);
    };
    addEventListener("keydown", close);
    larger.addEventListener("change", reset);
    return () => {
      removeEventListener("keydown", close);
      larger.removeEventListener("change", reset);
      if (!document.querySelector("dialog[open]")) opener?.focus();
    };
  }, [open]);
  function link(k) {
    const [name, Icon] = pages[k];
    const count =
      k === "favorites"
        ? stars.length
        : k === "projects"
          ? rows.project.length
          : 0;
    return (
      <button
        key={k}
        title={name}
        aria-current={page === k ? "page" : undefined}
        onClick={() => navigate(k)}
      >
        <Icon />
        <span>{name}</span>
        {count > 0 && <span className="navCount">{count}</span>}
      </button>
    );
  }
  const recent = [];
  for (const row of [
    ...rows.project.slice(0, 14),
    ...rows.history.slice(0, 14),
  ].sort((a, b) => b.updated - a.updated)) {
    if (recent.length === 10) break;
    if (
      !recent.some(
        (item) =>
          item.studio === row.studio &&
          (item.prompt === row.prompt || item.title === row.title),
      )
    )
      recent.push(row);
  }
  const find = () => {
    drawer(false);
    setDialog({ type: "find" });
  };
  return (
    <div
      className={"app " + (collapsed ? "mini " : "") + (open ? "opened" : "")}
    >
      {open && (
        <button
          tabIndex={-1}
          aria-label="Close menu"
          className="scrim"
          onClick={() => drawer(false)}
        />
      )}
      <aside ref={panel} aria-label="Sidebar">
        <div className="brandBar">
          <button
            className="brand"
            title="PromptForge home"
            onClick={() => navigate("studio")}
          >
            <img src="/mark.svg" alt="" width="27" height="27" />
            <span>PromptForge</span>
          </button>
          <IconButton
            label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="collapse"
            onClick={toggleSidebar}
          >
            <PanelLeft />
          </IconButton>
          <IconButton
            label="Close sidebar"
            className="drawerClose"
            onClick={() => drawer(false)}
          >
            <X />
          </IconButton>
        </div>
        <div className="navScroll">
          <nav aria-label="Create">
            <button
              className={page === "studio" ? "new active" : "new"}
              title="New prompt (Alt+N)"
              aria-label="New prompt"
              onClick={() => {
                drawer(false);
                newDraft();
              }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 4H6a3 3 0 0 0-3 3v11a3 3 0 0 0 3 3h11a3 3 0 0 0 3-3v-6" />
                <path d="m10 14 1-4 7.3-7.3a2.15 2.15 0 0 1 3 3L14 13Z" />
              </svg>
              <span>New prompt</span>
            </button>
            <button
              title="Search prompts"
              onClick={find}
              aria-label="Search prompts"
            >
              <Search />
              <span>Search prompts</span>
              <kbd>Ctrl K</kbd>
            </button>
          </nav>
          <nav aria-label="Workspace">
            <p>Workspace</p>
            {["templates", "projects", "favorites", "history"].map(link)}
          </nav>
          {!!recent.length && (
            <nav className="recents" aria-label="Recent prompts">
              <p>Recent</p>
              {recent.map((r) => (
                <button
                  key={r.id}
                  title={r.title}
                  onClick={() => {
                    drawer(false);
                    openProject(r);
                  }}
                >
                  {r.kind === "project" ? <FileText /> : null}
                  <span>{r.title}</span>
                </button>
              ))}
            </nav>
          )}
        </div>
        <nav className="bottom" aria-label="Preferences">
          {user.admin && (
            <button
              className="ownerChip"
              onClick={() => setDialog({ type: "device" })}
            >
              <Crown />
              <span>
                {user.preview ? "Preview · " + user.preview : "Owner dashboard"}
              </span>
            </button>
          )}
          <button
            className="plan"
            title="Plans & billing"
            onClick={() => navigate("pricing")}
          >
            <Crown />
            <span>
              {user.plan && user.plan !== "Free"
                ? "Manage plan"
                : "Upgrade plan"}
            </span>
            <ArrowUpRight />
          </button>
          {link("settings")}
          <button
            title="Help & shortcuts"
            onClick={() => {
              drawer(false);
              setDialog({ type: "help" });
            }}
          >
            <HelpCircle />
            <span>Help & shortcuts</span>
          </button>
        </nav>
      </aside>
      <main
        className={page === "studio" ? "home" : "page " + page}
        inert={open}
        ref={menu}
      >
        <header>
          <IconButton
            className="hamburger"
            label="Open menu"
            onClick={() => drawer(true)}
          >
            <Menu />
          </IconButton>
          <StudioMenu />
          <div className="spacer" />
          <ThemeButton />
          <Profile />
        </header>
        <div className="content" key={page}>
          {children}
        </div>
      </main>
    </div>
  );
}
export default function App() {
  const [data, set] = useState({
      account: {},
      billing: { enabled: [] },
      plans: [],
    }),
    [error, err] = useState(false),
    [secret, showSecret] = useState(null);
  const latest = useRef(0);
  const lastAccount = useRef();
  async function refresh() {
    const seq = ++latest.current;
    const txn = new URLSearchParams(location.search).get("transaction") || "";
    const next = await api("catalog?transaction=" + encodeURIComponent(txn));
    if (seq !== latest.current) return next.account;
    if (lastAccount.current && lastAccount.current !== next.account.name) {
      try {
        sessionStorage.removeItem("pf2.tab." + lastAccount.current);
      } catch {
        /* unavailable */
      }
    }
    lastAccount.current = next.account.name;
    showSecret((old) => (old?.name === next.account.name ? old : null));
    installTemplates(next.templates);
    set(next);
    err(false);
    return next.account;
  }
  useEffect(() => {
    const fetchData = () => refresh().catch(() => err(true));
    fetchData();
    const channel =
      typeof BroadcastChannel !== "undefined" &&
      new BroadcastChannel("pf-accounts");
    if (channel) channel.onmessage = fetchData;
    const check = setInterval(() => {
      if (document.visibilityState === "visible" && lastAccount.current)
        fetchData();
    }, 60000);
    window.addEventListener("focus", fetchData);
    return () => {
      clearInterval(check);
      if (channel) channel.close();
      window.removeEventListener("focus", fetchData);
    };
  }, []);
  if (data.account.signedIn === undefined && error)
    return (
      <button className="warn" onClick={() => location.reload()}>
        Keep the server running and reconnect
      </button>
    );
  if (data.account.signedIn === undefined && !error)
    return <div className="loading">Opening PromptForge…</div>;
  return (
    <>
      <div aria-hidden="true" className="splash30">
        <img alt="" width="40" src="/mark.svg" />
        PromptForge
      </div>
      {error && (
        <button className="warn" onClick={() => location.reload()}>
          Server unavailable. Keep PromptForge running and click to reconnect.
        </button>
      )}
      <Workspace
        key={data.account.signedIn ? "account:" + data.account.name : "guest"}
        data={data}
        refresh={refresh}
        secret={secret}
        showSecret={showSecret}
      />
    </>
  );
}
function Workspace({ data, refresh, secret, showSecret }) {
  const { account: user, plans, billing, device } = data;
  const [page, setPage] = useState(current),
    [dialog, setDialog] = useState(() =>
      !user.signedIn && new URLSearchParams(location.search).has("signin")
        ? { type: "auth" }
        : null,
    ),
    [toast, message] = useState(null),
    timeout = useRef();
  function notify(text, bad = false) {
    clearTimeout(timeout.current);
    message({ text, bad });
    timeout.current = setTimeout(() => message(null), bad ? 6500 : 2500);
  }
  const [rows, setRows] = useState({ project: [], history: [] });
  const request = useRef(0);
  const refreshRows = useCallback(
    async function refreshRows() {
      const id = ++request.current;
      const [project, history] = await Promise.all(
        ["project", "history"].map((k) => getRows(k, user)),
      );
      if (id === request.current) setRows({ project, history });
    },
    [user],
  );
  useEffect(() => {
    const load = () => refreshRows().catch((e) => notify(e.message, true));
    load();
    addEventListener("focus", load);
    return () => removeEventListener("focus", load);
  }, [refreshRows]);
  const member = user.signedIn ? "." + user.name : "";
  const prefKey = "pf2.settings" + member;
  const starKey = "promptforge.bookmarks.v1" + member;
  const [settings, prefs] = useState(() => {
    try {
      return (
        user.preferences?.settings ||
        read(prefKey, {
          autocorrect: member
            ? true
            : localStorage.getItem("promptforge_general_autocorrect_v1") !==
              "off",
          dictionary: member
            ? ""
            : localStorage.getItem("pf_spelling_exceptions") || "",
        })
      );
    } catch {
      return { autocorrect: true, dictionary: "" };
    }
  });
  function update(s) {
    try {
      write(prefKey, { ...settings, ...s });
      prefs({ ...settings, ...s });
    } catch (e) {
      notify(e.message, true);
    }
  }
  const [stars, star] = useState(
    () => user.preferences?.stars || read(starKey, []),
  );
  useEffect(() => {
    if (!user.signedIn) return;
    const timer = setTimeout(
      () =>
        api("preferences", { owner: user.name, settings, stars }).catch((e) =>
          notify(e.message, true),
        ),
      500,
    );
    return () => clearTimeout(timer);
  }, [settings, stars, user.name, user.signedIn]);
  function favorite(id) {
    const next = stars.includes(id)
      ? stars.filter((s) => s !== id)
      : [...stars, id];
    try {
      write(starKey, next);
      star(next);
      notify(
        next.includes(id) ? "Added to favorites" : "Removed from favorites",
      );
    } catch (e) {
      notify(e.message, true);
    }
  }
  const [studio, select] = useState(() =>
    location.pathname === "/general.html" && location.search.includes("video")
      ? "video"
      : Object.hasOwn(modes, settings.start)
        ? settings.start
        : location.pathname === "/index.html"
          ? "creative"
          : Object.hasOwn(modes, read("pf2.mode", "general"))
            ? read("pf2.mode", "general")
            : "general",
  );
  const accountKey = "pf2.tab." + user.name;
  const [drafts, setDrafts] = useState(() => {
    if (!user.signedIn) return read("pf2.drafts", {});
    try {
      const prev = JSON.parse(sessionStorage.getItem(accountKey)) || {};
      const transfer = JSON.parse(sessionStorage.getItem("pf2.transfer"));
      sessionStorage.removeItem("pf2.transfer");
      if (transfer?.until > Date.now() && transfer.studio === studio) {
        const local = read("pf2.drafts", {})[studio];
        if (local)
          prev[studio] = { ...local, id: undefined, updated: undefined };
      }
      return prev;
    } catch {
      return {};
    }
  });
  const [rev, remount] = useState(0);
  const [openOptions, toggleOptions] = useState(false);
  const d = drafts[studio] || blank();
  useEffect(() => {
    try {
      if (user.signedIn)
        sessionStorage.setItem(accountKey, JSON.stringify(drafts));
      else write("pf2.drafts", drafts);
    } catch {
      const warning = setTimeout(
        () => notify("Draft storage is full. Save or download a copy.", true),
        0,
      );
      return () => clearTimeout(warning);
    }
  }, [drafts, accountKey, user.signedIn]);
  function changeStudio(s) {
    toggleOptions(false);
    select(s);
    try {
      write("pf2.mode", s);
    } catch (e) {
      notify(e.message, true);
    }
  }
  function patch(values, action) {
    setDrafts((old) => ({
      ...old,
      [studio]:
        action === "undo" || action === "redo"
          ? step(old[studio], action)
          : revise({ ...blank(), ...old[studio] }, values, action === "typing"),
    }));
  }
  function go(k) {
    setDialog(null);
    const path = k === "studio" ? "/" : "/" + k;
    if (location.pathname + location.search !== path)
      history.pushState({}, "", path);
    setPage(k);
    scrollTo(0, 0);
  }
  function replaceDraft(s, draft, expand = false) {
    const old = drafts[s];
    const commit = () => {
      changeStudio(s);
      setDrafts((prev) => ({ ...prev, [s]: draft }));
      toggleOptions(expand);
      remount((n) => n + 1);
      go("studio");
      requestAnimationFrame(() =>
        document.querySelector(".idea")?.focus({ preventScroll: true }),
      );
    };
    const saved = rows.project.find((r) => r.id === old?.id);
    const identical =
      saved?.draft &&
      saved.prompt === old.output &&
      saved.draft?.idea === old.idea &&
      JSON.stringify(saved.draft.options) === JSON.stringify(old.options);
    const isBlank = !draft.idea && !draft.output;
    if (
      (old?.idea ||
        old?.output ||
        Object.values(old?.options || {}).some(Boolean)) &&
      !identical
    ) {
      setDialog({
        type: "confirm",
        title: isBlank ? "Start a new prompt?" : "Replace this draft?",
        detail:
          "This will replace your current " +
          modes[s].label.toLowerCase() +
          " draft. Saved projects and history will stay available.",
        action: isBlank ? "New prompt" : "Replace draft",
        cancel: dialog,
        proceed: commit,
      });
    } else commit();
  }
  function newDraft() {
    replaceDraft(studio, blank());
  }
  function openProject(r) {
    const idea = r.draft?.idea || r.prompt;
    replaceDraft(r.studio, {
      ...blank(),
      ...r.draft,
      idea,
      output: r.prompt,
      title: r.title,
      folder: r.folder,
      source: JSON.stringify([idea, r.draft?.options || {}]),
      ...(r.kind === "project" ? { id: r.id, updated: r.updated } : {}),
    });
  }
  async function log(prompt, title, draft) {
    if (settings.save === false) return;
    try {
      await storeRow(
        {
          kind: "history",
          draft,
          studio,
          prompt,
          title: title.trim().split("\n")[0].slice(0, 90),
        },
        user,
      );
      await refreshRows();
    } catch (e) {
      notify("History: " + e.message, true);
    }
  }
  useEffect(() => {
    if (new URLSearchParams(location.search).has("signin"))
      history.replaceState({}, "", location.pathname);
    document.title = pages[page][0] + " • PromptForge";
  }, [page]);
  useEffect(() => {
    function pop() {
      setDialog(null);
      setPage(current());
    }
    function key(e) {
      if (dialog || secret) return;
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "s" &&
        page === "studio"
      ) {
        e.preventDefault();
        if (d.output.trim()) setDialog({ type: "save" });
        else notify("Generate a prompt before saving.");
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setDialog({ type: "find" });
      }
      if (e.altKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        newDraft();
      }
    }
    addEventListener("popstate", pop);
    addEventListener("keydown", key);
    return () => {
      removeEventListener("popstate", pop);
      removeEventListener("keydown", key);
    };
  });
  const Popup = dialogs[dialog?.type];
  return (
    <AppState.Provider
      value={{
        pages,
        page,
        go,
        user,
        plans,
        billing,
        device,
        refresh,
        showSecret,
        rows,
        refreshRows,
        notify,
        setDialog,
        stars,
        favorite,
        settings,
        update,
        studio,
        d,
        patch,
        changeStudio,
        newDraft,
        replaceDraft,
        openProject,
        openOptions,
        toggleOptions,
        log,
        toast,
      }}
    >
      <Frame>
        {
          {
            studio: <Studio key={studio + rev} />,
            templates: <Library />,
            favorites: <Library saved />,
            projects: <Projects />,
            history: <Projects kind="history" />,
            settings: <Preferences />,
            pricing: <Plans />,
          }[page]
        }
      </Frame>
      {secret && secret.name === user.name ? (
        <Recovery secret={secret} dismiss={() => showSecret(null)} />
      ) : (
        Popup && <Popup {...dialog} />
      )}
      {!Popup && toast && (
        <div className={"toast " + (toast.bad ? "bad" : "")} role="status">
          {toast.bad ? <AlertCircle /> : <Check />}
          {toast.text}
        </div>
      )}
    </AppState.Provider>
  );
}
