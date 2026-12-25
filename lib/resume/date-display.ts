/** Normalize free-text dates like 2022.09 → 2022-09 for storage. */
export function normalizeMonthValue(value: string): string {
  const v = value.trim();
  if (!v || v === "present") return v;
  const match =
    v.match(/^(\d{4})[.\-/](\d{1,2})$/) ??
    v.match(/^(\d{4})年\s*(\d{1,2})月?$/);
  if (match) {
    const month = Number(match[2]);
    if (month >= 1 && month <= 12) {
      return `${match[1]}-${match[2].padStart(2, "0")}`;
    }
  }
  return v;
}

/** Sort key for reverse-chronological ordering; ongoing/present dates sort newest. */
export function recencySortKey(value: string): string {
  const v = value.trim();
  if (!v) return "";
  if (v === "present" || v === "至今") return "9999-99";
  const normalized = normalizeMonthValue(v);
  if (/^\d{4}-\d{2}$/.test(normalized)) return normalized;
  const year = v.match(/\d{4}/)?.[0];
  return year ? `${year}-00` : "";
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
