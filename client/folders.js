async function database() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("lecturely", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("folders");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function folder(key, value) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("folders", value ? "readwrite" : "readonly"),
      store = tx.objectStore("folders");
    const req =
      key === undefined
        ? store.getAllKeys()
        : value
          ? store.put(value, key)
          : store.get(key);
    tx.oncomplete = () => {
      resolve(req.result);
      db.close();
    };
    tx.onabort = () => reject(tx.error);
  });
}
async function scan(dir, prefix = "", files = []) {
  for await (const h of dir.values()) {
    if (h.name.startsWith(".") || h.name === "__MACOSX") continue;
    if (h.kind === "directory") await scan(h, prefix + h.name + "/", files);
    else files.push({ path: prefix + h.name, handle: h });
  }
  return files;
}
export { folder, scan };
