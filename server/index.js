import express from "express";
import { MongoClient } from "mongodb";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { validProgress } from "./progress.js";

const port = Number(process.env.PORT || 4388);
const address = "http://127.0.0.1:" + port;
const mongo = new MongoClient(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/lecturely",
  { serverSelectionTimeoutMS: 1500 },
);
const progress = mongo.db().collection("progress");
const app = express();
app.disable("x-powered-by");
app.use((req, res, next) => {
  if (!["127.0.0.1", "localhost"].includes(req.hostname))
    return res.sendStatus(403);
  if (req.headers.origin && req.headers.origin !== "http://" + req.headers.host)
    return res.sendStatus(403);
  next();
});
app.use("/api", express.json({ limit: "2mb" }), (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.get("/api/health", async (req, res) => {
  await mongo.db().command({ ping: 1 });
  res.json({ database: "connected" });
});
app
  .route("/api/progress/:id")
  .all((req, res, next) => {
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(req.params.id))
      return res.sendStatus(400);
    next();
  })
  .get(async (req, res) => {
    const record = await progress.findOne({ _id: req.params.id });
    res.json(record ? JSON.parse(record.snapshot) : null);
  })
  .put(async (req, res) => {
    if (!validProgress(req.body)) return res.sendStatus(400);
    // Keep filenames containing dots or dollar signs out of MongoDB field names.
    const snapshot = JSON.stringify(req.body);
    await progress.updateOne(
      { _id: req.params.id },
      { $setOnInsert: { updatedAt: 0 } },
      { upsert: true },
    );
    await progress.updateOne(
      { _id: req.params.id, updatedAt: { $lte: req.body.updatedAt } },
      { $set: { snapshot, updatedAt: req.body.updatedAt } },
    );
    res.sendStatus(204);
  });
app.use("/api", (err, req, res, next) =>
  res
    .status(err.status || 503)
    .json({ error: err.status ? "Invalid request" : "Database unavailable" }),
);
if (process.argv.includes("--dev")) {
  const { createServer } = await import("vite");
  const vite = await createServer({
    root: "client",
    server: { middlewareMode: true, hmr: false },
  });
  app.use(vite.middlewares);
} else
  app.use(express.static(fileURLToPath(new URL("../dist/", import.meta.url))));
function open() {
  console.log("Lecturely running at " + address);
  if (process.argv.includes("--open") && process.platform === "win32")
    spawn("explorer.exe", [address], { windowsHide: true });
}
app.listen(port, "127.0.0.1", open).on("error", async (err) => {
  if (err.code === "EADDRINUSE" && process.argv.includes("--open")) {
    const html = await fetch(address)
      .then((r) => r.text())
      .catch(() => "");
    if (html.includes("<title>Lecturely")) {
      open();
      return;
    }
  }
  throw err;
});
