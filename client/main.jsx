import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Player, Icon, clock } from "./Player";
import Dashboard from "./Dashboard";
import { group } from "./course";
import { read, write, restore, persist } from "./progress";
import { folder, scan } from "./folders";
import "./style.css";

function PanelToggle({ visible, toggle }) {
  const label = visible ? "Hide course content" : "Show course content";
  return (
    <button
      id="toggle"
      aria-label={label}
      title={label}
      aria-expanded={visible}
      onClick={toggle}
    >
      <Icon name="panel" />
    </button>
  );
}
function Sidebar({ course, current, go, toggle }) {
  const { modules, all, progress } = course;
  const [opened, setOpened] = useState([]);
  const list = useRef();
  const done = (v) => progress.items[v.path]?.done;
  const count = all.filter(done).length,
    pct = Math.round((100 * count) / all.length);
  useEffect(
    () =>
      setOpened((prev) =>
        prev.includes(current.module) ? prev : [...prev, current.module],
      ),
    [current],
  );
  useEffect(() => {
    const el = list.current,
      r = el.querySelector(".current")?.getBoundingClientRect(),
      box = el.getBoundingClientRect();
    if (r && (r.bottom > box.bottom || r.top < box.top))
      el.scrollTop += r.top - box.top - 60;
  }, [current, opened]);
  return (
    <aside>
      <div className="summary">
        <h3>Course content</h3>
        <PanelToggle visible toggle={toggle} />
        <div className="progress">
          <span id="count">
            {count} of {all.length} lectures completed
          </span>
          <b id="percent">{pct}%</b>
        </div>
        <div className="rail">
          <div style={{ width: pct + "%" }} />
        </div>
      </div>
      <div id="list" ref={list}>
        {modules.map((m, i) => {
          const open = opened.includes(i);
          return (
            <React.Fragment key={i}>
              <button
                className="module"
                aria-expanded={open}
                onClick={() =>
                  setOpened(
                    open ? opened.filter((n) => n !== i) : [...opened, i],
                  )
                }
              >
                <span>
                  {i + 1}. {m.title}
                </span>
                <small>
                  {m.videos.filter(done).length}/{m.videos.length}
                </small>
                <Icon name={open ? "down" : "right"} />
              </button>
              {open &&
                m.videos.map((v) => {
                  const duration =
                    v.duration || progress.items[v.path]?.duration;
                  return (
                    <button
                      className={
                        "row" +
                        (current === v ? " current" : "") +
                        (done(v) ? " complete" : "")
                      }
                      aria-current={current === v ? "true" : undefined}
                      key={v.path}
                      onClick={() => go(all.indexOf(v))}
                    >
                      <Icon
                        name={
                          done(v)
                            ? "check"
                            : current === v
                              ? "playing"
                              : "circle"
                        }
                      />
                      <span>{v.title}</span>
                      <small>{duration ? clock(duration) : ""}</small>
                    </button>
                  );
                })}
            </React.Fragment>
          );
        })}
      </div>
    </aside>
  );
}

function Course({ course, toast, visible, toggle }) {
  const { name, id, all, progress } = course;
  const [index, setIndex] = useState(
    Math.max(
      0,
      all.findIndex((v) => v.path === progress.last),
    ),
  );
  const [offline, setOffline] = useState(false);
  const [, redraw] = useState(0);
  const start = useRef(false);
  const current = all[index],
    stats = (progress.items[current.path] ??= {});
  function save() {
    redraw((n) => n + 1);
    persist(id, progress).then((ok) => setOffline(!ok));
  }
  useEffect(() => {
    progress.last = current.path;
    save();
  }, [current]);
  function go(i) {
    if (!all[i]) return;
    if (index === i) {
      if (!document.querySelector("#big").hidden)
        document.querySelector("#big").click();
      return;
    }
    start.current = true;
    setIndex(i);
  }
  return (
    <main className="watch">
      <div className={"grid" + (visible ? "" : " wide")}>
        {visible && (
          <Sidebar toggle={toggle} course={course} current={current} go={go} />
        )}
        <section>
          <Player
            key={current.path}
            lecture={current}
            index={index}
            stats={stats}
            start={start.current}
            onSave={save}
            toast={toast}
            onEnd={() => {
              if (read("auto", true)) go(index + 1);
            }}
          />
          <div className="details">
            {offline && (
              <small>
                MongoDB unavailable. Progress saved in this browser.
              </small>
            )}
            <div className="meta" id="meta">
              Module {current.module + 1} • Lecture {index + 1} of {all.length}
            </div>
            <h2 id="lesson">{current.title}</h2>
            <div className="actions">
              <button id="prev" disabled={!index} onClick={() => go(index - 1)}>
                <Icon name="left" />
                Previous
              </button>
              <button
                id="next"
                className="primary"
                disabled={index === all.length - 1}
                onClick={() => go(index + 1)}
              >
                Next lecture
                <Icon name="right" />
              </button>
              <button
                id="done"
                className={stats.done ? "active" : ""}
                onClick={() => {
                  stats.done = !stats.done;
                  save();
                }}
              >
                <Icon name={stats.done ? "check" : "circle"} />
                {stats.done ? "Completed" : "Mark complete"}
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

function App() {
  const [course, setCourse] = useState(null),
    [message, setMessage] = useState("");
  const [dark, setDark] = useState(() =>
    read("dark", matchMedia("(prefers-color-scheme:dark)").matches),
  );
  const [visible, setVisible] = useState(() => read("sidebar", true));
  function toggle() {
    write("sidebar", !visible);
    setVisible(!visible);
  }
  const cache = useRef(new Map());
  const input = useRef(),
    timer = useRef(),
    request = useRef(0);
  const [courses, setCourses] = useState(() => read("courses", {}));
  function remove(id) {
    ++request.current;
    const next = read("courses", {});
    delete next[id];
    write("courses", next);
    setCourses(next);
    cache.current.delete(id);
    localStorage.removeItem("details/" + id);
    if (read("last") === id) localStorage.removeItem("last");
    toast("Folder removed from Your Media.");
  }
  function toast(msg) {
    clearTimeout(timer.current);
    setMessage(msg);
    timer.current = setTimeout(() => setMessage(""), 5000);
  }
  async function load(name, id, modules) {
    if (!modules.length) return toast("No videos found in this folder.");
    const token = ++request.current;
    const progress = await restore(id);
    if (token !== request.current) return;
    modules.forEach((m, i) => m.videos.forEach((v) => (v.module = i)));
    const all = modules.flatMap((m) => m.videos);
    const next = { ...read("courses", {}), [id]: name };
    write("courses", next);
    setCourses(next);
    write("details/" + id, {
      modules: modules.length,
      paths: all.map((v) => v.path),
    });
    if (id.startsWith("files/")) cache.current.set(id, modules);
    setCourse({
      name,
      id,
      modules,
      all,
      progress,
    });
    write("last", id);
    setMessage("");
  }
  async function open(handle, key) {
    if (
      (await handle.queryPermission()) !== "granted" &&
      (await handle.requestPermission()) !== "granted"
    )
      throw Error();
    toast("Looking for lectures…");
    const modules = group(await scan(handle));
    if (!modules.length) throw Error();
    if (!key) {
      // Also match previously removed folders so re-adding restores progress.
      for (const k of await folder()) {
        const known = await folder(k);
        if (known && (await handle.isSameEntry(known))) {
          key = k;
          break;
        }
      }
      key ??= crypto.randomUUID();
      await folder(key, handle);
    }
    await load(handle.name, key, modules);
  }
  async function pick() {
    if (!window.showDirectoryPicker) return input.current.click();
    try {
      await open(await window.showDirectoryPicker({ mode: "read" }));
    } catch (e) {
      if (e.name !== "AbortError")
        toast("Could not open folder. Choose a readable folder with videos.");
    }
  }
  function fallback(e) {
    const files = Array.from(e.target.files, (file) => ({
      file,
      path: file.webkitRelativePath.split("/").slice(1).join("/"),
    }));
    if (!files.length) return;
    const name = files[0].file.webkitRelativePath.split("/")[0],
      modules = group(files);
    if (modules.length)
      load(name, "files/" + name + "/" + modules[0].videos[0].path, modules);
    else toast("No video files found.");
    e.target.value = "";
  }
  async function reopen(key) {
    try {
      if (key.startsWith("files/")) {
        if (cache.current.has(key))
          return load(courses[key], key, cache.current.get(key));
        toast("Reselect " + courses[key] + " to resume your course.");
        return input.current.click();
      }
      await open(await folder(key), key);
    } catch {
      toast("Reconnect the folder with Add course.");
    }
  }

  function home() {
    setCourse(null);
    window.scrollTo(0, 0);
  }
  return (
    <div className={dark ? "app dark" : "app"}>
      <header className={course ? "compact" : ""}>
        <nav>
          <button
            className="brand"
            onClick={home}
            aria-label="SML dashboard"
            title="Simple Media Library – Dashboard"
          >
            <strong>
              <img src="/sml.svg" width="36" height="36" alt="" />
              SML
            </strong>
          </button>
          {course && (
            <h1 id="course" title={course.name}>
              {course.name}
            </h1>
          )}
          <div className="navtools">
            {course && !visible && (
              <PanelToggle visible={false} toggle={toggle} />
            )}
            <button
              id="theme"
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              title={dark ? "Light mode" : "Dark mode"}
              onClick={() => {
                write("dark", !dark);
                setDark(!dark);
              }}
            >
              <Icon name={dark ? "sun" : "moon"} />
            </button>
            {!course && (
              <button className="primary" id="add" onClick={pick}>
                <Icon name="folder" />
                Add course
              </button>
            )}
          </div>
        </nav>
      </header>
      {course ? (
        <Course
          key={course.id}
          course={course}
          visible={visible}
          toggle={toggle}
          toast={toast}
        />
      ) : (
        <Dashboard
          courses={courses}
          pick={pick}
          reopen={reopen}
          remove={remove}
        />
      )}
      <input
        ref={input}
        id="fallback"
        type="file"
        webkitdirectory=""
        multiple
        hidden
        onChange={fallback}
      />
      {message && (
        <div id="toast" role="status">
          {message}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
