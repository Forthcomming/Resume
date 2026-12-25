import { describe, expect, it } from "vitest";
import { formatDateRange, normalizeMonthValue, recencySortKey } from "./date-display";

describe("formatDateRange", () => {
  it("always renders month dates in the fixed campus format", () => {
    expect(formatDateRange("2024-06", "2024-09")).toBe("2024.06 – 2024.09");
    expect(formatDateRange("2024.6", "present")).toBe("2024.06 – 至今");
  });

  it("normalizes common imported month formats and rejects impossible months", () => {
    expect(normalizeMonthValue("2024/6")).toBe("2024-06");
    expect(normalizeMonthValue("2024年6月")).toBe("2024-06");
    expect(normalizeMonthValue("2024-13")).toBe("2024-13");
    expect(normalizeMonthValue("六月")).toBe("六月");
  });
});

describe("recencySortKey", () => {
  it("sorts ongoing dates newest and normalizes month values", () => {
    expect(recencySortKey("present")).toBe("9999-99");
    expect(recencySortKey("至今")).toBe("9999-99");
    expect(recencySortKey("2024-09")).toBe("2024-09");
    expect(recencySortKey("2024.9")).toBe("2024-09");
    expect(recencySortKey("2027-06") > recencySortKey("2024-06")).toBe(true);
  });

  it("falls back to bare years and empty strings", () => {
    expect(recencySortKey("2024年毕业")).toBe("2024-00");
    expect(recencySortKey("")).toBe("");
    expect(recencySortKey("abc")).toBe("");
  });
});
