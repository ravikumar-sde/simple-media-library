const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const { MongoClient } = require("mongodb");
  const uri =
    "mongodb://127.0.0.1:27017/lecturely_test_" +
    crypto.randomUUID().replaceAll("-", "");
  const db = new MongoClient(uri, { serverSelectionTimeoutMS: 2500 });
  const server = require("child_process").spawn(
    process.execPath,
    ["server/index.js"],
    {
      env: { ...process.env, PORT: "4399", MONGODB_URI: uri },
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  try {
    await Promise.race([
      require("events").once(server.stdout, "data"),
      require("events")
        .once(server, "exit")
        .then(() => {
          throw Error("Test server failed");
        }),
    ]);
    const b = await chromium.launch({ channel: "msedge", headless: true });
    try {
      const p = await b.newPage({ viewport: { width: 1366, height: 850 } });
      p.on("pageerror", (e) => console.error(e));
      await p.goto("http://127.0.0.1:4399");
      await p.waitForSelector(".current", { timeout: 5000 });

      await p.click("#big");
      await p.waitForTimeout(800);
      await p.reload();
      await p.waitForSelector(".current");
      assert(
        await p.evaluate(
          () => Number(document.querySelector("#seek").value) > 0.3,
        ),
      );
      await p.evaluate(async () => {
        const c = document.createElement("canvas"),
          ctx = c.getContext("2d"),
          stream = c.captureStream(12);
        const rec = new MediaRecorder(stream, { mimeType: "video/webm" }),
          chunks = [];
        rec.ondataavailable = (e) => chunks.push(e.data);
        const ready = new Promise((r) => (rec.onstop = r));
        rec.start();
        for (let i = 0; i < 30; i++) {
          ctx.fillStyle = i % 2 ? "red" : "blue";
          ctx.fillRect(0, 0, 300, 150);
          await new Promise((r) => setTimeout(r, 100));
        }
        rec.stop();
        await ready;
        const dt = new DataTransfer();
        for (const path of [
          "10 End/1 Final.webm",
          "2 Intro/10 Last.webm",
          "2 Intro/2 Start.webm",
          "2 Intro/2 Start.en.srt",
        ]) {
          const sub = path.endsWith("srt"),
            file = new File(
              sub ? ["1\n00:00:00,000 --> 00:00:02,500\nTest\n"] : chunks,
              path.split("/")[1],
              { type: sub ? "text/plain" : "video/webm" },
            );
          Object.defineProperty(file, "webkitRelativePath", {
            value: "Test/" + path,
          });
          dt.items.add(file);
        }
        const input = document.querySelector("#fallback");
        input.files = dt.files;
        input.dispatchEvent(new Event("change", { bubbles: true }));
      });
      await p.waitForFunction(
        () => document.querySelector("#lesson").textContent === "Start",
        null,
        { timeout: 5000 },
      );
      await p.click("#big", { timeout: 3000 });
      await p.waitForFunction(
        () =>
          document.querySelector("video").textTracks[0]?.activeCues?.length &&
          document.querySelector("video").currentTime > 0.4,
        null,
        { timeout: 4000 },
      );
      await p.waitForFunction(
        () =>
          document.querySelector("#lesson").textContent === "Final" &&
          !document.querySelector("video").paused,
        null,
        { timeout: 10000 },
      );
      assert.equal(await p.innerText("#percent"), "67%");
      await p.setViewportSize({ width: 375, height: 790 });
      assert(await p.evaluate(() => document.body.scrollWidth <= 375));

      const record = await db
        .db()
        .collection("progress")
        .findOne({ _id: "demo" });
      assert(JSON.parse(record.snapshot).items["0-0"].pos > 0.3);
    } finally {
      await b.close();
    }
  } finally {
    server.kill();
    await db.db().dropDatabase();
    await db.close();
  }
})();
