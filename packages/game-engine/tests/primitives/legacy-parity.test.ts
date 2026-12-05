import type { GameAction } from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import {
  type PlaceParams,
  PlacePrimitive,
} from "#src/primitives/place/place-primitive";
import {
  type SelectParams,
  SelectPrimitive,
} from "#src/primitives/select/select-primitive";
import { GT001_FIXTURES } from "#src/templates/GT-001/fixtures";
import { GT001Session } from "#src/templates/GT-001/session";
import { GT002_FIXTURES } from "#src/templates/GT-002/fixtures";
import { GT002Session } from "#src/templates/GT-002/session";
import type { GT002Content } from "#src/templates/GT-002/template";
import { GT003_FIXTURES } from "#src/templates/GT-003/fixtures";
import { GT003Session } from "#src/templates/GT-003/session";
import { GT004_FIXTURES } from "#src/templates/GT-004/fixtures";
import { GT004Session } from "#src/templates/GT-004/session";
import { GT008_FIXTURES } from "#src/templates/GT-008/fixtures";
import { GT008Session } from "#src/templates/GT-008/session";
import { GT022_FIXTURES } from "#src/templates/GT-022/fixtures";
import { GT022Session } from "#src/templates/GT-022/session";
import { act, expectSameRun, JUNK, required } from "./parity-harness";

/**
 * Test tương đương (engine-kernel 6.1): cùng chuỗi `GameAction` đưa vào session
 * legacy và primitive mới phải ra cùng phán quyết (`valid`, `feedback`) và cùng
 * trạng thái thắng ở MỌI bước. Phạm vi: luật chọn/đặt (bước 2-3 của pipeline).
 * KHÔNG phủ render, gợi ý, telemetry, layout — nên chưa đủ để gỡ template.
 */

describe("select/single ≡ GT-001", () => {
  for (const [fx, fixture] of GT001_FIXTURES.entries()) {
    const ids = fixture.content.options.map((o) => o.item_id);
    const correct = fixture.content.options.filter((o) => o.is_correct);
    if (correct.length !== 1) {
      continue;
    }
    const wrong = ids.filter((id) => id !== correct[0]?.item_id);
    const params: SelectParams = {
      variant: "single",
      options: fixture.content.options.map((o) => ({
        id: o.item_id,
        isCorrect: o.is_correct,
      })),
    };
    const build = () => {
      const legacy = new GT001Session(fixture.content, fixture.difficulty, 1);
      legacy.prepareRound("4-5");
      return { legacy, primitive: new SelectPrimitive(params) };
    };
    const pick = (id: string): GameAction =>
      act("select_item", { item_id: id });

    it(`fixture ${fx}: đúng ngay`, () => {
      const { legacy, primitive } = build();
      expectSameRun("đúng ngay", legacy, primitive, [
        ...JUNK,
        pick(required(correct[0], "đáp án").item_id),
        pick(ids[0] ?? ""),
      ]);
      expect(primitive.isWon).toBe(true);
    });

    it(`fixture ${fx}: sai nhiều lần rồi đúng, lặp lại vật sai`, () => {
      const { legacy, primitive } = build();
      const script = [
        ...wrong.flatMap((id) => [pick(id), pick(id)]),
        pick(required(correct[0], "đáp án").item_id),
        ...wrong.map(pick),
      ];
      expectSameRun("sai rồi đúng", legacy, primitive, script);
      expect(primitive.isWon).toBe(true);
      expect(primitive.wrongAttempts).toBe(wrong.length * 2);
    });
  }
});

describe("select/multi-confirm ≡ GT-002", () => {
  const fixtures: readonly { content: GT002Content; allowRetry: boolean }[] = [
    ...GT002_FIXTURES.map((f) => ({ content: f.content, allowRetry: true })),
  ];
  const base = required(GT002_FIXTURES[0], "fixture GT-002");
  const exactCount: GT002Content = {
    ...base.content,
    selection_mode: "exact_count",
    required_select_count: 1,
  };
  const cases = [...fixtures, { content: exactCount, allowRetry: true }];

  for (const [fx, fixture] of cases.entries()) {
    const items = fixture.content.items;
    const correct = items.filter((i) => i.is_correct).map((i) => i.item_id);
    const wrong = items.filter((i) => !i.is_correct).map((i) => i.item_id);
    const exact = fixture.content.selection_mode === "exact_count";
    const params: SelectParams = {
      variant: "multi-confirm",
      options: items.map((i) => ({ id: i.item_id, isCorrect: i.is_correct })),
      selectionRule: exact ? "exact_count" : "all_matching",
      requiredSelectCount: exact
        ? (fixture.content.required_select_count ?? correct.length)
        : undefined,
    };
    const build = () => {
      const legacy = new GT002Session(
        fixture.content,
        { ...base.difficulty, allow_retry: fixture.allowRetry },
        1
      );
      legacy.prepareRound("4-5");
      return { legacy, primitive: new SelectPrimitive(params) };
    };
    const toggle = (id: string): GameAction =>
      act("toggle_item", { item_id: id });
    const submit = act("submit_selection", {});

    it(`case ${fx}: chọn đủ đáp án rồi nộp`, () => {
      const { legacy, primitive } = build();
      expectSameRun("đủ rồi nộp", legacy, primitive, [
        ...JUNK,
        submit,
        ...correct.map(toggle),
        submit,
        toggle(correct[0] ?? ""),
      ]);
      expect(primitive.isWon).toBe(legacy.checkWinCondition());
    });

    it(`case ${fx}: nộp sớm, chọn nhầm, bỏ chọn, nộp lại`, () => {
      const { legacy, primitive } = build();
      expectSameRun("nhầm rồi sửa", legacy, primitive, [
        submit,
        ...wrong.map(toggle),
        submit,
        ...wrong.map(toggle),
        toggle(correct[0] ?? ""),
        submit,
        ...correct.slice(1).map(toggle),
        submit,
      ]);
    });

    it(`case ${fx}: bật rồi tắt cùng vật`, () => {
      const { legacy, primitive } = build();
      const id = correct[0] ?? "";
      expectSameRun("bật tắt", legacy, primitive, [
        toggle(id),
        toggle(id),
        submit,
        toggle(id),
        toggle(id),
        toggle(id),
        submit,
      ]);
    });
  }
});

describe("select/scene ≡ GT-022", () => {
  for (const [fx, fixture] of GT022_FIXTURES.entries()) {
    const objects = fixture.content.scene_objects;
    const targets = objects.filter((o) => o.is_target).map((o) => o.id);
    const others = objects.filter((o) => !o.is_target).map((o) => o.id);
    const hidden = objects.filter((o) => o.is_hidden).map((o) => o.id);
    const visible = objects.filter((o) => !o.is_hidden).map((o) => o.id);
    const params: SelectParams = {
      variant: "scene",
      options: objects.map((o) => ({
        id: o.id,
        isCorrect: o.is_target,
        hidden: o.is_hidden,
      })),
    };
    const tap = (id: string): GameAction => act("tap_object", { item_id: id });
    const reveal = (id: string): GameAction =>
      act("reveal_object", { item_id: id });
    const build = () => {
      const legacy = new GT022Session(fixture.content, fixture.difficulty, 1);
      legacy.prepareRound("4-5");
      return { legacy, primitive: new SelectPrimitive(params) };
    };

    it(`fixture ${fx}: tìm hết mục tiêu, chạm lặp, chạm sai xen kẽ`, () => {
      const { legacy, primitive } = build();
      expectSameRun("cảnh", legacy, primitive, [
        ...JUNK,
        ...others.map(tap),
        ...targets.flatMap((id) => [tap(id), tap(id)]),
        ...others.map(tap),
      ]);
      expect(primitive.isWon).toBe(true);
    });

    it(`fixture ${fx}: lộ vật ẩn (reveal_object), lộ lặp, lộ vật không ẩn`, () => {
      const { legacy, primitive } = build();
      expectSameRun("lộ vật ẩn", legacy, primitive, [
        reveal("khong-co"),
        act("reveal_object", {}),
        ...visible.slice(0, 1).map(reveal),
        ...hidden.flatMap((id) => [reveal(id), reveal(id)]),
        ...targets.map(tap),
        ...hidden.map(reveal),
      ]);
      expect(primitive.isWon).toBe(true);
    });
  }
});

describe("place/single-target ≡ GT-003", () => {
  for (const [fx, fixture] of GT003_FIXTURES.entries()) {
    const containerId = fixture.content.container.container_id;
    const items = fixture.content.items;
    const params: PlaceParams = {
      variant: "single-target",
      targets: [containerId],
      items: items.map((i) => ({
        id: i.item_id,
        targetId: containerId,
        isCorrect: i.is_correct,
      })),
    };
    const build = () => {
      const legacy = new GT003Session(fixture.content, fixture.difficulty, 1);
      legacy.prepareRound("4-5");
      return { legacy, primitive: new PlacePrimitive(params) };
    };
    const drop = (id: string, to = containerId): GameAction =>
      act("drop_item", { item_id: id, container_id: to });

    it(`fixture ${fx}: thả đủ vật đúng, vật nhiễu, đích lạ, thả lặp`, () => {
      const { legacy, primitive } = build();
      const wrong = items.filter((i) => !i.is_correct).map((i) => i.item_id);
      const right = items.filter((i) => i.is_correct).map((i) => i.item_id);
      expectSameRun("thả", legacy, primitive, [
        act("khong_biet", { item_id: "x" }),
        act("drop_item", {}),
        drop(right[0] ?? "", "khong-co"),
        drop("khong-co"),
        ...wrong.map((id) => drop(id)),
        ...right.flatMap((id) => [drop(id), drop(id)]),
        drop(right[0] ?? ""),
      ]);
      expect(primitive.isWon).toBe(true);
    });

    it(`fixture ${fx}: tap_tap_item cùng luật`, () => {
      const { legacy, primitive } = build();
      const right = items.filter((i) => i.is_correct).map((i) => i.item_id);
      expectSameRun(
        "tap-tap",
        legacy,
        primitive,
        right.map((id) =>
          act("tap_tap_item", { item_id: id, container_id: containerId })
        )
      );
    });
  }
});

describe("place/groups ≡ GT-004", () => {
  for (const [fx, fixture] of GT004_FIXTURES.entries()) {
    const groups = fixture.content.groups.map((g) => g.group_id);
    const items = fixture.content.items;
    const params: PlaceParams = {
      variant: "groups",
      targets: groups,
      items: items.map((i) => ({
        id: i.item_id,
        targetId: i.correct_group_id,
      })),
    };
    const build = () => {
      const legacy = new GT004Session(fixture.content, fixture.difficulty, 1);
      legacy.prepareRound("4-5");
      return { legacy, primitive: new PlacePrimitive(params) };
    };
    const sort = (id: string, group: string): GameAction =>
      act("sort_item", { item_id: id, group_id: group });

    it(`fixture ${fx}: nhóm sai rồi đúng, vật đã đặt thả lại`, () => {
      const { legacy, primitive } = build();
      const wrongGroup = (g: string) => groups.find((x) => x !== g) ?? g;
      expectSameRun("nhóm", legacy, primitive, [
        act("khong_biet", { item_id: "x" }),
        sort("khong-co", groups[0] ?? ""),
        sort(items[0]?.item_id ?? "", "khong-co"),
        ...items.map((i) => sort(i.item_id, wrongGroup(i.correct_group_id))),
        ...items.flatMap((i) => [
          sort(i.item_id, i.correct_group_id),
          sort(i.item_id, i.correct_group_id),
          sort(i.item_id, wrongGroup(i.correct_group_id)),
        ]),
      ]);
      expect(primitive.isWon).toBe(true);
    });
  }
});

describe("place/slot ≡ GT-008", () => {
  for (const [fx, fixture] of GT008_FIXTURES.entries()) {
    const slots = fixture.content.slots;
    const params: PlaceParams = {
      variant: "slot",
      targets: slots.map((s) => s.slot_id),
      items: slots.map((s) => ({
        id: s.expected_item_id,
        targetId: s.slot_id,
      })),
    };
    const build = () => {
      const legacy = new GT008Session(fixture.content, fixture.difficulty, 1);
      legacy.prepareRound("4-5");
      return { legacy, primitive: new PlacePrimitive(params) };
    };
    const place = (id: string, slot: string): GameAction =>
      act("place_item", { item_id: id, slot_id: slot });

    it(`fixture ${fx}: ô sai, thiếu payload, ô đã đầy, đủ ô`, () => {
      const { legacy, primitive } = build();
      const first = required(slots[0], "ô đầu");
      const second = slots[1] ?? first;
      expectSameRun("ô", legacy, primitive, [
        act("revert_item", { item_id: first.expected_item_id }),
        act("khong_biet", {}),
        act("place_item", {}),
        act("place_item", { item_id: first.expected_item_id }),
        place(second.expected_item_id, first.slot_id),
        place(first.expected_item_id, "khong-co"),
        ...slots.flatMap((s) => [
          place(s.expected_item_id, s.slot_id),
          place(s.expected_item_id, s.slot_id),
          act("drop_to_slot", {
            item_id: s.expected_item_id,
            slot_id: s.slot_id,
          }),
        ]),
      ]);
      expect(primitive.isWon).toBe(true);
    });

    it(`fixture ${fx}: gỡ vật khỏi ô (revert_item) rồi đặt lại`, () => {
      const { legacy, primitive } = build();
      const first = required(slots[0], "ô đầu");
      const revert = (slot: string): GameAction =>
        act("revert_item", { slot_id: slot });
      expectSameRun("gỡ ô", legacy, primitive, [
        place(first.expected_item_id, first.slot_id),
        revert(first.slot_id),
        revert(first.slot_id),
        revert("khong-co"),
        act("revert_item", {}),
        place(first.expected_item_id, first.slot_id),
        ...slots.slice(1).map((s) => place(s.expected_item_id, s.slot_id)),
        revert(first.slot_id),
      ]);
      expect(primitive.isWon).toBe(true);
    });
  }
});

/**
 * `allow_retry=false`: một lần sai đóng màn. So phán quyết TỪNG BƯỚC qua `dispatch`
 * thật của legacy (đã đóng -> `ACTION_IGNORED`), không chỉ trạng thái cuối.
 */
describe("allow_retry=false ≡ legacy (phán quyết từng bước)", () => {
  it("select/single ≡ GT-001", () => {
    const fixture = required(GT001_FIXTURES[0], "fixture GT-001");
    const options = fixture.content.options;
    const right = required(
      options.find((o) => o.is_correct),
      "đáp án"
    ).item_id;
    const wrong = required(
      options.find((o) => !o.is_correct),
      "lựa chọn sai"
    ).item_id;
    const legacy = new GT001Session(
      fixture.content,
      { ...fixture.difficulty, allow_retry: false },
      1
    );
    legacy.prepareRound("4-5");
    const primitive = new SelectPrimitive({
      variant: "single",
      allowRetry: false,
      options: options.map((o) => ({ id: o.item_id, isCorrect: o.is_correct })),
    });
    const pick = (id: string): GameAction =>
      act("select_item", { item_id: id });
    expectSameRun("GT-001", legacy, primitive, [
      pick(wrong),
      pick(right),
      pick(wrong),
    ]);
    expect(primitive.isClosed).toBe(true);
    expect(primitive.isWon).toBe(false);
  });

  it("select/multi-confirm ≡ GT-002", () => {
    const fixture = required(GT002_FIXTURES[0], "fixture GT-002");
    const items = fixture.content.items;
    const legacy = new GT002Session(
      fixture.content,
      { ...fixture.difficulty, allow_retry: false },
      1
    );
    legacy.prepareRound("4-5");
    const primitive = new SelectPrimitive({
      variant: "multi-confirm",
      allowRetry: false,
      options: items.map((i) => ({ id: i.item_id, isCorrect: i.is_correct })),
    });
    const toggle = (id: string): GameAction =>
      act("toggle_item", { item_id: id });
    const submit = act("submit_selection", {});
    expectSameRun("GT-002", legacy, primitive, [
      toggle(
        required(
          items.find((i) => !i.is_correct),
          "vật sai"
        ).item_id
      ),
      submit,
      ...items.filter((i) => i.is_correct).map((i) => toggle(i.item_id)),
      submit,
    ]);
    expect(primitive.isWon).toBe(false);
  });

  it("select/scene ≡ GT-022", () => {
    const fixture = required(GT022_FIXTURES[0], "fixture GT-022");
    const objects = fixture.content.scene_objects;
    const legacy = new GT022Session(
      fixture.content,
      { ...fixture.difficulty, allow_retry: false },
      1
    );
    legacy.prepareRound("4-5");
    const primitive = new SelectPrimitive({
      variant: "scene",
      allowRetry: false,
      options: objects.map((o) => ({
        id: o.id,
        isCorrect: o.is_target,
        hidden: o.is_hidden,
      })),
    });
    const tap = (id: string): GameAction => act("tap_object", { item_id: id });
    expectSameRun("GT-022", legacy, primitive, [
      tap(
        required(
          objects.find((o) => !o.is_target),
          "vật nhiễu"
        ).id
      ),
      ...objects.filter((o) => o.is_target).map((o) => tap(o.id)),
    ]);
    expect(primitive.isWon).toBe(false);
  });

  it("place/single-target ≡ GT-003", () => {
    const fixture = required(
      GT003_FIXTURES.find((f) => f.content.items.some((i) => !i.is_correct)),
      "fixture GT-003 có vật nhiễu"
    );
    const container = fixture.content.container.container_id;
    const items = fixture.content.items;
    const legacy = new GT003Session(
      fixture.content,
      { ...fixture.difficulty, allow_retry: false },
      1
    );
    legacy.prepareRound("4-5");
    const primitive = new PlacePrimitive({
      variant: "single-target",
      targets: [container],
      allowRetry: false,
      items: items.map((i) => ({
        id: i.item_id,
        targetId: container,
        isCorrect: i.is_correct,
      })),
    });
    const drop = (id: string): GameAction =>
      act("drop_item", { item_id: id, container_id: container });
    expectSameRun("GT-003", legacy, primitive, [
      drop(
        required(
          items.find((i) => !i.is_correct),
          "vật nhiễu"
        ).item_id
      ),
      ...items.filter((i) => i.is_correct).map((i) => drop(i.item_id)),
    ]);
    expect(primitive.isWon).toBe(false);
  });

  it("place/groups ≡ GT-004", () => {
    const fixture = required(GT004_FIXTURES[0], "fixture GT-004");
    const groups = fixture.content.groups.map((g) => g.group_id);
    const items = fixture.content.items;
    const legacy = new GT004Session(
      fixture.content,
      { ...fixture.difficulty, allow_retry: false },
      1
    );
    legacy.prepareRound("4-5");
    const primitive = new PlacePrimitive({
      variant: "groups",
      targets: groups,
      allowRetry: false,
      items: items.map((i) => ({
        id: i.item_id,
        targetId: i.correct_group_id,
      })),
    });
    const sort = (id: string, group: string): GameAction =>
      act("sort_item", { item_id: id, group_id: group });
    const first = required(items[0], "vật đầu");
    const wrongGroup = required(
      groups.find((g) => g !== first.correct_group_id),
      "nhóm sai"
    );
    expectSameRun("GT-004", legacy, primitive, [
      sort(first.item_id, wrongGroup),
      ...items.map((i) => sort(i.item_id, i.correct_group_id)),
    ]);
    expect(primitive.isWon).toBe(false);
  });

  it("place/slot ≡ GT-008", () => {
    const fixture = required(
      GT008_FIXTURES.find((f) => f.content.slots.length >= 2),
      "fixture GT-008 có hai ô"
    );
    const slots = fixture.content.slots;
    const legacy = new GT008Session(
      fixture.content,
      { ...fixture.difficulty, allow_retry: false },
      1
    );
    legacy.prepareRound("4-5");
    const primitive = new PlacePrimitive({
      variant: "slot",
      targets: slots.map((s) => s.slot_id),
      allowRetry: false,
      items: slots.map((s) => ({
        id: s.expected_item_id,
        targetId: s.slot_id,
      })),
    });
    const place = (id: string, slot: string): GameAction =>
      act("place_item", { item_id: id, slot_id: slot });
    const [a, b] = [required(slots[0], "ô 0"), required(slots[1], "ô 1")];
    expectSameRun("GT-008", legacy, primitive, [
      place(b.expected_item_id, a.slot_id),
      ...slots.map((s) => place(s.expected_item_id, s.slot_id)),
    ]);
    expect(primitive.isWon).toBe(false);
  });
});
