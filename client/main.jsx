import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Player, Icon, clock } from "./Player";
import { demo } from "./space";
import { group } from "./course";
import { read, write, restore, persist } from "./progress";
import { folder, scan } from "./folders";
import "./style.css";

function Sidebar({ course, current, go }) {
  const { modules, all, progress } = course;
  const [opened, setOpened] = useState([]);
  const [auto, setAuto] = useState(read("auto", true));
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
        <label>
          Autoplay
          <input
            id="auto"
            type="checkbox"
            role="switch"
            checked={auto}
            onChange={(e) => {
              setAuto(e.target.checked);
              write("auto", e.target.checked);
            }}
          />
        </label>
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

function Course({ course, toast }) {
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
    <main>
      <div className="heading">
        <h1 id="course">{name}</h1>
        {id === "demo" && <span id="sample">Sample course</span>}
        {offline && (
          <small>MongoDB unavailable. Progress saved in this browser.</small>
        )}
      </div>
      <div className="grid">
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
        </section>
        <Sidebar course={course} current={current} go={go} />
      </div>
    </main>
  );
}

function App() {
  const [course, setCourse] = useState(null),
    [message, setMessage] = useState("");
  const dialog = useRef(),
    input = useRef(),
    timer = useRef(),
    request = useRef(0);
  const courses = read("courses", {});
  function toast(msg) {
    clearTimeout(timer.current);
    setMessage(msg);
    timer.current = setTimeout(() => setMessage(""), 5000);
  }
  async function load(name, id, modules) {
    if (!modules.length) return toast("No videos found in this folder.");
    if (course?.id === id) {
      dialog.current.close();
      return;
    }
    const token = ++request.current;
    const progress = await restore(id);
    if (token !== request.current) return;
    modules.forEach((m, i) => m.videos.forEach((v) => (v.module = i)));
    setCourse({
      name,
      id,
      modules,
      all: modules.flatMap((m) => m.videos),
      progress,
    });
    write("last", id);
    dialog.current.close();
    setMessage("");
  }
  const sample = () => load("Astronomy Fundamentals", "demo", demo);
  async function open(handle, key) {
    if (
      (await handle.queryPermission()) !== "granted" &&
      (await handle.requestPermission()) !== "granted"
    )
      throw Error();
    dialog.current.close();
    toast("Looking for lectures…");
    const modules = group(await scan(handle));
    if (!modules.length) throw Error();
    if (!key) {
      for (const k of Object.keys(courses)) {
        const known = await folder(k);
        if (known && (await handle.isSameEntry(known))) {
          key = k;
          break;
        }
      }
      key ??= crypto.randomUUID();
      await folder(key, handle);
      courses[key] = handle.name;
      write("courses", courses);
    }
    await load(handle.name, key, modules);
  }
  async function pick() {
    dialog.current.close();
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
      await open(await folder(key), key);
    } catch {
      dialog.current.close();
      toast("Reconnect the folder with Add course.");
    }
  }
  useEffect(() => {
    async function init() {
      const key = read("last", "demo");
      if (courses[key]) {
        try {
          const h = await folder(key);
          if ((await h.queryPermission()) === "granted") {
            await open(h, key);
            return;
          }
        } catch {}
        await sample();
        write("last", key);
        dialog.current.showModal();
      } else await sample();
    }
    init();
  }, []);
  return (
    <>
      <header>
        <nav>
          <strong>
            <svg viewBox="0 0 36 36" width="36" height="36">
              <rect width="36" height="36" rx="11" fill="#6948ef" />
              <path d="M7 13l11-6 11 6-11 6z" fill="white" />
              <path
                d="M8 18l10 5.5L28 18M8 23l10 5.5L28 23"
                stroke="white"
                fill="none"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
            </svg>
            Lecturely
          </strong>
          <button
            id="library"
            onClick={() => {
              if (document.querySelector("#play")?.title === "Pause")
                document.querySelector("#play").click();
              dialog.current.showModal();
            }}
          >
            <Icon name="books" />
            My courses
          </button>
          <button className="primary" id="add" onClick={pick}>
            <Icon name="folder" />
            Add course
          </button>
        </nav>
      </header>
      {course ? (
        <Course key={course.id} course={course} toast={toast} />
      ) : (
        <main>
          <p>Loading courses…</p>
        </main>
      )}
      <dialog ref={dialog}>
        <div className="heading">
          <h2>My courses</h2>
          <button
            id="close"
            aria-label="Close"
            onClick={() => dialog.current.close()}
          >
            ×
          </button>
        </div>
        <p>
          Choose one course folder with its module subfolders. Videos stay on
          this device.
        </p>
        <div id="saved">
          {Object.entries(courses).map(([key, name]) => (
            <button key={key} onClick={() => reopen(key)}>
              {name}
            </button>
          ))}
          <button onClick={sample}>Astronomy Fundamentals (sample)</button>
        </div>
        <button className="primary" id="pick" onClick={pick}>
          <Icon name="folder" />
          Add course
        </button>
      </dialog>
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
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
