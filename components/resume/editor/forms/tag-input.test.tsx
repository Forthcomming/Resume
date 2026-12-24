import { describe, expect, it } from "vitest";
import { splitTagInput } from "./fields";

describe("splitTagInput", () => {
  it("splits pasted tags on Chinese and English separators", () => {
    expect(splitTagInput("飞书、Office, Figma，Notion；Sketch; Linear\nPhotoshop")).toEqual([
      "飞书",
      "Office",
      "Figma",
      "Notion",
      "Sketch",
      "Linear",
      "Photoshop",
    ]);
  });

  it("trims blanks and ignores empty segments without splitting plain spaces", () => {
    expect(splitTagInput(" Visual Basic ,  SQL ,,、 ")).toEqual(["Visual Basic", "SQL"]);
  });
});
