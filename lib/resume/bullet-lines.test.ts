import { describe, expect, it } from "vitest";
import {
  bulletText,
  isPlainBullet,
  setBulletPlain,
  toggleBulletPlain,
} from "./bullet-lines";

describe("bullet line plain marker", () => {
  it("treats ordinary lines as dotted bullets", () => {
    expect(isPlainBullet("负责增长策略")).toBe(false);
    expect(bulletText("负责增长策略")).toBe("负责增长策略");
  });

  it("round-trips plain lines without losing text or inline bold", () => {
    const plain = setBulletPlain("**OKR1：** 重构输入机制", true);
    expect(isPlainBullet(plain)).toBe(true);
    expect(bulletText(plain)).toBe("**OKR1：** 重构输入机制");
    expect(setBulletPlain(plain, false)).toBe("**OKR1：** 重构输入机制");
  });

  it("toggle flips marker state idempotently", () => {
    const dotted = "一条要点";
    const plain = toggleBulletPlain(dotted);
    expect(isPlainBullet(plain)).toBe(true);
    expect(toggleBulletPlain(plain)).toBe(dotted);
  });

  it("setBulletPlain is idempotent and never duplicates the prefix", () => {
    const plain = setBulletPlain("文本", true);
    expect(setBulletPlain(plain, true)).toBe(plain);
    expect(bulletText(plain).startsWith("@@")).toBe(false);
  });
});
