import type { GameAction } from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import type { ConceptStep } from "#src/primitives/intro/concept-step-helpers";
import { IntroPrimitive } from "#src/primitives/intro/intro-primitive";
import { GT000_FIXTURES } from "#src/templates/GT-000/fixtures";
import { GT000Session } from "#src/templates/GT-000/session";
import type {
  GT000Content,
  GT000Difficulty,
  GT000Step,
} from "#src/templates/GT-000/template";
import { fuzzSameRun, type Rand } from "./parity-fuzz";
import { act, JUNK, required } from "./parity-harness";
import { expectSameTimedRun, type TimedStep, tick } from "./parity-timed";

/**
 * Test tương đương PHẦN LUẬT BƯỚC của `intro` ≡ GT-000 (6.2 lát 3). Chạy trong Node nên không có
 * `Audio`: giọng đọc rơi xuống nhánh dự phòng và `onEnd` chạy ngay, do đó input không bao giờ
 * bị khoá chờ giọng. Vì vậy test KHÔNG chứng minh tương đương trọn vẹn, và GT-000 giữ
 * `hasEquivalentTest=false` (xem `legacy-map.ts`): chưa phủ khoá input theo giọng
 * (`stepPromptPending`), `toAction` chỉ sinh action khi thẻ đã đọc xong (`cardHeard`), phân
 * đoạn/mốc/tiếp tục bài dở, render, telemetry.
 */

const FUZZ = 120;
const fixture = required(GT000_FIXTURES[0], "fixture GT-000");

const present = (id: string): GT000Step => ({
  action: "present",
  target_asset_id: id,
});
const echo = (id: string, repeat: number): GT000Step => ({
  action: "echo",
  target_asset_id: id,
  repeat_count: repeat,
});
const recognise = (id: string, others: string[]): GT000Step => ({
  action: "recognise",
  target_asset_id: id,
  distractor_asset_ids: others,
});
const link = (source: string, target: string): GT000Step => ({
  action: "link",
  source_asset_id: source,
  target_asset_id: target,
});
const recall = (id: string, options: string[]): GT000Step => ({
  action: "recall",
  target_asset_id: id,
  option_asset_ids: options,
});

function toPrimitiveStep(step: GT000Step): ConceptStep {
  switch (step.action) {
    case "present":
      return { action: "present", targetId: step.target_asset_id };
    case "echo":
      return {
        action: "echo",
        targetId: step.target_asset_id,
        repeatCount: step.repeat_count,
      };
    case "recognise":
      return {
        action: "recognise",
        targetId: step.target_asset_id,
        distractorIds: step.distractor_asset_ids,
      };
    case "link":
      return {
        action: "link",
        sourceId: step.source_asset_id,
        targetId: step.target_asset_id,
      };
    case "recall":
      return {
        action: "recall",
        targetId: step.target_asset_id,
        optionIds: step.option_asset_ids,
      };
    default:
      return step satisfies never;
  }
}

function buildIntro(
  steps: readonly GT000Step[],
  requiresReintro: boolean,
  difficulty: GT000Difficulty = fixture.difficulty
) {
  const content: GT000Content = {
    ...fixture.content,
    steps: [...steps],
    segments: undefined,
    requires_reintro: requiresReintro,
  };
  const legacy = new GT000Session(content, difficulty, 0);
  legacy.prepareRound("3-4");
  const primitive = new IntroPrimitive({
    variant: "concept",
    steps: steps.map(toPrimitiveStep),
    requiresReintro,
  });
  const compareState = (where: string): void => {
    const rules = primitive.steps;
    expect(rules.stepIndex, `${where} bước`).toBe(legacy.currentStepIndex);
    expect(rules.exploredCount, `${where} nghe lại thẻ`).toBe(
      legacy.exploredCount
    );
    expect(rules.deferredIds, `${where} vật bị hoãn`).toEqual(
      legacy.deferredAssetIds
    );
    for (const id of ["num_1", "num_2", "num_3"]) {
      expect(rules.missCount(id), `${where} lỗi ${id}`).toBe(
        legacy.missCounts.get(id) ?? 0
      );
    }
    expect(
      rules.recallAnswers.map((r) => ({
        asset_id: r.assetId,
        correct: r.correct,
      })),
      `${where} trả lời recall`
    ).toEqual(legacy.recallAnswers);
    expect(primitive.isAcceptingInput(), `${where} nhận input`).toBe(
      legacy.isAcceptingInput()
    );
  };
  return { legacy, primitive, compareState };
}

const intent = (value: GameAction["data"]): GameAction =>
  act("commit", { intent: value });
const pickAsset = (id: GameAction["data"]): GameAction =>
  act("tap_item", { item_id: id, asset_id: id });
const linkAction = (source: GameAction["data"], target: GameAction["data"]) =>
  act("tap_item", { source_id: source, target_id: target });

const MIXED: GT000Step[] = [
  present("num_1"),
  echo("num_2", 2),
  recognise("num_1", ["num_2", "num_3"]),
  link("num_1", "num_2"),
  present("num_3"),
  recall("num_3", ["num_3", "num_1", "num_2"]),
];

describe("intro/concept ≡ GT-000 (phần luật bước, không giọng đọc)", () => {
  it("đúng fixture: đi hết chuỗi present, echo, recognise, recall", () => {
    const { legacy, primitive, compareState } = buildIntro(
      required(fixture.content.steps, "steps của fixture"),
      false
    );
    const script: TimedStep[] = [
      ...JUNK,
      intent("prev"),
      intent("replay"),
      intent("replay"),
      intent("advance"),
      pickAsset("num_9"),
      act("tap_item", { x: 1 }),
      intent("advance"),
      tick(100),
      pickAsset("num_1"),
      intent("advance"),
      intent("replay"),
      intent("replay"),
      intent("advance"),
      pickAsset("num_2"),
      pickAsset("num_1"),
      pickAsset("num_2"),
      pickAsset("num_1"),
    ];
    expectSameTimedRun("fixture", legacy, primitive, script, compareState);
  });

  it("echo: nghe lại tối đa repeat_count lần rồi bị bỏ qua, replay ở bước khác loại", () => {
    const { legacy, primitive, compareState } = buildIntro(MIXED, false);
    const script: TimedStep[] = [
      intent("replay"),
      intent("replay"),
      intent("replay"),
      intent("advance"),
      intent("replay"),
      intent("advance"),
      intent("replay"),
      pickAsset("num_1"),
      intent("prev"),
      intent("prev"),
      intent("prev"),
      intent("prev"),
      intent("advance"),
      intent("advance"),
      intent("replay"),
      intent("replay"),
      intent("replay"),
    ];
    expectSameTimedRun("echo", legacy, primitive, script, compareState);
    expect(primitive.steps.replayCount(1)).toBeLessThanOrEqual(2);
  });

  it("recognise: chọn sai nhiều lần, requires_reintro hoãn vật sau lần sai thứ ba", () => {
    for (const reintro of [false, true]) {
      const { legacy, primitive, compareState } = buildIntro(MIXED, reintro);
      const script: TimedStep[] = [
        intent("advance"),
        intent("advance"),
        pickAsset("num_2"),
        pickAsset(""),
        act("tap_item", { item_id: 5 }),
        act("tap_item", { asset_id: "num_3" }),
        pickAsset("num_1"),
        pickAsset("num_1"),
        linkAction("num_1", "num_3"),
        linkAction("num_2", "num_1"),
        linkAction(1, 2),
        linkAction("num_1", "num_2"),
        intent("advance"),
        pickAsset("num_3"),
      ];
      expectSameTimedRun(
        `reintro=${reintro}`,
        legacy,
        primitive,
        script,
        compareState
      );
    }
  });

  it("recognise: item_id số (đường chấm lỏng) khác đường kiểm tra chặt của validate", () => {
    const { legacy, primitive, compareState } = buildIntro(
      [
        present("num_1"),
        recognise("num_1", ["num_2"]),
        recall("num_1", ["num_1", "num_2"]),
      ],
      true
    );
    expectSameTimedRun(
      "item_id số",
      legacy,
      primitive,
      [
        intent("advance"),
        act("tap_item", { item_id: 1 }),
        act("tap_item", { item_id: true, asset_id: "num_1" }),
        act("tap_item", { item_id: "num_2" }),
        act("tap_item", { item_id: "num_2" }),
        act("tap_item", { item_id: "num_2" }),
        act("tap_item", { item_id: "num_1" }),
      ],
      compareState
    );
  });

  it("recall: trả lời sai chỉ tiến sau một nhịp tick, input đóng trong lúc chờ", () => {
    const { legacy, primitive, compareState } = buildIntro(
      [present("num_1"), recall("num_1", ["num_1", "num_2"]), present("num_2")],
      false
    );
    const script: TimedStep[] = [
      intent("advance"),
      pickAsset("num_2"),
      pickAsset("num_1"),
      intent("advance"),
      tick(0),
      intent("advance"),
      intent("prev"),
    ];
    expectSameTimedRun("recall sai", legacy, primitive, script, compareState);
    expect(primitive.isWon).toBe(true);

    const second = buildIntro(
      [present("num_1"), recall("num_1", ["num_1", "num_2"]), present("num_2")],
      false
    );
    expectSameTimedRun(
      "recall sai, tick âm",
      second.legacy,
      second.primitive,
      [intent("advance"), pickAsset("num_2"), tick(-100), intent("advance")],
      second.compareState
    );
    // tick âm vẫn xả bước chờ (legacy không kiểm tra dấu): hết chuỗi 3 bước.
    expect(second.primitive.steps.stepIndex).toBe(3);
  });

  it("thắng ở bước cuối, mọi action sau đó bị bỏ qua", () => {
    const { legacy, primitive, compareState } = buildIntro(
      [present("num_1"), present("num_2")],
      false
    );
    expectSameTimedRun(
      "thắng",
      legacy,
      primitive,
      [
        intent("advance"),
        pickAsset("num_1"),
        intent("prev"),
        intent("advance"),
      ],
      compareState
    );
    expect(primitive.isWon).toBe(true);
  });

  it("storybook (chỉ các trang present) chạy như GT-000 toàn bước present", () => {
    const pages = [present("num_1"), present("num_2"), present("num_3")];
    const legacyPair = buildIntro(pages, false);
    const primitive = new IntroPrimitive({
      variant: "storybook",
      pages: [{ id: "num_1" }, { id: "num_2" }, { id: "num_3" }],
    });
    const script: TimedStep[] = [
      ...JUNK,
      intent("prev"),
      intent("replay"),
      pickAsset("x"),
      intent("prev"),
      intent("advance"),
      intent("replay"),
      intent("prev"),
      intent("advance"),
      act("tap_item", {}),
      intent("advance"),
      intent("advance"),
    ];
    expectSameTimedRun(
      "storybook",
      legacyPair.legacy,
      primitive,
      script,
      (where) => {
        expect(primitive.steps.stepIndex, where).toBe(
          legacyPair.legacy.currentStepIndex
        );
        expect(primitive.steps.exploredCount, where).toBe(
          legacyPair.legacy.exploredCount
        );
      }
    );
    expect(primitive.isWon).toBe(true);
  });

  it("ngẫu nhiên tất định: chuỗi hỗn hợp × requires_reintro", () => {
    for (const reintro of [false, true]) {
      for (const steps of [MIXED, required(fixture.content.steps, "steps")]) {
        const gen = (r: Rand): GameAction => {
          const asset = r.pick(["num_1", "num_2", "num_3", "num_9", ""]);
          switch (r.int(9)) {
            case 0:
              return intent(
                r.pick(["advance", "advance", "prev", "replay", "x", 3])
              );
            case 1:
            case 2:
            case 3:
              return pickAsset(asset);
            case 4:
              return act(
                "tap_item",
                r.pick([
                  { item_id: asset },
                  { asset_id: asset },
                  { item_id: 7 },
                ])
              );
            case 5:
            case 6:
              return linkAction(
                r.pick(["num_1", "num_2", "num_3", 1]),
                r.pick(["num_1", "num_2", "num_3", ""])
              );
            case 7:
              return intent("advance");
            default:
              return r.pick(JUNK);
          }
        };
        fuzzSameRun(
          `intro retention=${reintro}`,
          FUZZ,
          () => buildIntro(steps, reintro),
          gen
        );
      }
    }
  });
});
