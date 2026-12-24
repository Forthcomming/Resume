import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { BulletList, reorderBullets } from "./fields";
import { PLAIN_BULLET_PREFIX } from "@/lib/resume/bullet-lines";

describe("reorderBullets", () => {
  it("moves an item to the target index without mutating the source", () => {
    const source = ["A", "B", "C"];
    expect(reorderBullets(source, 0, 2)).toEqual(["B", "C", "A"]);
    expect(reorderBullets(source, 2, 0)).toEqual(["C", "A", "B"]);
    expect(source).toEqual(["A", "B", "C"]);
  });

  it("returns the same array for no-op or out-of-range moves", () => {
    const source = ["A", "B"];
    expect(reorderBullets(source, 0, 0)).toBe(source);
    expect(reorderBullets(source, -1, 1)).toBe(source);
    expect(reorderBullets(source, 0, 2)).toBe(source);
  });

  it("renders a drag handle for each bullet", () => {
    const html = renderToStaticMarkup(<BulletList bullets={["第一条", "第二条"]} onChange={() => {}} />);
    expect(html.match(/aria-label="拖动调整顺序"/g)).toHaveLength(2);
  });
});

describe("BulletList dot toggle rendering", () => {
  it("renders a pressed toggle for normal bullets and shows raw text", () => {
    const html = renderToStaticMarkup(<BulletList bullets={["第一条要点"]} onChange={() => {}} />);
    expect(html).toContain('aria-label="切换要点圆点"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).not.toContain(PLAIN_BULLET_PREFIX);
  });

  it("renders an unpressed toggle for plain bullets", () => {
    const html = renderToStaticMarkup(
      <BulletList bullets={[`${PLAIN_BULLET_PREFIX}OKR1：重构输入机制`]} onChange={() => {}} />
    );
    expect(html).toContain('aria-pressed="false"');
    // RichTextInput hydrates its text client-side, so SSR markup cannot carry
    // the value at all — importantly the raw prefix must never appear here.
    expect(html).not.toContain(PLAIN_BULLET_PREFIX);
  });
});
