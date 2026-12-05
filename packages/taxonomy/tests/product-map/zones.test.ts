import { readFileSync } from "node:fs";
import { repoPath } from "@mindkid/config/paths";
import { AGE_PROFILES } from "@mindkid/shared";
import { describe, expect, it } from "vitest";
import {
  checkZoneCatalog,
  DOMAINS,
  experienceKindOf,
  FOUNDATION_SKILLS,
  isZoneOpen,
  primaryZoneOfLesson,
  REQUIRED_STRANDS,
  TODDLER_ZONE_KEYS,
  visibleZones,
  ZONE_KEYS,
  ZONES,
  zoneOfTaxonomyKey,
  zonesForLesson,
} from "#src/index";
import { makeLesson } from "./helpers/lessons";

const SLUG = /^[a-z]+(?:-[a-z]+)*$/;

describe("catalog zone (spec zone-catalog)", () => {
  it("có đúng chín zone, khóa slug tiếng Anh, không chữ số", () => {
    expect(ZONES.map((z) => z.key)).toEqual([...ZONE_KEYS]);
    expect(ZONES).toHaveLength(9);
    for (const zone of ZONES) {
      expect(zone.key).toMatch(SLUG);
      expect(zone.label_vi.length).toBeGreaterThan(0);
    }
  });

  it("catalog tự nhất quán: mọi strand bắt buộc thuộc đúng một zone chuyên domain", () => {
    expect(checkZoneCatalog()).toEqual([]);
    for (const domain of DOMAINS) {
      expect(REQUIRED_STRANDS[domain].length).toBeGreaterThan(0);
    }
  });

  it("không khóa nào mồ côi: 443 skill, 76 strand legacy và skill khung đều thuộc một zone", () => {
    const map = JSON.parse(
      readFileSync(
        repoPath("packages", "taxonomy", "src", "domains", "legacy-map.json"),
        "utf8"
      )
    ) as {
      strands: readonly { key: string }[];
      skills: readonly { key: string }[];
    };
    expect(map.skills).toHaveLength(443);
    expect(map.strands).toHaveLength(76);
    const keys = [
      ...map.skills.map((s) => s.key),
      ...map.strands.map((s) => s.key),
      ...FOUNDATION_SKILLS.map((s) => s.key),
    ];
    expect(keys.filter((key) => zoneOfTaxonomyKey(key) === null)).toEqual([]);
  });

  it("arts.pretend-drama thuộc story-tree; strand arts ngoài danh sách rơi về art-studio", () => {
    expect(zoneOfTaxonomyKey("arts.pretend-drama")).toBe("story-tree");
    expect(zoneOfTaxonomyKey("arts.puppetry")).toBe("art-studio");
    expect(zoneOfTaxonomyKey("arts")).toBeNull();
  });

  it("scenario: lesson thuộc arts.music xuất hiện trong music-hall", () => {
    const lesson = makeLesson({
      key: "arts.music.sing-along.clap-song",
      kind: "activity",
      skill: "arts.music.sing-along",
    });
    expect(zonesForLesson(lesson)).toEqual(["music-hall"]);
  });

  it("ánh xạ domain theo spec", () => {
    const cases: readonly (readonly [string, string])[] = [
      ["physical.gross-motor.balance", "playground"],
      ["cognition.reasoning.compare", "puzzle-park"],
      ["mathematics.counting.count-ten", "puzzle-park"],
      ["language.listening.hear-sounds", "story-tree"],
      ["arts.drawing-painting.scribble", "art-studio"],
      ["arts.crafts-construction.stack-blocks", "art-studio"],
      ["arts.dance-movement.sway", "music-hall"],
      ["discovery.science.float-sink", "discovery-lab"],
      ["social-emotional.self-awareness.name-feeling", "feelings-cove"],
      ["life-skills.self-care.wash-hands", "home-helpers"],
    ];
    for (const [skill, zone] of cases) {
      const lesson = makeLesson({
        key: `${skill}.demo`,
        kind: "activity",
        skill,
      });
      expect(primaryZoneOfLesson(lesson)).toBe(zone);
    }
  });

  it("scenario: lesson thuộc hai zone có đúng một zone chính (zone của skill đầu)", () => {
    const lesson = makeLesson({
      key: "arts.music.sing-along.clap-song",
      kind: "activity",
      skill: "arts.music.sing-along",
      players: { min: 1, max: 2 },
    });
    const zones = zonesForLesson(lesson);
    expect(zones).toEqual(["music-hall", "family-room"]);
    expect(primaryZoneOfLesson(lesson)).toBe("music-hall");
    expect(new Set(zones).size).toBe(zones.length);
  });

  it("lesson xuyên domain nhiều skill vẫn chỉ một zone chính", () => {
    const base = makeLesson({
      key: "physical.gross-motor.balance.walk-line",
      kind: "activity",
      skill: "physical.gross-motor.balance",
    });
    const multi = {
      ...base,
      skill_keys: [
        "physical.gross-motor.balance",
        "social-emotional.self-regulation.pause",
      ],
    };
    expect(zonesForLesson(multi)).toEqual(["playground", "feelings-cove"]);
    expect(primaryZoneOfLesson(multi)).toBe("playground");
  });

  it("loại trải nghiệm: story/challenge theo tag, còn lại theo kind", () => {
    const story = makeLesson({
      key: "language.storytelling.retell.story-walk",
      kind: "activity",
      skill: "language.storytelling.retell",
      tags: ["story"],
    });
    const challenge = makeLesson({
      key: "cognition.reasoning.compare.challenge-one",
      kind: "activity",
      skill: "cognition.reasoning.compare",
      tags: ["challenge"],
    });
    const studio = makeLesson({
      key: "arts.drawing-painting.scribble.free-draw",
      kind: "studio",
      skill: "arts.drawing-painting.scribble",
    });
    expect(experienceKindOf(story)).toBe("story");
    expect(experienceKindOf(challenge)).toBe("challenge");
    expect(experienceKindOf(studio)).toBe("studio");
  });
});

describe("zone mở theo mặc định", () => {
  it("mọi zone mở cho mọi hồ sơ tuổi", () => {
    for (const zone of ZONE_KEYS) {
      for (const profile of AGE_PROFILES) {
        expect(isZoneOpen(zone, profile)).toBe(true);
      }
    }
  });

  it("toddler thấy bản rút gọn; hồ sơ khác thấy đủ chín zone", () => {
    expect(visibleZones("toddler").map((z) => z.key)).toEqual([
      ...TODDLER_ZONE_KEYS,
    ]);
    expect(visibleZones("toddler").length).toBeLessThan(ZONES.length);
    for (const profile of AGE_PROFILES.filter((p) => p !== "toddler")) {
      expect(visibleZones(profile)).toHaveLength(9);
    }
  });
});
