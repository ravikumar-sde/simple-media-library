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

      p.setDefaultTimeout(5500);
      await p.waitForSelector("#pick");
      assert.equal(await p.locator("video").count(), 0);
      if (process.env.PREVIEW) await p.screenshot({ path: "preview.png" });
      await p.click("#theme");
      const dark = await p.locator(".app").getAttribute("class");
      await p.reload();
      await p.waitForSelector("#pick");
      assert.equal(await p.locator(".app").getAttribute("class"), dark);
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
              sub
                ? [
                    "1\n00:00:00,000 --> 00:00:02,500\nTest subtitle above the player controls\n",
                  ]
                : chunks,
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
        () => document.querySelector("#lesson")?.textContent === "Start",
        null,
        { timeout: 5000 },
      );

      await p.waitForSelector("#cc");
      const player = await p.locator("#player").boundingBox(),
        sidebar = await p.locator("aside").boundingBox();
      assert.equal(sidebar.x + sidebar.width, player.x);
      assert.equal(player.y, (await p.locator("header").boundingBox()).height);
      await p.setViewportSize({ width: 1518, height: 680 });
      await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      const bottom = await p.evaluate(() => {
        const panel = document.querySelector("aside");
        const list = document.querySelector("#list");
        const details = document.querySelector(".details");
        const before = panel.getBoundingClientRect().bottom;
        const extra = document.createElement("div");
        extra.style.height = "1800px";
        list.append(extra);
        const result = {
          before,
          after: panel.getBoundingClientRect().bottom,
          details: details.getBoundingClientRect().bottom,
          scrollable: list.scrollHeight > list.clientHeight,
          scrolled: window.scrollY > 0,
        };
        extra.remove();
        window.scrollTo(0, 0);
        return result;
      });
      assert(bottom.scrolled && bottom.scrollable);
      assert.equal(bottom.before, bottom.details);
      assert.equal(bottom.after, bottom.details);
      await p.setViewportSize({ width: 1366, height: 850 });
      assert.equal(await p.locator("#library").count(), 0);
      assert.equal(await p.locator(".autoplay + #speed").count(), 1);
      assert.equal(await p.locator(".summary #toggle").innerText(), "");
      await p.click("#auto");
      await p.click(".summary #toggle");
      assert.equal(await p.isChecked("#auto"), false);
      await p.click("#auto");
      assert.equal(await p.locator("nav #toggle").count(), 1);
      assert.equal((await p.locator("#player").boundingBox()).width, 1366);
      await p.click("#toggle");
      await p.click("#cc");
      await p.click("#tracks button:first-child");
      assert.equal(
        await p.evaluate(
          () => document.querySelector("video").textTracks[0].mode,
        ),
        "disabled",
      );
      await p.click("#cc");
      await p.click("#tracks button:last-child");
      await p.click("#big", { timeout: 3000 });
      await p.waitForFunction(
        () =>
          document.querySelector("video").textTracks[0]?.activeCues?.length &&
          document.querySelector("video").currentTime > 0.4,
        null,
        { timeout: 4000 },
      );
      assert.equal(
        await p.evaluate(
          () =>
            document.querySelector("video").textTracks[0].activeCues[0].line,
        ),
        -5,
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

      await p.click(".brand");
      await p.waitForSelector(".card");
      assert.match(await p.innerText(".card"), /67% complete/);
      await p.click(".card");
      await p.waitForSelector("#lesson");
      assert.equal(await p.innerText("#lesson"), "Final");
      await p.reload();
      await p.waitForSelector(".card");
      assert.equal(await p.locator("video").count(), 0);
      assert.equal(await p.innerText("h1"), "Your Media");
      await p.click(".removeFolder");
      await p.click('dialog button[value="cancel"]');
      assert.equal(await p.locator(".card").count(), 1);
      await p.click(".removeFolder");
      await p.click(".confirmRemove");
      await p.waitForSelector("#pick");
      await p.reload();
      await p.waitForSelector("#pick");
      assert.equal(await p.locator(".card").count(), 0);
      assert(
        await p.evaluate(() =>
          Object.keys(localStorage).some((key) => key.startsWith("progress/")),
        ),
      );
      const record = await db.db().collection("progress").findOne({});
      assert.equal(JSON.parse(record.snapshot).last, "10 End/1 Final.webm");
    } finally {
      await b.close();
    }
  } finally {
    server.kill();
    await db.db().dropDatabase();
    await db.close();
  }
})();
