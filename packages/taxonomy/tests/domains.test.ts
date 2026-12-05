import { describe, expect, it } from "vitest";
import {
  DOMAINS,
  isSkillKey,
  isStrandKey,
  parseTaxonomyKey,
} from "#src/domains/keys";
import {
  findMissingStrands,
  REQUIRED_STRANDS,
  requiredStrandKeys,
} from "#src/domains/required-strands";

describe("parseTaxonomyKey", () => {
  it("chấp nhận khóa skill hợp lệ", () => {
    const parsed = parseTaxonomyKey("language.phonological-awareness.rhyme");
    expect(parsed).toMatchObject({
      ok: true,
      level: "skill",
      domain: "language",
      strand: "phonological-awareness",
      skill: "rhyme",
      strandKey: "language.phonological-awareness",
    });
  });

  it("chấp nhận khóa strand và domain", () => {
    expect(parseTaxonomyKey("arts.music")).toMatchObject({
      ok: true,
      level: "strand",
    });
    expect(parseTaxonomyKey("physical")).toMatchObject({
      ok: true,
      level: "domain",
    });
  });

  it.each([
    "c3.s12",
    "gt-001",
    "kgm-001",
    "C1.ADD.01",
    "mathematics.counting.count-to-5",
  ])("từ chối khóa mã số %s", (raw) => {
    expect(parseTaxonomyKey(raw)).toMatchObject({
      ok: false,
      reason: "numeric-id",
    });
  });

  it("từ chối khóa sai định dạng hoặc domain lạ", () => {
    expect(parseTaxonomyKey("")).toMatchObject({ ok: false, reason: "empty" });
    expect(parseTaxonomyKey("Language.rhyme")).toMatchObject({
      ok: false,
      reason: "bad-segment",
    });
    expect(parseTaxonomyKey("language..rhyme")).toMatchObject({
      ok: false,
      reason: "bad-segment",
    });
    expect(parseTaxonomyKey("language.a_b")).toMatchObject({
      ok: false,
      reason: "bad-segment",
    });
    expect(parseTaxonomyKey("music.rhyme")).toMatchObject({
      ok: false,
      reason: "unknown-domain",
    });
    expect(parseTaxonomyKey("a.b.c.d")).toMatchObject({
      ok: false,
      reason: "bad-depth",
    });
  });

  it("phân biệt cấp strand và skill", () => {
    expect(isStrandKey("arts.music")).toBe(true);
    expect(isStrandKey("arts.music.rhythm")).toBe(false);
    expect(isSkillKey("arts.music.rhythm")).toBe(true);
    expect(isSkillKey("arts.music")).toBe(false);
  });
});

describe("REQUIRED_STRANDS", () => {
  it("có đúng tám domain và 38 strand bắt buộc", () => {
    expect(DOMAINS).toHaveLength(8);
    expect(requiredStrandKeys()).toHaveLength(38);
  });

  it("mọi strand bắt buộc là khóa strand hợp lệ", () => {
    for (const key of requiredStrandKeys()) {
      expect(isStrandKey(key)).toBe(true);
    }
  });

  it("báo thiếu strand (arts không có music)", () => {
    const declared = requiredStrandKeys().filter((k) => k !== "arts.music");
    expect(findMissingStrands(declared)).toEqual([
      { domain: "arts", strand: "music" },
    ]);
    expect(findMissingStrands(requiredStrandKeys())).toEqual([]);
    expect(REQUIRED_STRANDS.arts).toContain("music");
  });
});
