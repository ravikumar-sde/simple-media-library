const demo = [
  [
    "Exploring the Solar System",
    [
      "The Solar System",
      "The Sun holds almost all the mass in our solar system.",
      "Eight planets orbit the Sun, along with countless smaller objects.",
      "The four inner planets are rocky. The outer four are giants.",
    ],
    [
      "The Sun",
      "The Sun is a star made mostly of hydrogen and helium.",
      "Fusion in its core releases energy as hydrogen forms helium.",
      "Sunlight takes about eight minutes to reach Earth.",
    ],
    [
      "The Inner Planets",
      "Mercury, Venus, Earth and Mars are the rocky planets.",
      "Mercury is closest to the Sun, but Venus is hotter.",
      "The thick atmosphere of Venus traps heat near its surface.",
    ],
    [
      "The Outer Planets",
      "Jupiter and Saturn are gas giants.",
      "Uranus and Neptune are ice giants.",
      "All four giant planets have rings, but Saturn’s are the brightest.",
    ],
  ],
  [
    "Moons and Orbits",
    [
      "Natural Satellites",
      "A moon is a natural satellite orbiting another body.",
      "Earth has one moon. Mars has two.",
      "Jupiter’s moon Ganymede is larger than Mercury.",
    ],
    [
      "Gravity and Orbits",
      "Gravity pulls a planet toward the Sun.",
      "Its sideways motion keeps it from falling straight in.",
      "Farther planets take longer to complete an orbit.",
    ],
    [
      "Why Eclipses Happen",
      "A solar eclipse occurs when the Moon blocks our view of the Sun.",
      "In a lunar eclipse, Earth’s shadow falls on the Moon.",
      "The Moon’s tilted orbit keeps eclipses from happening every month.",
    ],
  ],
  [
    "Stars and Galaxies",
    [
      "Life of a Star",
      "Stars form in clouds of gas and dust.",
      "Gravity compresses the gas until fusion begins.",
      "The mass of a star shapes how it ends its life.",
    ],
    [
      "The Milky Way",
      "Our galaxy is a barred spiral.",
      "The Sun lies in a region called the Orion Spur.",
      "Our solar system takes over 200 million years to orbit the galaxy.",
    ],
  ],
  [
    "Beyond Our Galaxy",
    [
      "Deep Space",
      "Andromeda is a neighboring spiral galaxy.",
      "Its light travels about 2.5 million years to reach us.",
      "Looking farther into space shows us earlier moments in time.",
    ],
    [
      "An Expanding Universe",
      "Space expands on large scales.",
      "As space expands, light stretches toward longer wavelengths.",
      "Astronomers measure this change as redshift.",
    ],
  ],
].map(([title, ...items], i) => ({
  title,
  videos: items.map(([title, ...facts], j) => ({
    title,
    facts,
    path: i + "-" + j,
    duration: 36 + 4 * j,
  })),
}));
function artwork(canvas, v, index) {
  const c = canvas.getContext("2d"),
    bg = document.createElement("canvas");
  bg.width = 1440;
  bg.height = 810;
  const g = bg.getContext("2d");
  let seed = 15;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function glow(x, y, r, a, b) {
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, a);
    grad.addColorStop(1, b);
    g.fillStyle = grad;
    g.fillRect(0, 0, 1440, 810);
  }
  g.fillStyle = "#080b24";
  g.fillRect(0, 0, 1440, 810);
  glow(1010, 420, 920, "#493082", "#10103700");
  glow(300, 720, 680, "#192674", "#12144100");
  for (let i = 0; i < 2300; i++) {
    g.fillStyle = "rgba(245,237,255," + rand() * 0.85 + ")";
    let r = rand() ** 5 * 2 + 0.5;
    g.fillRect(rand() * 1440, rand() * 810, r, r);
  }
  g.save();
  g.translate(1150, 365);
  g.rotate(-0.38);
  for (let i of [615, 735, 820]) {
    g.beginPath();
    g.ellipse(0, 0, i, i * 0.68, 0, 0, 7);
    g.strokeStyle = "#c3bcff40";
    g.lineWidth = 1.3;
    g.stroke();
  }
  function rings(front) {
    seed = 4;
    for (let i = 335; i < 563; i += 0.7) {
      if ((i > 475 && i < 492) || (i > 535 && i < 540)) continue;
      g.beginPath();
      g.ellipse(
        0,
        0,
        i,
        i * 0.198,
        0,
        front ? 0 : Math.PI,
        front ? Math.PI : 2 * Math.PI,
      );
      g.strokeStyle =
        "rgba(" +
        (i < 400 ? "169,144,239" : i < 475 ? "251,211,201" : "224,187,249") +
        "," +
        (rand() * 0.62 + 0.1) +
        ")";
      g.lineWidth = 1.4;
      g.stroke();
    }
  }
  rings(false);
  const R = 275,
    img = g.createImageData(550, 550);
  for (let y = -R; y < R; y++)
    for (let x = -R; x < R; x++) {
      let z = Math.sqrt(R * R - x * x - y * y);
      if (!z) continue;
      let t = y - 0.17 * z + 3 * Math.sin(x * 0.02 + y * 0.08),
        d = Math.max(0, (-0.56 * x - 0.77 * y + 0.18 * z) / R),
        edge = (1 - z / R) ** 4;
      let band =
        Math.sin(t * 0.08) * 0.063 +
        Math.sin(t * 0.27) * 0.032 +
        Math.sin(t * 0.67) * 0.02 +
        rand() * 0.022;
      let k = 4 * ((y + R) * 550 + x + R),
        l = Math.pow(d, 0.63) + band * d;
      img.data.set(
        [
          23 + 219 * l + edge * 40,
          14 + 149 * l + 51 * l * l + edge * 37,
          60 + 186 * l - 73 * l * l + edge * 73 + 40 * Math.sin(t * 0.04) * l,
          255,
        ],
        k,
      );
    }
  const p = document.createElement("canvas");
  p.width = p.height = 550;
  p.getContext("2d").putImageData(img, 0, 0);
  g.drawImage(p, -R, -R);
  rings(true);
  g.restore();
  function moon(x, y, r) {
    const a = g.createRadialGradient(
      x - r * 0.6,
      y - r * 0.6,
      1,
      x,
      y,
      r * 1.15,
    );
    a.addColorStop(0, "#ffdec8");
    a.addColorStop(0.45, "#af81d6");
    a.addColorStop(0.85, "#22184e");
    g.fillStyle = a;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }
  moon(761, 133, 38);
  moon(860, 668, 20);
  return (t) => {
    c.drawImage(bg, 0, 0);
    c.save();
    c.translate(89, 0);
    c.fillStyle = "#beaaff";
    c.font = "600 22px Segoe UI, sans-serif";
    c.fillText("L E C T U R E   " + String(index + 1).padStart(2, "0"), 0, 263);
    const first = t < 5,
      words = (
        first
          ? v.title
          : v.facts[Math.min(2, Math.floor(((t - 5) * 3) / (v.duration - 5)))]
      ).split(" ");
    c.fillStyle = "white";
    c.font = first
      ? "bold 88px Segoe UI, sans-serif"
      : "600 44px Segoe UI, sans-serif";
    let lines = [],
      line = "";
    for (const word of words) {
      if (line && c.measureText(line + " " + word).width > 550) {
        lines.push(line);
        line = "";
      }
      line += (line ? " " : "") + word;
    }
    lines.push(line);
    lines.forEach((s, i) =>
      c.fillText(s, 0, (first ? 373 : 340) + i * (first ? 98 : 60)),
    );
    c.restore();
    for (let j = 0; j < 8; j++) {
      c.fillStyle =
        "rgba(255,255,255," + (0.5 + 0.48 * Math.sin(t * 2 + j)) + ")";
      c.fillRect(50 + j * 173, (j * 319 + 80) % 710, 4, 4);
    }
  };
}
export { demo, artwork };
