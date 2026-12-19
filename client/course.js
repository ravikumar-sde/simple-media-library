const compare = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
}).compare;
function group(files) {
  const dirs = new Map();
  for (const f of files) {
    const i = f.path.lastIndexOf("/"),
      dir = f.path.slice(0, i + 1),
      name = f.path.slice(i + 1);
    if (
      name.startsWith(".") ||
      dir.split("/").some((d) => d.startsWith(".") || d === "__MACOSX")
    )
      continue;
    if (!dirs.has(dir)) dirs.set(dir, { videos: [], subs: [] });
    const item = { ...f, name, stem: name.replace(/\.[^.]+$/, "") };
    if (/\.(mp4|webm|mov|m4v|mkv|ogv|avi)$/i.test(name))
      dirs.get(dir).videos.push(item);
    if (/\.(srt|vtt)$/i.test(name)) dirs.get(dir).subs.push(item);
  }
  const modules = [];
  for (const dir of [...dirs.keys()].sort(compare)) {
    const { videos, subs } = dirs.get(dir);
    if (!videos.length) continue;
    videos.sort((a, b) => compare(a.name, b.name));
    for (const v of videos) {
      v.subs = [];
      v.title = clean(v.stem);
    }
    for (const s of subs.sort((a, b) => compare(a.name, b.name))) {
      const n = s.stem.toLowerCase();
      let v = videos
        .filter(
          (x) =>
            n === x.stem.toLowerCase() ||
            n.startsWith(x.stem.toLowerCase() + ".") ||
            n.startsWith(x.stem.toLowerCase() + " "),
        )
        .sort((a, b) => b.stem.length - a.stem.length)[0];
      if (!v && /^\d+/.test(n)) {
        const possible = videos.filter(
          (x) => Number(x.stem.match(/^\d+/)?.[0]) === parseInt(n),
        );
        if (possible.length === 1) v = possible[0];
      }
      if (v) v.subs.push(s);
    }
    modules.push({
      title: dir
        ? dir.slice(0, -1).split("/").map(clean).join(" / ")
        : "Lectures",
      videos,
    });
  }
  return modules;
}
function clean(s) {
  return (
    s
      .replace(/^(?:(?:module|section|lecture|lesson)\s*)?\d+[ ._:-]+/i, "")
      .replaceAll("_", " ")
      .trim() || s
  );
}
function webvtt(s) {
  s = s.replace(/^\uFEFF/, "").replace(/\r/g, "");
  return s.startsWith("WEBVTT")
    ? s
    : "WEBVTT\n\n" + s.replace(/(\d\d:\d\d:\d\d),(\d{3})/g, "$1.$2");
}
export { group, webvtt };
