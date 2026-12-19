import test from "node:test";
import assert from "node:assert/strict";
import { group, webvtt } from "../client/course.js";
import { validProgress } from "../server/progress.js";
test("natural order, nested modules, and captions", () => {
  const modules = group(
    [
      "10 End/01 Last.mp4",
      "2 First/10 Ten.mp4",
      "2 First/2 Two.mp4",
      "2 First/2 Two.en.srt",
      "2 First/10 text.vtt",
      ".hidden/1.mp4",
    ].map((path) => ({ path })),
  );
  assert.deepEqual(
    modules.map((m) => m.title),
    ["First", "End"],
  );
  assert.deepEqual(
    modules[0].videos.map((v) => v.title),
    ["Two", "Ten"],
  );
  assert.deepEqual(
    modules[0].videos.map((v) => v.subs.length),
    [1, 1],
  );
});
test("SRT conversion preserves text", () => {
  assert.equal(
    webvtt("1\r\n00:00:01,123 --> 00:00:03,456\r\nHello"),
    "WEBVTT\n\n1\n00:00:01.123 --> 00:00:03.456\nHello",
  );
});
test("validate progress snapshots", () => {
  const data = {
    updatedAt: Date.now(),
    last: "a.mp4",
    items: { "a.mp4": { pos: 10, done: false } },
  };
  assert.ok(validProgress(data));
  data.items["a.mp4"].pos = -1;
  assert.ok(!validProgress(data));
  assert.ok(!validProgress({}));
});
