import React from "react";
import { read } from "./progress";
import { Icon } from "./Player";

function Illustration() {
  return (
    <svg className="illustration" viewBox="0 0 480 320" aria-hidden="true">
      <defs>
        <linearGradient id="violet" x2=".9" y2="1">
          <stop stopColor="#ac97ff" />
          <stop offset="1" stopColor="#5233df" />
        </linearGradient>
        <linearGradient id="sky" x2=".25" y2="1">
          <stop stopColor="#352882" />
          <stop offset=".62" stopColor="#ab8ffc" />
          <stop offset="1" stopColor="#ffd6b5" />
        </linearGradient>
        <filter id="shade" x="-60%" y="-60%" width="220%" height="240%">
          <feDropShadow
            dx="0"
            dy="12"
            stdDeviation="10"
            floodColor="#241479"
            floodOpacity=".23"
          />
        </filter>
        <clipPath id="screen">
          <rect width="228" height="130" rx="10" />
        </clipPath>
      </defs>
      <ellipse
        cx="240"
        cy="164"
        rx="211"
        ry="108"
        transform="rotate(-23 240 164)"
        stroke="#9579fb"
        strokeDasharray="5 6"
        opacity=".55"
        fill="none"
      />
      <g transform="rotate(-8 240 160)" filter="url(#shade)">
        <path
          d="M106 91q0-14 14-14h66l21 22h144q14 0 14 14v128q0 14-14 14H120q-14 0-14-14Z"
          fill="#5839d1"
        />
        <rect x="122" y="111" width="228" height="134" rx="10" fill="#e5deff" />
        <path
          d="M96 145q-2-14 13-14h254q14 0 12 14l-12 98q-2 13-14 13H123q-13 0-15-13Z"
          fill="url(#violet)"
        />
      </g>
      <g transform="translate(171 47) rotate(7)" filter="url(#shade)">
        <rect x="-8" y="-8" width="244" height="164" rx="16" fill="white" />
        <g clipPath="url(#screen)">
          <rect width="228" height="130" fill="url(#sky)" />
          <circle cx="164" cy="55" r="23" fill="#ffdeaf" />
          <path fill="#7862c9" d="M0 93L63 47l74 57 55-41 36 28v45H0Z" />
          <path fill="#47348e" d="M0 77l102 42 126-39v52H0Z" />
          <path fill="#282063" d="M0 99l228 27v10H0Z" />
          <circle cx="114" cy="65" r="24" fill="white" />
          <path d="M108 54l17 11-17 11Z" fill="#6948ef" />
        </g>
        <path
          d="M4 139h220"
          stroke="#ddd9f8"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M4 139h90"
          stroke="#6948ef"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="94" cy="139" r="5" fill="#6948ef" />
      </g>
      <g transform="translate(62 175) rotate(-9)" filter="url(#shade)">
        <rect width="66" height="66" rx="17" fill="white" />
        <circle cx="33" cy="33" r="21" fill="#21b792" />
        <path
          d="m23 33 7 7 13-14"
          fill="none"
          stroke="white"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <path fill="#ffb250" d="m95 48 5 15 15 5-15 5-5 15-5-15-15-5 15-5z" />
      <circle cx="395" cy="241" r="9" fill="#9780f6" />
      <circle cx="43" cy="135" r="5" fill="#a690ff" />
    </svg>
  );
}

function Card({ id, name, onOpen }) {
  const { modules, paths } = read("details/" + id, {});
  const stats = read("progress/" + id, { items: {} });
  const count = paths?.filter((p) => stats.items[p]?.done).length;
  const percent = paths ? Math.round((100 * count) / paths.length) : 0;
  const hue =
    Array.from(name).reduce((a, c) => ((a * 31) % 360) + c.codePointAt(0), 0) %
    360;
  return (
    <button className="card" onClick={onOpen}>
      <div className="cover" style={{ "--h": hue }}>
        <svg viewBox="0 0 320 160" aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => (
            <ellipse
              key={i}
              cx="254"
              cy="101"
              rx={64 + i * 6}
              ry={42 + i * 3}
              transform={"rotate(" + i * 6 + " 254 101)"}
              stroke="white"
              strokeOpacity=".35"
              fill="none"
            />
          ))}
          <circle cx="46" cy="80" r="22" fill="white" />
          <path d="M40 70l16 10-16 10z" fill="hsl(var(--h) 50% 38%)" />
        </svg>
      </div>
      <div className="cardBody">
        <h3>{name}</h3>
        <small>
          {paths
            ? modules +
              " module" +
              (modules === 1 ? "" : "s") +
              " · " +
              paths.length +
              " lecture" +
              (paths.length === 1 ? "" : "s")
            : "Open to refresh course details"}
        </small>
        <div className="rail">
          <div style={{ width: percent + "%" }} />
        </div>
        <div className="cardFoot">
          <span>
            {percent === 100
              ? "Review course"
              : stats.last
                ? "Resume"
                : "Start course"}
          </span>
          {paths && <small>{percent}% complete</small>}
        </div>
      </div>
    </button>
  );
}

export default function Dashboard({ courses, pick, reopen, remove }) {
  const dialog = React.useRef(null);
  const [selected, setSelected] = React.useState(null);
  const entries = Object.entries(courses).sort(
    ([a], [b]) =>
      (read("progress/" + b)?.updatedAt || 0) -
      (read("progress/" + a)?.updatedAt || 0),
  );
  return (
    <main className="dashboard">
      <h1>Your Media</h1>
      <dialog
        ref={dialog}
        className="removeDialog"
        aria-labelledby="removeTitle"
      >
        <h2 id="removeTitle">Remove folder?</h2>
        <p>
          Remove <b>{courses[selected]}</b> from Your Media? Your files and
          progress will stay intact. You can add the folder again later.
        </p>
        <form method="dialog">
          <button value="cancel">Cancel</button>
          <button
            className="confirmRemove"
            value="remove"
            onClick={() => remove(selected)}
          >
            Remove folder
          </button>
        </form>
      </dialog>
      {entries.length ? (
        <div className="cards">
          {entries.map(([id, name]) => (
            <div className="mediaItem" key={id}>
              <Card id={id} name={name} onOpen={() => reopen(id)} />
              <button
                className="removeFolder"
                title="Remove from Your Media"
                aria-label={"Remove " + name + " from Your Media"}
                onClick={() => {
                  setSelected(id);
                  dialog.current.showModal();
                }}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6m4-6v6" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      ) : (
        <section className="welcome">
          <div>
            <h2>Add your first course</h2>
            <p>
              Choose a folder of video lectures. SML organizes them by module
              and saves your place as you watch.
            </p>
            <button className="primary" id="pick" onClick={pick}>
              <Icon name="folder" />
              Choose folder
            </button>
          </div>
          <Illustration />
        </section>
      )}
    </main>
  );
}
