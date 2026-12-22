import { describe, expect, it } from "vitest";
import { formatDateRange } from "./date-display";

describe("formatDateRange", () => {
  it("always renders month dates in the fixed campus format", () => {
    expect(formatDateRange("2024-06", "2024-09")).toBe("2024.06 – 2024.09");
    expect(formatDateRange("2024.6", "present")).toBe("2024.06 – 至今");
  });
});
