import { AGE_PROFILE_TO_LEGACY_BAND } from "@mindkid/shared/age-bands";
import { describe, expect, it } from "vitest";
import { getTouchFloor, SLOT_GAP_PX } from "#src/layout/constants";
import {
  layoutForPlayers,
  MAX_PLAYERS,
  partitionPlayerZones,
  sessionTouchFloor,
  touchFloorOfProfile,
  touchFloorViolations,
  youngestProfile,
} from "#src/layout/player-zones";
import { resolveLayout } from "#src/layout/registry";
import type { ZoneRect } from "#src/layout/stage-zones";
import type { Slot } from "#src/layout/types";

const STAGE: ZoneRect = { x: 32, y: 100, w: 896, h: 300 };
const GRID = resolveLayout("grid");

function within(slot: Slot, zone: ZoneRect): boolean {
  return (
    slot.x - slot.hitW / 2 >= zone.x - 0.5 &&
    slot.x + slot.hitW / 2 <= zone.x + zone.w + 0.5 &&
    slot.y - slot.hitH / 2 >= zone.y - 0.5 &&
    slot.y + slot.hitH / 2 <= zone.y + zone.h + 0.5
  );
}

describe("sàn chạm theo hồ sơ tuổi (engine-kernel 3.2)", () => {
  it("toddler 120px, các hồ sơ khác theo bảng chung", () => {
    expect(touchFloorOfProfile("toddler")).toBe(120);
    expect(touchFloorOfProfile("young-preschool")).toBe(96);
    expect(touchFloorOfProfile("middle-preschool")).toBe(76);
    expect(touchFloorOfProfile("pre-k")).toBe(64);
  });

  it("phiên giữ sàn của hồ sơ nhỏ tuổi nhất", () => {
    expect(youngestProfile(["pre-k", "toddler"])).toBe("toddler");
    expect(sessionTouchFloor(["pre-k", "middle-preschool"])).toBe(76);
    expect(sessionTouchFloor(["pre-k", "toddler"])).toBe(120);
  });
});

describe("vùng theo người chơi", () => {
  it("1 người chơi: vùng là nguyên sân khấu", () => {
    const zones = partitionPlayerZones(STAGE, [
      { playerId: "p1", ageProfile: "pre-k" },
    ]);
    expect(zones).toHaveLength(1);
    expect(zones[0]?.rect).toEqual(STAGE);
  });

  it("2 người chơi: chia đôi theo cạnh dài, cách nhau SLOT_GAP_PX, phủ đúng sân khấu", () => {
    const [a, b] = partitionPlayerZones(STAGE, [
      { playerId: "p1", ageProfile: "pre-k" },
      { playerId: "p2", ageProfile: "toddler" },
    ]);
    if (!(a?.rect && b?.rect)) {
      throw new Error("thiếu vùng");
    }
    expect(a.rect.w).toBeCloseTo(b.rect.w);
    expect(a.rect.x).toBe(STAGE.x);
    expect(b.rect.x - (a.rect.x + a.rect.w)).toBeCloseTo(SLOT_GAP_PX);
    expect(b.rect.x + b.rect.w).toBeCloseTo(STAGE.x + STAGE.w);
    expect(a.rect.h).toBe(STAGE.h);
  });

  it("sân khấu dọc: chia trên/dưới", () => {
    const tall: ZoneRect = { x: 0, y: 0, w: 300, h: 700 };
    const [a, b] = partitionPlayerZones(tall, [
      { playerId: "p1", ageProfile: "pre-k" },
      { playerId: "p2", ageProfile: "pre-k" },
    ]);
    if (!(a?.rect && b?.rect)) {
      throw new Error("thiếu vùng");
    }
    expect(b.rect.y - (a.rect.y + a.rect.h)).toBeCloseTo(SLOT_GAP_PX);
    expect(a.rect.w).toBe(300);
  });

  it(`từ chối 0 hoặc > ${MAX_PLAYERS} người, trùng playerId, hai người thiếu stage`, () => {
    expect(() => partitionPlayerZones(STAGE, [])).toThrow();
    expect(() =>
      partitionPlayerZones(
        STAGE,
        ["a", "b", "c", "d", "e"].map((playerId) => ({
          playerId,
          ageProfile: "pre-k" as const,
        }))
      )
    ).toThrow();
    expect(() =>
      partitionPlayerZones(STAGE, [
        { playerId: "a", ageProfile: "pre-k" },
        { playerId: "a", ageProfile: "pre-k" },
      ])
    ).toThrow();
    expect(() =>
      partitionPlayerZones(undefined, [
        { playerId: "a", ageProfile: "pre-k" },
        { playerId: "b", ageProfile: "pre-k" },
      ])
    ).toThrow();
  });
});

describe("vùng cho 3 và 4 người chơi (engine-kernel 4.3)", () => {
  function overlap(a: ZoneRect, b: ZoneRect): boolean {
    return (
      a.x < b.x + b.w - 0.01 &&
      b.x < a.x + a.w - 0.01 &&
      a.y < b.y + b.h - 0.01 &&
      b.y < a.y + a.h - 0.01
    );
  }

  for (const count of [3, 4]) {
    it(`${count} người: vùng rời nhau, nằm trong sân khấu, đều nhau`, () => {
      const players = ["a", "b", "c", "d"].slice(0, count).map((playerId) => ({
        playerId,
        ageProfile: "pre-k" as const,
      }));
      const zones = partitionPlayerZones(STAGE, players);
      const rects = zones.map((z) => {
        if (!z.rect) {
          throw new Error("thiếu vùng");
        }
        return z.rect;
      });
      expect(rects).toHaveLength(count);
      for (const r of rects) {
        expect(r.x).toBeGreaterThanOrEqual(STAGE.x - 0.01);
        expect(r.y).toBeGreaterThanOrEqual(STAGE.y - 0.01);
        expect(r.x + r.w).toBeLessThanOrEqual(STAGE.x + STAGE.w + 0.01);
        expect(r.y + r.h).toBeLessThanOrEqual(STAGE.y + STAGE.h + 0.01);
        expect(r.w).toBeCloseTo(rects[0]?.w ?? 0);
        expect(r.h).toBeCloseTo(rects[0]?.h ?? 0);
      }
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          expect(overlap(rects[i] as ZoneRect, rects[j] as ZoneRect)).toBe(
            false
          );
        }
      }
    });
  }

  it("4 người trên máy tính bảng: mọi slot giữ sàn của hồ sơ nhỏ nhất", () => {
    const layouts = layoutForPlayers(
      GRID,
      { slotCount: 2 },
      ["a", "b", "c", "d"].map((playerId, i) => ({
        playerId,
        ageProfile: i === 0 ? ("toddler" as const) : ("pre-k" as const),
      })),
      { x: 0, y: 0, w: 960, h: 540 }
    );
    expect(layouts).toHaveLength(4);
    for (const layout of layouts) {
      expect(touchFloorViolations(layout.slots, 120)).toEqual([]);
      const rect = layout.zone.rect;
      if (!rect) {
        throw new Error("thiếu vùng");
      }
      for (const slot of layout.slots) {
        expect(within(slot, rect)).toBe(true);
      }
    }
  });

  it("vùng quá nhỏ cho sàn chạm thì từ chối, không để vùng chạm tràn sang người khác", () => {
    // 4 người trên sân khấu thấp: mỗi vùng ~440x142, sàn toddler 120 với 4 slot
    // một hàng thì vùng chạm nâng lên tràn ra ngoài vùng.
    expect(() =>
      layoutForPlayers(
        GRID,
        { slotCount: 4 },
        ["a", "b", "c", "d"].map((playerId) => ({
          playerId,
          ageProfile: "toddler" as const,
        })),
        STAGE
      )
    ).toThrow("quá nhỏ cho sàn chạm");
  });
});

describe("layoutForPlayers — 1 người chơi (parity với layout cũ)", () => {
  for (const profile of [
    "young-preschool",
    "middle-preschool",
    "pre-k",
  ] as const) {
    it(`${profile}: slot trùng khít layout cũ gọi trực tiếp (có stage)`, () => {
      const band = AGE_PROFILE_TO_LEGACY_BAND[profile];
      const legacy = GRID({ slotCount: 4, ageBand: band, stage: STAGE });
      const [only] = layoutForPlayers(
        GRID,
        { slotCount: 4 },
        [{ playerId: "p1", ageProfile: profile }],
        STAGE
      );
      expect(only?.slots).toEqual(legacy);
    });

    it(`${profile}: slot trùng khít layout cũ khi không có stage`, () => {
      const band = AGE_PROFILE_TO_LEGACY_BAND[profile];
      const legacy = GRID({ slotCount: 6, ageBand: band });
      const [only] = layoutForPlayers(GRID, { slotCount: 6 }, [
        { playerId: "p1", ageProfile: profile },
      ]);
      expect(only?.slots).toEqual(legacy);
    });
  }

  it("toddler (120px) nâng vùng chạm lên sàn riêng, chưa từng có ở band legacy", () => {
    expect(getTouchFloor("3-4")).toBe(96);
    const [only] = layoutForPlayers(
      GRID,
      { slotCount: 4 },
      [{ playerId: "p1", ageProfile: "toddler" }],
      STAGE
    );
    expect(only?.touchFloorLogicPx).toBe(120);
    expect(touchFloorViolations(only?.slots ?? [], 120)).toEqual([]);
    for (const slot of only?.slots ?? []) {
      expect(slot.hitW).toBeGreaterThanOrEqual(120);
      expect(slot.hitH).toBeGreaterThanOrEqual(120);
    }
  });
});

describe("layoutForPlayers — 2 người chơi", () => {
  it("mỗi người có slot trong vùng của mình, không chéo sang vùng người kia", () => {
    const layouts = layoutForPlayers(
      GRID,
      { slotCount: 4 },
      [
        { playerId: "p1", ageProfile: "pre-k" },
        { playerId: "p2", ageProfile: "pre-k" },
      ],
      STAGE
    );
    expect(layouts.map((l) => l.playerId)).toEqual(["p1", "p2"]);
    for (const layout of layouts) {
      expect(layout.slots).toHaveLength(4);
      const rect = layout.zone.rect;
      if (!rect) {
        throw new Error("thiếu vùng");
      }
      for (const slot of layout.slots) {
        expect(within(slot, rect)).toBe(true);
      }
    }
  });

  it("giữ vùng chạm tối thiểu theo hồ sơ nhỏ tuổi nhất cho CẢ HAI người", () => {
    const layouts = layoutForPlayers(
      GRID,
      { slotCount: 4 },
      [
        { playerId: "p1", ageProfile: "pre-k" },
        { playerId: "p2", ageProfile: "toddler" },
      ],
      STAGE
    );
    for (const layout of layouts) {
      expect(layout.touchFloorLogicPx).toBe(120);
      expect(touchFloorViolations(layout.slots, 120)).toEqual([]);
    }
  });

  it("sàn chạm quy theo cssPerLogic: canvas thu nhỏ thì cạnh logic lớn hơn", () => {
    const layouts = layoutForPlayers(
      GRID,
      { slotCount: 2, cssPerLogic: 0.5 },
      [
        { playerId: "p1", ageProfile: "pre-k" },
        { playerId: "p2", ageProfile: "middle-preschool" },
      ],
      STAGE
    );
    for (const layout of layouts) {
      expect(layout.touchFloorLogicPx).toBe(152);
      expect(touchFloorViolations(layout.slots, 152)).toEqual([]);
    }
  });
});
