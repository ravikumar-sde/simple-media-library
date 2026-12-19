export const read = (key, fallback) =>
  JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
export const write = (key, val) =>
  localStorage.setItem(key, JSON.stringify(val));
async function endpoint(id) {
  if (id.startsWith("files/")) {
    const bytes = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(id),
    );
    id = Array.from(new Uint8Array(bytes), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
  }
  return "/api/progress/" + id;
}
export async function restore(id) {
  const key = "progress/" + id;
  try {
    const response = await fetch(await endpoint(id), {
      signal: AbortSignal.timeout(2200),
    });
    if (response.ok) {
      const remote = await response.json(),
        local = read(key);
      if (remote && (!local || remote.updatedAt > (local.updatedAt || 0)))
        write(key, remote);
    }
  } catch {}
  return read(key, { items: {} });
}
export async function persist(id, stats) {
  stats.updatedAt = Math.max(Date.now(), (stats.updatedAt || 0) + 1);
  const body = JSON.stringify(stats);
  localStorage.setItem("progress/" + id, body);
  try {
    const response = await fetch(await endpoint(id), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: body.length < 16000,
      signal: AbortSignal.timeout(3500),
    });
    return response.ok;
  } catch {
    return false;
  }
}
