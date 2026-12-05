import type { GameAction } from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import {
  type PlaceParams,
  PlacePrimitive,
} from "#src/primitives/place/place-primitive";
import { GT007_FIXTURES } from "#src/templates/GT-007/fixtures";
import { GT007Session } from "#src/templates/GT-007/session";
import type {
  GT007Content,
  GT007Difficulty,
} from "#src/templates/GT-007/template";
import { act, expectSameRun, JUNK } from "./parity-harness";

function makeLcg(seed: number): () => number {
  let state = Math.abs(Math.trunc(seed)) % 0x1_00_00_00_00;
  return () => {
    state = (1_664_525 * state + 1_013_904_223) % 0x1_00_00_00_00;
    return state / 0x1_00_00_00_00;
  };
}

function toBondParams(content: GT007Content, allowRetry: boolean): PlaceParams {
  return {
    variant: "valued",
    allowRetry,
    valued: {
      rule: "bond",
      whole: content.whole.value,
      parts: content.parts.map((p) => ({
        id: p.id,
        value: p.value,
        isTarget: p.is_target,
      })),
      options: content.options.map((o) => ({
        id: o.id,
        value: o.value,
        isCorrect: o.is_correct,
      })),
    },
  };
}

function toCandyParams(
  content: GT007Content,
  allowRetry: boolean
): PlaceParams {
  return {
    variant: "valued",
    allowRetry,
    valued: {
      rule: "candy-split",
      whole: content.whole.value,
      trays: content.parts.map((p) => ({
        id: p.id,
        locked: !p.is_target,
        goal: p.value,
        initial: p.value,
      })),
    },
  };
}

function filledPartsFromPrimitive(
  primitive: PlacePrimitive,
  content: GT007Content
): Map<string, number> {
  const byId = new Map(content.options.map((o) => [o.id, o.value]));
  const result = new Map<string, number>();
  for (const [partId, optId] of primitive.getPlacements()) {
    const val = byId.get(optId);
    if (val !== undefined) {
      result.set(partId, val);
    }
  }
  return result;
}

const MULTI_TARGET_BOND: {
  readonly content: GT007Content;
  readonly difficulty: GT007Difficulty;
} = {
  content: {
    prompt: "Tách số 6 thành 1 và hai số nào?",
    whole: { id: "w6", value: 6, label: "6" },
    parts: [
      { id: "p1", value: 1, is_target: false, label: "1" },
      { id: "p2", value: 2, is_target: true, label: "?" },
      { id: "p3", value: 3, is_target: true, label: "?" },
    ],
    options: [
      { id: "o1", value: 1, is_correct: false },
      { id: "o2", value: 2, is_correct: true },
      { id: "o3", value: 3, is_correct: true },
      { id: "o4", value: 5, is_correct: false },
    ],
  },
  difficulty: {
    item_count: 6,
    part_count: 3,
    distractor_count: 2,
    hint_after_ms: 6000,
    allow_retry: true,
  },
};

describe("place/valued (bond) ≡ GT-007 nối số", () => {
  const bondFixtures = GT007_FIXTURES.filter(
    (f) => f.content.representation !== "discrete-object"
  );

  for (const [fx, fixture] of [...bondFixtures, MULTI_TARGET_BOND].entries()) {
    const build = (allowRetry: boolean) => {
      const legacy = new GT007Session(
        fixture.content,
        { ...fixture.difficulty, allow_retry: allowRetry },
        1
      );
      legacy.prepareRound("4-5");
      const primitive = new PlacePrimitive(
        toBondParams(fixture.content, allowRetry)
      );
      return { legacy, primitive };
    };

    const compareState =
      (legacy: GT007Session, primitive: PlacePrimitive) => (where: string) => {
        expect(
          legacy.checkWinCondition() || !legacy.isAcceptingInput(),
          `${where} đóng`
        ).toBe(primitive.isWon || primitive.isClosed);
        expect(
          filledPartsFromPrimitive(primitive, fixture.content),
          `${where} filledParts`
        ).toEqual(legacy.filledParts);
        expect(primitive.getProgress(), `${where} progress`).toBe(
          legacy.filledParts.size
        );
      };

    it(`fixture ${fx}: rác, sai lặp rồi đúng, reset`, () => {
      const { legacy, primitive } = build(true);
      const wrongOpt = fixture.content.options.find((o) => !o.is_correct);
      const targets = fixture.content.parts.filter((p) => p.is_target);
      const script: GameAction[] = [
        ...JUNK,
        act("fill_part", { option_id: "khong-co" }),
        act("fill_part", {}),
        act("tap_option", { option_id: wrongOpt?.id ?? "o1" }),
      ];
      if (wrongOpt) {
        script.push(act("fill_part", { option_id: wrongOpt.id }));
      }
      const correctOpts = fixture.content.options.filter((o) => o.is_correct);
      for (const [idx, target] of targets.entries()) {
        const opt = correctOpts[idx];
        if (opt) {
          script.push(
            act("fill_part", { option_id: opt.id, part_id: target.id })
          );
        }
      }
      // Sau khi thắng mọi thao tác đều bị bỏ qua
      script.push(act("fill_part", { option_id: correctOpts[0]?.id ?? "o1" }));

      expectSameRun(
        `GT-007 bond #${fx}`,
        legacy,
        primitive,
        script,
        compareState(legacy, primitive)
      );

      primitive.reset();
      expect(primitive.isWon).toBe(false);
      expect(primitive.isClosed).toBe(false);
      expect(primitive.getProgress()).toBe(0);
      expect(primitive.getPlacements().size).toBe(0);
    });

    it(`fixture ${fx}: allow_retry=false đóng màn ngay khi fill_part sai`, () => {
      const { legacy, primitive } = build(false);
      const wrongOpt = fixture.content.options.find((o) => !o.is_correct);
      const correctOpt = fixture.content.options.find((o) => o.is_correct);
      const script: GameAction[] = [];
      if (wrongOpt) {
        script.push(act("fill_part", { option_id: wrongOpt.id }));
      }
      if (correctOpt) {
        script.push(act("fill_part", { option_id: correctOpt.id }));
      }
      expectSameRun(
        `GT-007 bond no-retry #${fx}`,
        legacy,
        primitive,
        script,
        compareState(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
      expect(primitive.isWon).toBe(false);
    });

    it(`fixture ${fx}: fuzz LCG tất định khớp từng bước`, () => {
      for (const allowRetry of [true, false]) {
        const rand = makeLcg(202_607 + fx * 17 + (allowRetry ? 0 : 1));
        const { legacy, primitive } = build(allowRetry);
        const optIds = [
          ...fixture.content.options.map((o) => o.id),
          "khong-co",
          "",
        ];
        const partIds = [
          ...fixture.content.parts.map((p) => p.id),
          undefined,
          "la",
        ];
        const script: GameAction[] = [];
        for (let step = 0; step < 30; step++) {
          const type = rand() < 0.75 ? "fill_part" : "tap_option";
          const optionId = optIds[Math.floor(rand() * optIds.length)];
          const partId = partIds[Math.floor(rand() * partIds.length)];
          script.push(
            act(type, {
              option_id: optionId,
              ...(partId === undefined ? {} : { part_id: partId }),
            })
          );
        }
        expectSameRun(
          `GT-007 bond fuzz #${fx} retry=${String(allowRetry)}`,
          legacy,
          primitive,
          script,
          compareState(legacy, primitive)
        );
      }
    });
  }
});

describe("place/valued (candy-split) ≡ GT-007 chia kẹo", () => {
  const candyFixtures = GT007_FIXTURES.filter(
    (f) => f.content.representation === "discrete-object"
  );

  for (const [fx, fixture] of candyFixtures.entries()) {
    const build = (allowRetry: boolean) => {
      const legacy = new GT007Session(
        fixture.content,
        { ...fixture.difficulty, allow_retry: allowRetry },
        1
      );
      legacy.prepareRound("4-5");
      const primitive = new PlacePrimitive(
        toCandyParams(fixture.content, allowRetry)
      );
      return { legacy, primitive };
    };

    const compareState =
      (legacy: GT007Session, primitive: PlacePrimitive) => (where: string) => {
        expect(
          legacy.checkWinCondition() || !legacy.isAcceptingInput(),
          `${where} đóng`
        ).toBe(primitive.isWon || primitive.isClosed);
        const placements = primitive.getPlacements();
        let totalInTrays = 0;
        for (const [idx, part] of fixture.content.parts.entries()) {
          const count = Number(placements.get(part.id) ?? "0");
          totalInTrays += count;
          const legacyCount = Reflect.get(
            Reflect.get(legacy, "candy") as object,
            "countOf"
          ) as (i: number) => number;
          expect(count, `${where} tray[${idx}]`).toBe(
            legacyCount.call(Reflect.get(legacy, "candy"), idx)
          );
        }
        const candyObj = Reflect.get(legacy, "candy") as {
          readonly remaining: number;
        };
        expect(
          fixture.content.whole.value - totalInTrays,
          `${where} remaining`
        ).toBe(candyObj.remaining);
      };

    it(`fixture ${fx}: rác, noop, sai/khoá, thắng, reset`, () => {
      const { legacy, primitive } = build(true);
      const lockedIdx = fixture.content.parts.findIndex((p) => !p.is_target);
      const openIdx = fixture.content.parts.findIndex((p) => p.is_target);
      const script: GameAction[] = [
        ...JUNK,
        act("move_candy", {
          from: { kind: "plate" },
          to: { kind: "plate" },
        }),
        act("move_candy", {
          from: { kind: "tray", index: openIdx },
          to: { kind: "tray", index: openIdx },
        }),
      ];
      if (lockedIdx >= 0) {
        script.push(
          act("move_candy", {
            from: { kind: "plate" },
            to: { kind: "tray", index: lockedIdx },
          })
        );
      }
      // Chia hết kẹo vào các khay mở
      for (let i = 0; i < fixture.content.whole.value; i++) {
        const targetTray =
          lockedIdx >= 0 ? openIdx : i % fixture.content.parts.length;
        script.push(
          act("move_candy", {
            from: { kind: "plate" },
            to: { kind: "tray", index: targetTray },
          })
        );
      }
      // Sau khi thắng
      script.push(
        act("move_candy", {
          from: { kind: "tray", index: openIdx },
          to: { kind: "plate" },
        })
      );

      expectSameRun(
        `GT-007 candy #${fx}`,
        legacy,
        primitive,
        script,
        compareState(legacy, primitive)
      );

      primitive.reset();
      expect(primitive.isWon).toBe(false);
      expect(primitive.isClosed).toBe(false);
    });

    it(`fixture ${fx}: allow_retry=false đóng màn khi thao tác vào khay khoá hoặc để khay trống`, () => {
      const { legacy, primitive } = build(false);
      const lockedIdx = fixture.content.parts.findIndex((p) => !p.is_target);
      const script: GameAction[] = [];
      if (lockedIdx >= 0) {
        script.push(
          act("move_candy", {
            from: { kind: "plate" },
            to: { kind: "tray", index: lockedIdx },
          })
        );
      } else {
        // Free-split với whole=4, 2 khay: dồn hết 3 viên đầu vào tray 0 -> viên thứ 3 leavesEmptyTray!
        for (let i = 0; i < fixture.content.whole.value; i++) {
          script.push(
            act("move_candy", {
              from: { kind: "plate" },
              to: { kind: "tray", index: 0 },
            })
          );
        }
      }
      expectSameRun(
        `GT-007 candy no-retry #${fx}`,
        legacy,
        primitive,
        script,
        compareState(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
      expect(primitive.isWon).toBe(false);
    });

    it(`fixture ${fx}: fuzz LCG tất định khớp từng bước`, () => {
      for (const allowRetry of [true, false]) {
        const rand = makeLcg(99_007 + fx * 31 + (allowRetry ? 0 : 1));
        const { legacy, primitive } = build(allowRetry);
        const endpoints = [
          { kind: "plate" } as const,
          ...fixture.content.parts.map((_, index) => ({
            kind: "tray" as const,
            index,
          })),
        ];
        const script: GameAction[] = [];
        for (let step = 0; step < 40; step++) {
          const from = endpoints[Math.floor(rand() * endpoints.length)];
          const to = endpoints[Math.floor(rand() * endpoints.length)];
          script.push(act("move_candy", { from, to }));
        }
        expectSameRun(
          `GT-007 candy fuzz #${fx} retry=${String(allowRetry)}`,
          legacy,
          primitive,
          script,
          compareState(legacy, primitive)
        );
      }
    });
  }
});

describe("hợp đồng từ chối màn không thắng được (bond + candy-split)", () => {
  it("bond: từ chối id trùng, thiếu phần đích, không có tổ hợp thoả whole", () => {
    expect(
      () =>
        new PlacePrimitive({
          variant: "valued",
          valued: {
            rule: "bond",
            whole: 5,
            parts: [
              { id: "p1", value: 3, isTarget: false },
              { id: "p1", value: 2, isTarget: true },
            ],
            options: [
              { id: "o1", value: 2, isCorrect: true },
              { id: "o2", value: 1, isCorrect: false },
            ],
          },
        })
    ).toThrow();

    expect(
      () =>
        new PlacePrimitive({
          variant: "valued",
          valued: {
            rule: "bond",
            whole: 5,
            parts: [
              { id: "p1", value: 3, isTarget: false },
              { id: "p2", value: 2, isTarget: false },
            ],
            options: [
              { id: "o1", value: 2, isCorrect: true },
              { id: "o2", value: 1, isCorrect: false },
            ],
          },
        })
    ).toThrow();

    expect(
      () =>
        new PlacePrimitive({
          variant: "valued",
          valued: {
            rule: "bond",
            whole: 5,
            parts: [
              { id: "p1", value: 3, isTarget: false },
              { id: "p2", value: 2, isTarget: true },
            ],
            options: [
              { id: "o1", value: 1, isCorrect: false },
              { id: "o2", value: 4, isCorrect: false },
            ],
          },
        })
    ).toThrow();
  });

  it("candy-split: từ chối khay khoá vượt whole, mục tiêu không cộng bằng whole, free-split whole < số khay", () => {
    expect(
      () =>
        new PlacePrimitive({
          variant: "valued",
          valued: {
            rule: "candy-split",
            whole: 4,
            trays: [
              { id: "t1", locked: true, goal: 5, initial: 5 },
              { id: "t2", locked: false, goal: 0, initial: 0 },
            ],
          },
        })
    ).toThrow();

    expect(
      () =>
        new PlacePrimitive({
          variant: "valued",
          valued: {
            rule: "candy-split",
            whole: 5,
            trays: [
              { id: "t1", locked: true, goal: 2, initial: 2 },
              { id: "t2", locked: false, goal: 2, initial: 2 },
            ],
          },
        })
    ).toThrow();

    expect(
      () =>
        new PlacePrimitive({
          variant: "valued",
          valued: {
            rule: "candy-split",
            whole: 2,
            trays: [
              { id: "t1", locked: false, goal: 1, initial: 1 },
              { id: "t2", locked: false, goal: 1, initial: 1 },
              { id: "t3", locked: false, goal: 0, initial: 0 },
            ],
          },
        })
    ).toThrow();

    expect(
      () =>
        new PlacePrimitive({
          variant: "valued",
          valued: {
            rule: "candy-split",
            whole: 4,
            trays: [
              { id: "t1", locked: true, goal: 2, initial: 2 },
              { id: "t2", locked: true, goal: 2, initial: 2 },
            ],
          },
        })
    ).toThrow();
  });

  it("candy-split bỏ qua index khay ngoài biên hoặc không nguyên", () => {
    const p = new PlacePrimitive({
      variant: "valued",
      valued: {
        rule: "candy-split",
        whole: 4,
        trays: [
          { id: "t1", locked: false, goal: 2, initial: 0 },
          { id: "t2", locked: false, goal: 2, initial: 0 },
        ],
      },
    });
    expect(
      p.dispatch(
        act("move_candy", {
          from: { kind: "plate" },
          to: { kind: "tray", index: 99 },
        })
      ).feedback
    ).toBe("none");
    expect(
      p.dispatch(
        act("move_candy", {
          from: { kind: "plate" },
          to: { kind: "tray", index: -1 },
        })
      ).feedback
    ).toBe("none");
    expect(p.getProgress()).toBe(0);
  });
});
