export function validProgress(data) {
  const numeric = (n) => Number.isFinite(n) && n >= 0;
  return (
    data &&
    typeof data.last === "string" &&
    Number.isSafeInteger(data.updatedAt) &&
    data.updatedAt > 0 &&
    data.updatedAt <= Date.now() + 60000 &&
    data.items &&
    typeof data.items === "object" &&
    !Array.isArray(data.items) &&
    Object.values(data.items).every(
      (v) =>
        v &&
        typeof v === "object" &&
        (v.pos === undefined || numeric(v.pos)) &&
        (v.duration === undefined || numeric(v.duration)) &&
        (v.done === undefined || typeof v.done === "boolean"),
    )
  );
}
