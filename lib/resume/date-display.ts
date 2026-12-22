/** Normalize free-text dates like 2022.09 → 2022-09 for storage. */
export function normalizeMonthValue(value: string): string {
  const v = value.trim();
  if (!v || v === "present") return v;
  const dotted = v.match(/^(\d{4})\.(\d{1,2})$/);
  if (dotted) {
    return `${dotted[1]}-${dotted[2].padStart(2, "0")}`;
  }
  const dashed = v.match(/^(\d{4})-(\d{1,2})$/);
  if (dashed) {
    return `${dashed[1]}-${dashed[2].padStart(2, "0")}`;
  }
  return v;
}

export function formatDateDisplay(value: string): string {
  const v = value.trim();
  if (!v) return "";
  if (v === "present") return "至今";
  return normalizeMonthValue(v).replace(/-/g, ".");
}

export function formatDateRange(start: string, end: string): string {
  const s = formatDateDisplay(start);
  const e = formatDateDisplay(end);
  if (!s && !e) return "";
  return [s, e].filter(Boolean).join(" – ");
}
