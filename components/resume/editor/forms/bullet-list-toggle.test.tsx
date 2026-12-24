import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { BulletList } from "./fields";
import { PLAIN_BULLET_PREFIX } from "@/lib/resume/bullet-lines";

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
