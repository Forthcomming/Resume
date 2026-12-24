import { describe, expect, it } from "vitest";
import { Bullets } from "./ResumeDocument";

function collect(node: unknown, out: { children: string[]; textProps: string[] }): void {
  if (typeof node === "string") {
    out.children.push(node);
    return;
  }
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    node.forEach((child) => collect(child, out));
    return;
  }
  const props = (node as { props?: { children?: unknown; text?: unknown } }).props;
  if (!props) return;
  if (typeof props.text === "string") out.textProps.push(props.text);
  if ("children" in props) collect(props.children, out);
}

describe("ResumeDocument Bullets plain lines", () => {
  it("renders plain lines without the dot marker and never leaks the prefix", () => {
    const tree = Bullets({
      items: ["@@OKR1：重构输入机制", "规则问答助手：减少工作流中断"],
    });
    const out = { children: [] as string[], textProps: [] as string[] };
    collect(tree, out);

    expect(out.textProps.join("")).not.toContain("@@");
    expect(out.textProps).toContain("OKR1：重构输入机制");
    expect(out.textProps).toContain("规则问答助手：减少工作流中断");
    // Only the dotted line gets a marker glyph.
    expect(out.children.filter((text) => text === "•")).toHaveLength(1);
  });

  it("keeps inline bold markup inside plain line text for InlineBold to render", () => {
    const tree = Bullets({ items: ["@@**OKR1：**重构输入机制"] });
    const out = { children: [] as string[], textProps: [] as string[] };
    collect(tree, out);

    expect(out.textProps).toEqual(["**OKR1：**重构输入机制"]);
  });
});
