import type { GameAction } from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import { SequencePrimitive } from "#src/primitives/sequence/sequence-primitive";
import { GT028_FIXTURES } from "#src/templates/GT-028/fixtures";
import { GT028Session } from "#src/templates/GT-028/session";
import type {
  GT028Content,
  GT028Difficulty,
} from "#src/templates/GT-028/template";
import { fuzzSameRun, type Rand } from "./parity-fuzz";
import { act, required } from "./parity-harness";
import { expectSameTimedRun, type TimedStep, tick } from "./parity-timed";

/**
 * Test tương đương 6.2 lát 4: `sequence/count` ≡ GT-028. Cùng chuỗi `GameAction` + bước thời gian
 * vào session legacy (đường `dispatch` thật, kể cả chặn khi `checkWinCondition`) và primitive,
 * so từng bước phán quyết + thắng + trạng thái (các vật đã chọn theo thứ tự chạm, tổng đang đếm,
 * nhận input), cả `allow_undo` true/false. KHÔNG phủ `toAction` (chạm -> vật), gợi ý, hoạt ảnh
 * ếch, telemetry, Montessori `exploreTracker`. `update` của legacy không có luật (chỉ hiệu ứng
 * và đồng hồ gợi ý): bước thời gian chỉ chứng minh thời gian không đổi gì quan sát được.
 */

const FUZZ = 80;

/** 2 bước x 6 vật = 12 >= 8; thêm ca bước 10 (target 30) và vật vừa đủ (target = vật x bước). */
const EXTRA: { content: GT028Content; difficulty: GT028Difficulty }[] = [
  {
    content: {
      prompt: "Đếm nhảy cóc 10",
      step: 10,
      target_total: 40,
      items: Array.from({ length: 4 }, (_, i) => ({
        item_id: `f${i}`,
        asset: { kind: "emoji", ref: "🌻" },
      })),
    },
    difficulty: {
      step: 10,
      item_count: 4,
      allow_undo: true,
      hint_after_ms: 8000,
      shuffle_items: false,
    },
  },
];

const CASES = [
  ...GT028_FIXTURES.map((fx, i) => ({ name: `fixture ${i}`, fx })),
  ...EXTRA.map((fx, i) => ({ name: `vừa đủ ${i}`, fx })),
];

function build(
  content: GT028Content,
  difficulty: GT028Difficulty,
  allowUndo: boolean
) {
  const legacy = new GT028Session(
    content,
    { ...difficulty, allow_undo: allowUndo },
    7
  );
  legacy.prepareRound("5-6");
  const primitive = new SequencePrimitive({
    variant: "count",
    step: content.step,
    items: content.items.map((i) => ({ id: i.item_id })),
    targetTotal: content.target_total,
    allowUndo,
  });
  const compareState = (where: string): void => {
    expect(
      required(primitive.count, "luật đếm").getSelectedIds(),
      `${where} vật đã chọn`
    ).toEqual(legacy.selectedItemIds);
    expect(primitive.count?.getCurrentCount(), `${where} tổng`).toBe(
      legacy.getCurrentCount()
    );
    expect(primitive.isAcceptingInput(), `${where} nhận input`).toBe(
      legacy.isAcceptingInput()
    );
    expect(primitive.isWon, `${where} thắng`).toBe(legacy.checkWinCondition());
  };
  return { legacy, primitive, compareState };
}

const tapItem = (id: GameAction["data"]) => act("tap_item", { item_id: id });
const selectItem = (id: GameAction["data"]) =>
  act("select_item", { item_id: id });
const submit = (type = "submit_count") => act(type, {});

describe("sequence/count ≡ GT-028", () => {
  for (const allowUndo of [true, false]) {
    const tag = `allow_undo=${allowUndo}`;
    for (const { name, fx } of CASES) {
      const ids = fx.content.items.map((i) => i.item_id);
      const need = fx.content.target_total / fx.content.step;

      it(`${name}: chạm đủ rồi nộp đúng, nộp thiếu/thừa, chạm lại, id lạ (${tag})`, () => {
        const { legacy, primitive, compareState } = build(
          fx.content,
          fx.difficulty,
          allowUndo
        );
        const first = required(ids[0], "vật 0");
        const script: TimedStep[] = [
          act("khong_biet", { item_id: first }),
          act("tap_item", {}),
          act("tap_item", null),
          act("tap_item", undefined),
          act("tap_item", { item_id: "" }),
          act("tap_item", { item_id: 7 }),
          act("tap_item", { item_id: "khong-co" }),
          act("select_item", { id: "khong-co" }),
          act("tap_item", { item_id: null, id: first }),
          act("tap_item", { item_id: 5, id: first }),
          act("tap_item", { item_id: undefined, id: ids[1] }),
          submit(),
          submit("submit"),
          tick(120),
          tapItem(first),
          tapItem(first),
          selectItem(first),
          submit("submit"),
          ...ids.slice(0, need - 1).map((id) => tapItem(id)),
          submit(),
          tick(-5),
          ...ids.slice(need - 1, need + 1).map((id) => selectItem(id)),
          submit(),
          tapItem(first),
          tick(2000),
          ...ids.map((id) => tapItem(id)),
          submit(),
          submit("submit"),
          tapItem(first),
        ];
        expectSameTimedRun(
          `count ${name}`,
          legacy,
          primitive,
          script,
          compareState
        );
      });

      it(`${name}: đi thẳng tới đích rồi mọi action sau đó bị bỏ qua (${tag})`, () => {
        const { legacy, primitive, compareState } = build(
          fx.content,
          fx.difficulty,
          allowUndo
        );
        const script: TimedStep[] = [
          ...ids.slice(0, need).map((id) => tapItem(id)),
          submit("submit"),
          tapItem(required(ids[0], "vật 0")),
          submit(),
          act("khong_biet", {}),
        ];
        expectSameTimedRun(
          `count thắng ${name}`,
          legacy,
          primitive,
          script,
          compareState
        );
        expect(primitive.isWon).toBe(true);
        expect(primitive.isAcceptingInput()).toBe(false);
      });

      it(`${name}: quá số vật cần rồi bớt đi (undo) và nộp (${tag})`, () => {
        const { legacy, primitive, compareState } = build(
          fx.content,
          fx.difficulty,
          allowUndo
        );
        const script: TimedStep[] = [
          ...ids.map((id) => tapItem(id)),
          submit(),
          ...ids.map((id) => tapItem(id)),
          submit(),
          ...ids.slice(0, need).map((id) => tapItem(id)),
          submit(),
        ];
        expectSameTimedRun(
          `count undo ${name}`,
          legacy,
          primitive,
          script,
          compareState
        );
      });

      it(`${name}: ngẫu nhiên tất định ${FUZZ} kịch bản (${tag})`, () => {
        const gen = (r: Rand): GameAction => {
          switch (r.int(8)) {
            case 0:
            case 1:
            case 2:
              return tapItem(r.pick(ids));
            case 3:
              return selectItem(r.pick(ids));
            case 4:
              return act("tap_item", { id: r.pick(ids) });
            case 5:
              return r.chance(0.5) ? submit() : submit("submit");
            case 6:
              return tapItem(r.pick(["khong-co", "", 3, null]));
            default:
              return r.pick([
                act("khong_biet", { item_id: "x" }),
                act("tap_item", null),
                act("submit_count", null),
              ]);
          }
        };
        fuzzSameRun(
          `count ${name} ${tag}`,
          FUZZ,
          () => build(fx.content, fx.difficulty, allowUndo),
          gen
        );
      });
    }
  }
});
