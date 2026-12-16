/// <reference types="vite/client" />
import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { get, set } from "idb-keyval";
import {
  Sparkles,
  House,
  Layers,
  History,
  ClipboardCheck,
  Moon,
  Sun,
  ShieldCheck,
  ChevronRight,
  Download,
  Smartphone,
  Files,
  Copy,
  Target,
  Lock,
  Undo2,
  Trash2,
  Heart,
  Clock,
  Plus,
  Check,
  ArrowLeft,
  X,
  Settings2,
  ArrowUpRight,
  FolderOpen,
  FileText,
  type LucideIcon,
} from "lucide-react";
import { classify, goal, fmt, GB, type Item } from "./core";
import { native, scan, bridge } from "./device";
import { Landscape } from "./Landscape";
import "./style.css";
const repo = "https://github.com/BalaAdithiyan/SwipeClean";
const defaults = {
  total: 0,
  free: 0,
  target: 5,
  dark: matchMedia("(prefers-color-scheme:dark)").matches,
  locks: {} as Record<string, string>,
  apps: [] as Item[],
  history: [] as { when: number; n: number; estimate: number; free: number }[],
};
type Choice = "keep" | "later" | "remove";
function App({ saved }: { saved: typeof defaults }) {
  const [data, save] = useState(saved);
  const [page, go] = useState("Home"),
    [modal, show] = useState(""),
    [message, tell] = useState(""),
    [busy, wait] = useState(false);
  const [items, update] = useState<Item[]>(native ? [] : saved.apps);
  const [choices, vote] = useState<Record<string, Choice>>({});
  const [deck, start] = useState<string[]>([]),
    [past, remember] = useState<[string, Choice | undefined][]>([]);
  const [done, mark] = useState<string[]>([]);
  const field = useRef<HTMLInputElement>(null);
  const origin = useRef([0, 0]);
  const [drag, move] = useState([0, 0]);
  const all = classify(items, Object.keys(data.locks));
  const eligible = all.filter((i) => !i.original && !data.locks[i.id]);
  const queue = eligible.filter((i) => choices[i.id] === "remove");
  const available = eligible.filter((i) => !choices[i.id]);
  const later = eligible.filter((i) => choices[i.id] === "later");
  const sum = (list: Item[]) => list.reduce((s, x) => s + x.size, 0);
  const target = goal(available, Math.max(0, data.target * GB - sum(queue)));
  const card = eligible.find((i) => i.id === deck[0]);
  const refresh = async () => {
    if (native) {
      const { free, total } = await bridge.storage();
      save((d) => ({ ...d, free, total }));
      return free;
    }
    return data.free;
  };
  useEffect(() => {
    refresh().catch(() => tell("Storage unavailable"));
  }, []);
  useEffect(() => {
    set("state", data).catch(() =>
      tell("Local storage unavailable. Changes may not persist."),
    );
  }, [data]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  useEffect(() => {
    if (message) {
      const id = setTimeout(() => tell(""), 4800);
      return () => clearTimeout(id);
    }
  }, [message]);
  function open(list: Item[]) {
    if (!list.length) {
      tell("Add apps or files to begin.");
      return;
    }
    start(list.map((i) => i.id));
    remember([]);
    go("Swipe");
  }
  function decide(c: Choice) {
    mark([]);
    if (!card) return;
    remember([...past, [card.id, choices[card.id]]]);
    vote({ ...choices, [card.id]: c });
    start(deck.slice(1));
    move([0, 0]);
  }
  function undo() {
    const last = past.at(-1);
    if (!last) return;
    const next = { ...choices };
    if (last[1]) next[last[0]] = last[1];
    else delete next[last[0]];
    vote(next);
    start([last[0], ...deck]);
    remember(past.slice(0, -1));
  }
  function protect(i: Item) {
    mark([]);
    const locks = { ...data.locks };
    if (locks[i.id]) delete locks[i.id];
    else locks[i.id] = i.name;
    save({ ...data, locks });
    const next = { ...choices };
    delete next[i.id];
    vote(next);
    remember([]);
    start(deck.filter((id) => id !== i.id));
  }
  function add(rows: Item[]) {
    mark([]);
    vote((previous) => {
      const next = { ...previous };
      rows.forEach((i) => delete next[i.id]);
      return next;
    });
    update((current) =>
      Array.from(new Map([...current, ...rows].map((i) => [i.id, i])).values()),
    );
    remember([]);
    go("Library");
  }
  async function load(apps: boolean, files?: File[]) {
    if (apps && !native) return show("Add app");
    if (!apps && !native && !files) return field.current?.click();
    wait(true);
    try {
      if (apps) {
        const { items: list } = await bridge.list();
        update((current) => current.filter((i) => !i.app));
        add(list);
        tell(
          list.length +
            " apps found. Enable usage access and rescan for more detail.",
        );
      } else {
        const { rows, skipped } = await scan(files);
        add(rows);
        tell(
          rows.length +
            " supported files selected. " +
            skipped +
            " images, inaccessible or unsupported files skipped.",
        );
      }
    } catch {
      tell("Could not read selection. Try local files or a smaller group.");
    } finally {
      wait(false);
    }
  }
  async function finish() {
    show("");
    wait(true);
    const removed: Item[] = [];
    for (const item of queue) {
      try {
        if (!native) {
          if (done.includes(item.id)) removed.push(item);
          continue;
        }
        const keeper = all.find((x) => x.original && x.hash === item.hash)?.id;
        const result = item.app
          ? await bridge.uninstall({ id: item.id })
          : await bridge.deleteFile({ id: item.id, hash: item.hash, keeper });
        if (result.ok) removed.push(item);
      } catch {
        /* Leave incomplete actions in review. */
      }
    }
    const remaining = items.filter((i) => !removed.some((r) => r.id === i.id));
    const free = await refresh().catch(() => data.free);
    if (removed.length)
      save((d) => ({
        ...d,
        apps: native ? [] : remaining.filter((i) => i.app),
        history: [
          { when: Date.now(), n: removed.length, estimate: sum(removed), free },
          ...d.history,
        ].slice(0, 100),
      }));
    update(remaining);
    mark([]);
    remember([]);
    start([]);
    wait(false);
    const next = { ...choices };
    removed.forEach((i) => delete next[i.id]);
    vote(next);
    go(removed.length === queue.length ? "Journey" : "Review");
    tell(
      removed.length +
        " completed. " +
        (queue.length - removed.length) +
        " unconfirmed or skipped.",
    );
  }
  const row = (
    Icon: LucideIcon,
    name: string,
    sub: string,
    fn: () => void,
    color = "mint",
  ) => (
    <button className="row" onClick={fn}>
      <span className={"tile " + color}>
        <Icon />
      </span>
      <span>
        <b>{name}</b>
        <small>{sub}</small>
      </span>
      <ChevronRight size={18} />
    </button>
  );
  const buttons = (
    <div className="pair">
      <button onClick={() => load(true)}>
        <Smartphone />
        {native ? "Scan apps" : "Add app"}
      </button>
      <button onClick={() => load(false)}>
        <FolderOpen />
        Select files
      </button>
    </div>
  );
  const stats = data.total > 0;
  const instructions = "Settings → General → iPhone Storage";
  const nav: [string, LucideIcon][] = [
    ["Home", House],
    ["Library", Layers],
    ["Review", ClipboardCheck],
    ["Journey", History],
  ];
  return (
    <div className={data.dark ? "dark" : ""}>
      <main>
        <header>
          <button className="brand" onClick={() => go("Home")}>
            <img src="./icon.png" width="36" />
            SwipeClean
          </button>
          <div>
            <button
              aria-label="Toggle theme"
              onClick={() => save({ ...data, dark: !data.dark })}
            >
              {data.dark ? <Sun /> : <Moon />}
            </button>
            <button aria-label="Settings" onClick={() => show("Settings")}>
              <Settings2 />
            </button>
          </div>
        </header>
        <input
          hidden
          type="file"
          multiple
          ref={field}
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            if (files.length) load(false, files);
            e.target.value = "";
          }}
        />
        {page === "Home" && (
          <>
            <section className="hero">
              <Landscape />
              <div>
                <label>DEVICE STORAGE</label>
                <h1>{stats ? fmt(data.free) : "Make room."}</h1>
                {stats ? (
                  <>
                    <p>free of {fmt(data.total)}</p>
                    <progress value={data.total - data.free} max={data.total} />
                  </>
                ) : (
                  <p>Small swipes, more space.</p>
                )}
                <button
                  onClick={() =>
                    native
                      ? refresh().catch(() => tell("Storage unavailable"))
                      : show("Device storage")
                  }
                >
                  {native
                    ? "Refresh"
                    : stats
                      ? "Update storage"
                      : "Set up storage"}{" "}
                  <ArrowUpRight size={16} />
                </button>
              </div>
            </section>
            {!native && !matchMedia("(display-mode: standalone)").matches && (
              <div className="install">
                <a href={repo + "/releases/latest/download/SwipeClean.apk"}>
                  <Download />
                  Download Android APK
                </a>
                <button onClick={() => show("Install on iPhone")}>
                  <Smartphone />
                  iPhone
                </button>
              </div>
            )}
            <h2>Start sorting</h2>
            {buttons}
            <div className="heading">
              <h2>Smart cleanup</h2>
              <button onClick={() => show("Storage goal")}>Edit goal</button>
            </div>
            <section className="panel">
              {row(
                Sparkles,
                "Quick clean",
                available.length
                  ? "Review top " +
                      Math.min(5, available.length) +
                      " suggestions"
                  : "Review up to 5 suggestions",
                () => open(available.slice(0, 5)),
              )}
              {row(
                Target,
                "Free up " + data.target + " GB",
                target.length
                  ? target.length +
                      " items · " +
                      fmt(sum(target)) +
                      " potential"
                  : sum(queue) >= data.target * GB
                    ? "Goal queued · review now"
                    : "Find the fewest items to reach your goal",
                () =>
                  sum(queue) >= data.target * GB ? go("Review") : open(target),
                "peach",
              )}
              {row(
                Copy,
                "Duplicate finder",
                eligible.filter((i) => i.copy).length +
                  " extra copies · keep one original",
                () => {
                  const copies = eligible.filter(
                    (i) => i.copy && !choices[i.id],
                  );
                  if (!copies.length)
                    tell(
                      "No new duplicates. Select multiple files to compare.",
                    );
                  else open(copies);
                },
                "lilac",
              )}
              {native &&
                row(
                  Clock,
                  "Forgotten apps",
                  "Unused for 90+ days",
                  () => {
                    const a = available.filter(
                      (i) => i.app && (i.days || 0) >= 90,
                    );
                    if (a.length) open(a);
                    else show("Usage access");
                  },
                  "peach",
                )}
            </section>
            <p className="shield">
              <ShieldCheck />
              Photo Shield on · Images excluded
            </p>
          </>
        )}
        {page === "Library" && (
          <>
            <h1>Library</h1>
            {buttons}
            <p>
              {native
                ? "Choose local files. For app sizes, enable usage access in settings and rescan."
                : "Select files to compare locally. Remove items yourself in Settings or Files."}{" "}
              File selections and swipe decisions last for this session.
            </p>
            {available.length > 0 && (
              <button className="primary" onClick={() => open(available)}>
                Start swiping · {available.length}
              </button>
            )}
            {later.length > 0 && (
              <button className="wide" onClick={() => open(later)}>
                Review later pile ({later.length})
              </button>
            )}
            <h2>{items.length} items</h2>
            {!items.length && (
              <p>
                Add an app or select documents, videos, audio or archives.
                Images and unknown formats are skipped.
              </p>
            )}
            {all.map((i) => (
              <section className="entry" key={i.id}>
                <button
                  disabled={!!data.locks[i.id] || i.original}
                  onClick={() => open([i])}
                >
                  <b>{i.name}</b>
                  <small>
                    {i.size ? fmt(i.size) : "Size unknown"} ·{" "}
                    {data.locks[i.id]
                      ? "Protected"
                      : i.original
                        ? i.reason
                        : choices[i.id] || i.reason}
                  </small>
                </button>
                <button
                  aria-label={"Protect " + i.name}
                  className={data.locks[i.id] ? "on" : ""}
                  onClick={() => protect(i)}
                >
                  <Lock />
                </button>
                {!native && i.app && (
                  <button
                    aria-label="Forget manual entry"
                    onClick={() => {
                      update(items.filter((x) => x.id !== i.id));
                      save({
                        ...data,
                        apps: data.apps.filter((x) => x.id !== i.id),
                      });
                    }}
                  >
                    <X />
                  </button>
                )}
              </section>
            ))}
          </>
        )}
        {page === "Swipe" && (
          <>
            <div className="heading">
              <button onClick={() => go("Library")}>
                <ArrowLeft />
                Library
              </button>
              <b>{deck.length} left</b>
              <button disabled={!past.length} onClick={undo}>
                <Undo2 />
                Undo
              </button>
            </div>
            {card ? (
              <>
                <section
                  className="card"
                  style={{
                    transform:
                      "translate(" +
                      drag[0] +
                      "px," +
                      drag[1] +
                      "px) rotate(" +
                      drag[0] / 20 +
                      "deg)",
                  }}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    origin.current = [e.clientX, e.clientY];
                  }}
                  onPointerMove={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId))
                      move([
                        e.clientX - origin.current[0],
                        e.clientY - origin.current[1],
                      ]);
                  }}
                  onPointerCancel={() => move([0, 0])}
                  onPointerUp={(e) => {
                    const x = e.clientX - origin.current[0],
                      y = e.clientY - origin.current[1];
                    move([0, 0]);
                    if (-y > Math.max(55, Math.abs(x))) decide("later");
                    else if (Math.abs(x) > 55)
                      decide(x < 0 ? "remove" : "keep");
                  }}
                >
                  <span className="tile mint">
                    {card.app ? <Smartphone /> : <FileText />}
                  </span>
                  <h2>{card.name}</h2>
                  <h1>{card.size ? fmt(card.size) : "Unknown size"}</h1>
                  <p>
                    {drag[1] < -55
                      ? "Later"
                      : drag[0] < -55
                        ? "Queue removal"
                        : drag[0] > 55
                          ? "Keep"
                          : card.reason}
                  </p>
                  <small>← Remove · ↑ Later · Keep →</small>
                </section>
                <div className="actions">
                  <button onClick={() => decide("remove")}>
                    <Trash2 />
                    Remove
                  </button>
                  <button onClick={() => decide("later")}>
                    <Clock />
                    Later
                  </button>
                  <button onClick={() => decide("keep")}>
                    <Heart />
                    Keep
                  </button>
                </div>
                <button className="wide" onClick={() => protect(card)}>
                  <Lock />
                  Never delete
                </button>
              </>
            ) : (
              <>
                <h1>All sorted</h1>
                <p>{queue.length} queued for review. Nothing removed yet.</p>
              </>
            )}
            <button className="primary" onClick={() => go("Review")}>
              Review queue · {fmt(sum(queue))}
            </button>
          </>
        )}
        {page === "Review" && (
          <>
            <h1>Review queue</h1>
            {queue.length ? (
              <>
                <h2>{fmt(sum(queue))} potential savings</h2>
                <p>
                  {native
                    ? "Confirm files here. Android asks separately for each app."
                    : "Complete each step yourself, then tick the items you removed. This checklist cannot delete anything."}
                </p>
                {queue.map((i) => (
                  <section className="entry" key={i.id}>
                    {!native && (
                      <input
                        type="checkbox"
                        aria-label={"Completed " + i.name}
                        checked={done.includes(i.id)}
                        onChange={(e) =>
                          mark(
                            e.target.checked
                              ? [...done, i.id]
                              : done.filter((x) => x !== i.id),
                          )
                        }
                      />
                    )}
                    <div>
                      <b>{i.name}</b>
                      <small>
                        {i.size ? fmt(i.size) : "Unknown size"} · {i.reason}
                      </small>
                      {!native && (
                        <small>
                          {i.app
                            ? instructions +
                              " → app → Delete App or Offload App"
                            : "Files → find the exact copy → long press → Delete"}
                        </small>
                      )}
                    </div>
                    <button
                      aria-label="Unqueue"
                      onClick={() => {
                        const next = { ...choices };
                        delete next[i.id];
                        vote(next);
                        mark(done.filter((x) => x !== i.id));
                      }}
                    >
                      <X />
                    </button>
                  </section>
                ))}
                <p>
                  Verify backups first. Removing apps may erase private data
                  including photos.{" "}
                  {native
                    ? "File deletion may be permanent."
                    : "Deleting synced files can affect all devices."}
                </p>
                <button
                  className="primary"
                  disabled={!native && !queue.some((i) => done.includes(i.id))}
                  onClick={() => show("Confirm review")}
                >
                  {native ? "Review removal" : "Record completed items"}
                </button>
              </>
            ) : (
              <>
                <p>
                  Swipe left on an item to queue it here. You can change your
                  mind before confirming.
                </p>
                <button className="primary" onClick={() => go("Library")}>
                  Open library
                </button>
              </>
            )}
          </>
        )}
        {page === "Journey" && (
          <>
            <h1>Storage journey</h1>
            <p>
              Estimated size of completed items. Actual space freed may vary.
            </p>
            <section className="panel">
              {row(
                History,
                fmt(data.history.reduce((s, h) => s + h.estimate, 0)),
                data.history.length +
                  " cleanup session" +
                  (data.history.length === 1 ? "" : "s"),
                () => show("Storage goal"),
              )}
            </section>
            {data.history.map((h) => (
              <section className="entry" key={h.when}>
                <div>
                  <b>{new Date(h.when).toLocaleString()}</b>
                  <small>
                    {h.n} completed{" "}
                    {native ? "· " + fmt(h.free) + " free after cleanup" : ""}
                  </small>
                </div>
                <b>{fmt(h.estimate)}</b>
              </section>
            ))}
            {!native && (
              <button className="wide" onClick={() => show("Device storage")}>
                Update storage
              </button>
            )}
          </>
        )}
        <nav>
          {nav.map(([name, Icon]) => (
            <button
              className={
                name === page || (page === "Swipe" && name === "Library")
                  ? "active"
                  : ""
              }
              key={name}
              onClick={() => go(name)}
            >
              <Icon />
              {name}
              {name === "Review" && queue.length > 0 && <em>{queue.length}</em>}
            </button>
          ))}
        </nav>
        {modal && (
          <div className="scrim" onClick={() => show("")}>
            <section
              role="dialog"
              aria-label={modal}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="heading">
                <h2>{modal}</h2>
                <button aria-label="Close" onClick={() => show("")}>
                  <X />
                </button>
              </div>
              {modal === "Settings" && (
                <>
                  <p>
                    Free and open source · No account or analytics. Your cleanup
                    data stays on this device.
                  </p>
                  {native
                    ? row(
                        Clock,
                        "Usage access",
                        "Optional app sizes and activity",
                        () => show("Usage access"),
                      )
                    : row(
                        Smartphone,
                        "Device storage",
                        "Enter figures manually",
                        () => show("Device storage"),
                      )}
                  {row(
                    ShieldCheck,
                    "Never delete",
                    Object.keys(data.locks).length + " protected items",
                    () => show("Protected items"),
                  )}
                  {row(
                    History,
                    "Clear local history",
                    "Keep protections and preferences",
                    () => {
                      save({ ...data, history: [] });
                      show("");
                    },
                  )}
                  <a href={repo}>Source code & privacy ↗</a>
                </>
              )}
              {modal === "Protected items" && (
                <>
                  <p>Tap to release protection.</p>
                  {Object.entries(data.locks).map(([id, name]) => (
                    <button
                      key={id}
                      className="wide"
                      onClick={() => protect({ id, name, size: 0 })}
                    >
                      <Lock />
                      {name}
                    </button>
                  ))}
                </>
              )}
              {modal === "Usage access" && (
                <>
                  <p>
                    For usage-based suggestions, allow SwipeClean to view usage
                    in Android settings, then return and scan apps again.
                    Missing usage data is never treated as inactivity.
                  </p>
                  <button
                    className="primary"
                    onClick={() => {
                      show("");
                      bridge
                        .usage()
                        .catch(() => tell("Open Usage access in Settings"));
                    }}
                  >
                    Open usage settings
                  </button>
                </>
              )}
              {modal === "Install on iPhone" && (
                <>
                  <p>
                    Open this page in Safari. Tap Share, then Add to Home
                    Screen. Enable Open as Web App if shown and tap Add.
                  </p>
                  <p>
                    Launch once online to cache the app. Use the Home Screen
                    copy for your saved data.
                  </p>
                  <button className="primary" onClick={() => show("")}>
                    Got it
                  </button>
                </>
              )}
              {modal === "Confirm review" && (
                <>
                  <p>
                    {native
                      ? "Permanently delete " +
                        queue.filter((x) => !x.app).length +
                        " selected files and request " +
                        queue.filter((x) => x.app).length +
                        " app uninstallations? This cannot be undone here."
                      : "Record checked items as completed in your history?"}
                  </p>
                  <button className="primary" onClick={finish}>
                    {native ? "Confirm removal" : "Confirm log"}
                  </button>
                  <button className="wide" onClick={() => show("")}>
                    Cancel
                  </button>
                </>
              )}
              {["Add app", "Device storage", "Storage goal"].includes(
                modal,
              ) && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget),
                      n = Number(f.get("number"));
                    if (modal === "Device storage") {
                      const used = Number(f.get("used"));
                      if (used > n) {
                        tell("Used space exceeds total.");
                        return;
                      }
                      save({ ...data, total: n * GB, free: (n - used) * GB });
                    } else if (modal === "Storage goal")
                      save({ ...data, target: n });
                    else {
                      const name = String(f.get("name")).trim();
                      if (!name) return;
                      const app = {
                        name,
                        id: "app:" + name.toLowerCase(),
                        app: true,
                        size: Math.round(n * GB),
                      };
                      save({
                        ...data,
                        apps: [
                          ...data.apps.filter((i) => i.id !== app.id),
                          app,
                        ],
                      });
                      add([app]);
                    }
                    show("");
                  }}
                >
                  {modal !== "Storage goal" && (
                    <p>Find the figures in {instructions}.</p>
                  )}
                  {modal === "Add app" && (
                    <label>
                      App name
                      <input name="name" required maxLength={80} />
                    </label>
                  )}
                  <label>
                    {modal === "Add app"
                      ? "App size"
                      : modal === "Device storage"
                        ? "Total capacity"
                        : "Space to free"}{" "}
                    (GB)
                    <input
                      name="number"
                      type="number"
                      inputMode="decimal"
                      min="0.000001"
                      max="100000"
                      step="any"
                      required
                      defaultValue={
                        modal === "Storage goal"
                          ? data.target
                          : modal === "Device storage" && stats
                            ? data.total / GB
                            : ""
                      }
                    />
                  </label>
                  {modal === "Device storage" && (
                    <label>
                      Used (GB)
                      <input
                        name="used"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="any"
                        required
                        defaultValue={
                          stats ? (data.total - data.free) / GB : ""
                        }
                      />
                    </label>
                  )}
                  <button className="primary">Save</button>
                </form>
              )}
            </section>
          </div>
        )}
        {busy && (
          <div className="scrim">
            <section>Working locally…</section>
          </div>
        )}
        {message && <aside role="status">{message}</aside>}
      </main>
    </div>
  );
}
get<typeof defaults>("state")
  .catch(() => undefined)
  .then((state) =>
    createRoot(document.getElementById("root")!).render(
      <App saved={state || defaults} />,
    ),
  );
if (!native && "serviceWorker" in navigator && import.meta.env.PROD)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => console.warn("Offline installation unavailable"));
