import React, { useEffect, useRef } from "react";
import { webvtt } from "./course";
import { read, write } from "./progress";
export const clock = (t) =>
  [Math.floor(t / 3600) || null, Math.floor(t / 60) % 60, Math.floor(t % 60)]
    .filter((n) => n !== null)
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
const paths = {
  panel: "M3 4h18v16H3z M10 4v16 M6 8h1m-1 4h1",
  moon: "M21 14A9.5 9.5 0 0 1 10 3a9.5 9.5 0 1 0 11 11z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  folder: "M3 19V5h7l2 3h9v11z M9 13.5h6 M12 10.5v6",
  left: "M15 6l-6 6 6 6",
  right: "M9 6l6 6-6 6",
  down: "M6 9l6 6 6-6",
  play: "M7 4v16l13-8z",
  pause: "M6 5h4v14H6zM14 5h4v14h-4z",
  mute: "M11 4L5 9H2v6h3l6 5z M16 9l6 6m0-6-6 6",
  sound: "M11 4L5 9H2v6h3l6 5z M15 8q4 4 0 8 M18 5q7 7 0 14",
  full: "M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5",
  cc: "M2 5h20v14H2z M10 10q-5-2-5 2t5 2m9-4q-5-2-5 2t5 2",
  circle: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0",
  check: "M7 12l3 3 7-7",
  playing: "M9.5 8v8l6-4z",
};
function icon(n, size = 19) {
  const fill = ["play", "pause", "playing", "check"].includes(n);
  return (
    '<svg aria-hidden="true" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="' +
    (fill ? "currentColor" : "none") +
    '" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">' +
    (["playing", "check"].includes(n)
      ? '<path d="' + paths.circle + '"/>'
      : "") +
    '<path stroke="' +
    (["playing", "check"].includes(n) ? "white" : "currentColor") +
    '" fill="' +
    (n === "playing" ? "white" : "none") +
    '" d="' +
    paths[n] +
    '"/></svg>'
  );
}
function button(el, name, label) {
  el.innerHTML = icon(name, 22);
  el.title = label;
  el.setAttribute("aria-label", label);
}

export function Icon({ name }) {
  return (
    <span
      aria-hidden="true"
      style={{ display: "flex", flex: "none" }}
      dangerouslySetInnerHTML={{ __html: icon(name) }}
    />
  );
}
export function Player({ lecture, index, stats, start, onSave, onEnd, toast }) {
  const ref = useRef();
  useEffect(
    () =>
      setup(ref.current, lecture, index, stats, start, onSave, onEnd, toast),
    [lecture],
  );
  return (
    <div id="player" ref={ref}>
      <video playsInline></video>
      <button id="big" aria-label="Play"></button>
      <div id="controls">
        <input
          aria-label="Seek"
          type="range"
          id="seek"
          step=".01"
          defaultValue="0"
        />
        <div className="bar">
          <button id="play"></button>
          <button id="mute"></button>
          <input
            type="range"
            aria-label="Volume"
            id="volume"
            max="1"
            step=".01"
            defaultValue="1"
          />
          <span id="time"></span>
          <label
            className="autoplay"
            title="Automatically play the next lecture"
          >
            <span>Autoplay</span>
            <input
              type="checkbox"
              role="switch"
              id="auto"
              aria-label="Autoplay"
              defaultChecked={read("auto", true)}
              onChange={(e) => write("auto", e.target.checked)}
            />
          </label>
          <button id="speed" title="Playback speed">
            1×
          </button>
          <button id="cc" aria-expanded="false"></button>
          <div id="tracks" hidden role="group" aria-label="Subtitles" />
          <button id="full"></button>
        </div>
      </div>
      <div id="error" hidden></div>
    </div>
  );
}
function setup(player, current, index, stats, start, onSave, onEnd, toast) {
  const $ = (s) => player.querySelector(s),
    video = $("video");
  const state = () => stats;
  let playing = false,
    pos = stats.done ? 0 : stats.pos || 0,
    rate = read("speed", 1),
    urls = [],
    generation = 0,
    hide;
  const save = () => {
    stats.pos = pos;
    onSave();
  };
  $("#big").innerHTML = icon("play", 32);
  button($("#full"), "full", "Fullscreen");
  const fileOf = (f) => f.file || f.handle.getFile();

  async function load() {
    const g = ++generation;
    video.removeAttribute("src");
    video.replaceChildren();
    video.load();
    urls.forEach((u) => URL.revokeObjectURL(u));
    urls = [];
    $("#error").hidden = true;
    $("#cc").hidden = true;
    paint();
    try {
      const f = await fileOf(current);
      if (g !== generation) return;
      const url = URL.createObjectURL(f);
      urls.push(url);
      video.onloadedmetadata = () => {
        if (g !== generation) return;
        state().duration = video.duration;
        video.currentTime = pos < video.duration ? pos : 0;
        video.playbackRate = rate;
        save();
        paint();
      };
      video.src = url;
      if (start) play();
      for (const sub of current.subs) {
        const data = webvtt(await (await fileOf(sub)).text());
        if (g !== generation) return;
        const track = document.createElement("track");
        track.kind = "subtitles";
        track.label = sub.name;
        track.onload = () => {
          // Leave four lines clear below captions, preserving explicit VTT positions.
          for (const cue of track.track.cues ?? []) {
            if (cue.line === "auto" && !cue.vertical && !cue.region) {
              cue.snapToLines = true;
              cue.line = -5;
            }
          }
        };
        track.src = URL.createObjectURL(new Blob([data], { type: "text/vtt" }));
        urls.push(track.src);
        video.append(track);
      }
      captions(read("captions", true) ? 0 : -1);
    } catch {
      if (g === generation)
        toast(
          "Could not read a file. Reconnect the course folder in My courses.",
        );
    }
  }

  const menu = $("#tracks"),
    cc = $("#cc");
  function showMenu(open) {
    menu.hidden = !open;
    cc.setAttribute("aria-expanded", open);
    wake();
  }
  function captions(n) {
    const tracks = Array.from(video.textTracks);
    if (!tracks.length) return;
    cc.hidden = false;
    tracks.forEach((t, i) => (t.mode = i === n ? "showing" : "disabled"));
    button(cc, "cc", "Subtitles: " + (tracks[n]?.label || "Off"));
    cc.classList.toggle("enabled", !!tracks[n]);
    menu.replaceChildren();
    for (const [i, label] of ["Off", ...tracks.map((t) => t.label)].entries()) {
      const option = document.createElement("button");
      option.textContent = label;
      option.setAttribute("aria-pressed", i - 1 === n);
      option.onclick = () => {
        write("captions", i !== 0);
        captions(i - 1);
        showMenu(false);
        cc.focus();
      };
      menu.append(option);
    }
  }
  cc.onclick = () => showMenu(menu.hidden);
  player.onpointerdown = (e) => {
    if (!menu.hidden && !menu.contains(e.target) && !cc.contains(e.target))
      showMenu(false);
  };
  player.onkeydown = (e) => {
    if (e.key === "Escape") showMenu(false);
  };
  function paint() {
    const duration = current.duration || state().duration || 0;
    $("#time").textContent = clock(pos) + " / " + clock(duration);
    $("#seek").max = duration;
    $("#seek").value = pos;
    $("#seek").style.setProperty(
      "--value",
      (duration ? (100 * pos) / duration : 0) + "%",
    );
  }
  function wake() {
    player.classList.remove("idle");
    clearTimeout(hide);
    if (playing && menu.hidden)
      hide = setTimeout(() => player.classList.add("idle"), 2800);
  }
  function status(on) {
    playing = on;
    $("#big").hidden = on || !$("#error").hidden;
    button($("#play"), on ? "pause" : "play", on ? "Pause" : "Play");
    wake();
  }
  function pause() {
    video.pause();
    status(false);
    save();
  }
  function play() {
    video.play().catch((e) => {
      if (e.name === "NotAllowedError") toast("Press Play to continue.");
    });
  }
  function toggle() {
    playing ? pause() : play();
  }

  function ended() {
    pause();
    stats.done = true;
    pos = 0;
    save();
    onEnd();
  }
  video.onplay = () => {
    status(true);
  };
  video.onpause = () => {
    if (video.paused) {
      status(false);
      save();
    }
  };
  video.ontimeupdate = () => {
    if (video.readyState) {
      pos = video.currentTime;
      paint();
    }
  };
  video.onended = ended;
  video.onerror = () => {
    if (video.hasAttribute("src")) {
      $("#error").hidden = false;
      $("#error").textContent =
        "Unable to play this file. Try an H.264 MP4 or WebM video.";
      pause();
    }
  };
  const interval = setInterval(() => {
    if (playing) save();
  }, 4000);
  window.addEventListener("pagehide", save);
  player.onpointermove = wake;
  for (const el of [video, $("#play"), $("#big")]) el.onclick = toggle;
  $("#seek").oninput = (e) => {
    pos = +e.target.value;
    video.currentTime = pos;
    paint();
    save();
  };
  function volume() {
    button(
      $("#mute"),
      video.muted || !video.volume ? "mute" : "sound",
      video.muted ? "Unmute" : "Mute",
    );
    $("#volume").value = video.muted ? 0 : video.volume;
    $("#volume").style.setProperty("--value", $("#volume").value * 100 + "%");
  }
  $("#volume").oninput = (e) => {
    video.volume = +e.target.value;
    video.muted = false;
    volume();
  };
  $("#mute").onclick = () => {
    video.muted = !video.muted;
    volume();
  };
  $("#speed").textContent = rate + "×";
  $("#speed").onclick = () => {
    rate = rate >= 2 ? 0.5 : rate + 0.25;
    video.playbackRate = rate;
    write("speed", rate);
    $("#speed").textContent = rate + "×";
  };
  $("#full").onclick = () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : player.requestFullscreen();
  document.onkeydown = (e) => {
    if (e.code === "Space" && !e.target.matches("input,button")) {
      e.preventDefault();
      toggle();
    }
  };

  status(false);
  load();
  volume();
  return () => {
    generation++;
    clearInterval(interval);
    clearTimeout(hide);

    window.removeEventListener("pagehide", save);
    document.onkeydown = null;
    video.onpause =
      video.ontimeupdate =
      video.onended =
      video.onerror =
      video.onplay =
      video.onloadedmetadata =
        null;
    video.pause();
    video.removeAttribute("src");
    video.load();
    urls.forEach((u) => URL.revokeObjectURL(u));
    save();
  };
}
