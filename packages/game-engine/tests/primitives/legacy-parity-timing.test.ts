import {
  ACTION_IGNORED,
  type ActionResult,
  type GameAction,
} from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import { TimingPrimitive } from "#src/primitives/timing/timing-primitive";
import { GT012_FIXTURES } from "#src/templates/GT-012/fixtures";
import { GT012Session } from "#src/templates/GT-012/session";
import type {
  GT012Content,
  GT012Difficulty,
} from "#src/templates/GT-012/template";
import { GT026_FIXTURES } from "#src/templates/GT-026/fixtures";
import { GT026Session } from "#src/templates/GT-026/session";
import type {
  GT026Content,
  GT026Difficulty,
} from "#src/templates/GT-026/template";
import { GT027_FIXTURES } from "#src/templates/GT-027/fixtures";
import { GT027Session } from "#src/templates/GT-027/session";
import type {
  GT027Content,
  GT027Difficulty,
} from "#src/templates/GT-027/template";
import { act, legacyDispatch, required } from "./parity-harness";
import { expectSameTimedRun, type TimedStep, tick } from "./parity-timed";

/**
 * Test tương đương 6.2 lát 2: `timing/flash-recall` ≡ GT-012, `timing/go-no-go` ≡ GT-026,
 * `timing/rule-switch` ≡ GT-027. Cùng chuỗi `GameAction` + bước thời gian vào session legacy
 * (đường `dispatch` thật: `isAcceptingInput` rồi `runActionPipeline`; thời gian qua `update`)
 * và primitive (thời gian qua `tick`, KHÔNG đọc đồng hồ), so từng bước `{valid, feedback}` +
 * thắng + trạng thái, cả `allow_retry` true/false. KHÔNG phủ render, layout, gợi ý, telemetry.
 */

const JUNK: readonly GameAction[] = [
  act("khong_biet", { item_id: "x" }),
  act("select_item", {}),
  act("select_item", null),
  act("tap_card", undefined),
  act("select_value", undefined),
];

// --- timing/flash-recall ≡ GT-012 ----------------------------------------------------------

function flashPrimitive(
  content: GT012Content,
  difficulty: GT012Difficulty,
  allowRetry: boolean
): TimingPrimitive {
  return new TimingPrimitive({
    variant: "flash-recall",
    itemCount: content.flash_items.length,
    options: content.options.map((o) => ({ value: o.value })),
    flashMs: difficulty.flash_ms,
    allowReplay: difficulty.allow_replay,
    allowRetry,
  });
}

describe("timing/flash-recall ≡ GT-012", () => {
  const cases: {
    name: string;
    content: GT012Content;
    difficulty: GT012Difficulty;
  }[] = [];
  for (const [fx, fixture] of GT012_FIXTURES.entries()) {
    cases.push({
      name: `fixture ${fx}`,
      content: fixture.content,
      difficulty: fixture.difficulty,
    });
  }
  const base = required(GT012_FIXTURES[0], "fixture GT-012");
  cases.push({
    name: "không cho xem lại",
    content: base.content,
    difficulty: { ...base.difficulty, allow_replay: false },
  });
  cases.push({
    name: "chớp ngắn hơn sàn (kẹp 800 ms)",
    content: base.content,
    difficulty: { ...base.difficulty, flash_ms: 800 },
  });

  for (const { name, content, difficulty } of cases) {
    const expected = content.flash_items.length;
    const right = expected;
    const wrong = required(
      content.options.find((o) => o.value !== expected),
      "phương án sai"
    ).value;
    const flashMs = Math.max(800, Math.min(3000, difficulty.flash_ms));
    const build = (allowRetry: boolean) => {
      const legacy = new GT012Session(
        content,
        { ...difficulty, allow_retry: allowRetry },
        1
      );
      legacy.prepareRound("4-5");
      return {
        legacy,
        primitive: flashPrimitive(content, difficulty, allowRetry),
      };
    };
    const same =
      (legacy: InstanceType<typeof GT012Session>, primitive: TimingPrimitive) =>
      (where: string): void => {
        const flash = required(primitive.flash, "luật chớp nhớ");
        expect(flash.selected, `${where} đã chọn`).toBe(
          legacy.getSelectedValue()
        );
        expect(flash.isAwaitingStart, `${where} chờ bắt đầu`).toBe(
          legacy.isAwaitingStart()
        );
        expect(flash.isFlashVisible, `${where} nắp mở`).toBe(
          legacy.isFlashVisible()
        );
        expect(flash.isCovered, `${where} nắp úp`).toBe(legacy.isCovered());
        expect(flash.canReplay, `${where} xem lại`).toBe(legacy.canReplay());
        expect(primitive.isWon || primitive.isClosed, `${where} đóng`).toBe(
          !legacy.isAcceptingInput()
        );
      };
    const start = act("start_flash", 100);
    const replay = act("replay_flash", 200);
    const select = (value: GameAction["data"]): GameAction =>
      act("select_value", value);

    it(`${name}: mở nắp, xem lại, chọn sai rồi đúng (allow_retry=true)`, () => {
      const { legacy, primitive } = build(true);
      expect(primitive.flash?.flashDurationMs).toBe(flashMs);
      const script: TimedStep[] = [
        replay,
        ...JUNK,
        tick(0),
        start,
        start,
        tick(0),
        replay,
        tick(flashMs - 1),
        replay,
        tick(1),
        replay,
        tick(flashMs),
        replay,
        select(wrong),
        tick(399),
        select("khong-phai-so"),
        tick(1),
        select(wrong),
        select(wrong),
        tick(200),
        select(right),
        select(wrong),
        replay,
        tick(5000),
        select(right),
      ];
      expectSameTimedRun(
        name,
        legacy,
        primitive,
        script,
        same(legacy, primitive),
        {
          compareTickResult: true,
        }
      );
      expect(primitive.isWon).toBe(true);
    });

    it(`${name}: chọn sai đóng màn (allow_retry=false), thời gian trôi tiếp không đổi gì`, () => {
      const { legacy, primitive } = build(false);
      const script: TimedStep[] = [
        start,
        tick(flashMs),
        select(wrong),
        tick(100),
        select(right),
        replay,
        tick(5000),
        select(right),
        start,
      ];
      expectSameTimedRun(
        name,
        legacy,
        primitive,
        script,
        same(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
      expect(primitive.isWon).toBe(false);
    });

    it(`${name}: chọn đúng ngay sau khi nắp úp thắng cả hai chế độ`, () => {
      for (const allowRetry of [true, false]) {
        const { legacy, primitive } = build(allowRetry);
        expectSameTimedRun(
          `${name}/${allowRetry}`,
          legacy,
          primitive,
          [start, tick(flashMs), select(right), select(wrong), tick(1000)],
          same(legacy, primitive)
        );
        expect(primitive.isWon).toBe(true);
      }
    });
  }

  it("chọn khi nắp còn mở: phán quyết trùng legacy (bỏ qua), primitive không ghi nhận (lệch có chủ đích)", () => {
    const fixture = required(GT012_FIXTURES[0], "fixture GT-012");
    const legacy = new GT012Session(fixture.content, fixture.difficulty, 1);
    legacy.prepareRound("4-5");
    const primitive = flashPrimitive(fixture.content, fixture.difficulty, true);
    const right = act("select_value", fixture.content.flash_items.length);
    for (const step of [act("start_flash", 1), right]) {
      expect(primitive.dispatch(step)).toEqual(legacyDispatch(legacy, step));
    }
    // Legacy `commit` vẫn ghi lựa chọn dù phán quyết bị bỏ qua (shell không sinh action này).
    expect(primitive.flash?.selected).toBeNull();
    expect(primitive.isWon).toBe(false);
  });

  it("chọn trước khi mở nắp bị bỏ qua", () => {
    const fixture = required(GT012_FIXTURES[0], "fixture GT-012");
    const primitive = flashPrimitive(fixture.content, fixture.difficulty, true);
    expect(
      primitive.dispatch(
        act("select_value", fixture.content.flash_items.length)
      )
    ).toEqual(ACTION_IGNORED);
    expect(primitive.flash?.selected).toBeNull();
  });
});

// --- timing/go-no-go ≡ GT-026 --------------------------------------------------------------

const TAP_TYPES = ["tap_stimulus", "tap_card", "select_item"] as const;
const PASS_TYPES = ["pass", "skip", "confirm_nogo"] as const;

function goPrimitive(
  content: GT026Content,
  difficulty: GT026Difficulty
): TimingPrimitive {
  return new TimingPrimitive({
    variant: "go-no-go",
    trials: content.trials.map((t) => ({ id: t.id, kind: t.kind })),
    stimulusWindowMs: difficulty.stimulus_window_ms,
    isiMs: difficulty.isi_ms,
    untimed: difficulty.untimed ?? false,
  });
}

/** Một lượt: hành động (hoặc hết giờ) rồi nghỉ `isi`. `how`: cách trả lời. */
type Answer = "right" | "wrong" | "timeout";

function trialSteps(
  kind: "go" | "nogo",
  how: Answer,
  index: number,
  difficulty: GT026Difficulty
): TimedStep[] {
  const window = difficulty.stimulus_window_ms;
  const isi = difficulty.isi_ms;
  const tapType = TAP_TYPES[index % TAP_TYPES.length] ?? "tap_stimulus";
  const passType = PASS_TYPES[index % PASS_TYPES.length] ?? "pass";
  const tap = act(tapType, {});
  const pass = act(passType, {});
  if (how === "timeout") {
    return [tick(window - 1), tick(1), tap, tick(isi - 1), tap, tick(1)];
  }
  const goesTap = (kind === "go") === (how === "right");
  return [
    tick(window / 2),
    goesTap ? tap : pass,
    // Đã trả lời: chạm/bỏ qua thêm trong lúc nghỉ bị bỏ qua.
    tap,
    pass,
    tick(isi - 1),
    tick(1),
  ];
}

describe("timing/go-no-go ≡ GT-026", () => {
  for (const [fx, fixture] of GT026_FIXTURES.entries()) {
    const { content, difficulty } = fixture;
    const build = (diff: GT026Difficulty) => {
      const legacy = new GT026Session(content, diff, 0);
      legacy.prepareRound("4-5");
      return { legacy, primitive: goPrimitive(content, diff) };
    };
    const same =
      (legacy: GT026Session, primitive: TimingPrimitive) =>
      (where: string): void => {
        const rules = required(primitive.goNoGo, "luật go/no-go");
        expect(rules.isWaitingForStart, `${where} chờ bắt đầu`).toBe(
          legacy.isWaitingForStart()
        );
        expect(rules.trialIndex, `${where} chỉ số lượt`).toBe(
          legacy.getCurrentTrialIndex()
        );
        expect(rules.state, `${where} trạng thái`).toBe(legacy.getState());
        expect(rules.correctCount, `${where} số đúng`).toBe(
          legacy.getResults().filter((r) => r.isCorrect).length
        );
        expect(rules.outcomes, `${where} kết quả từng lượt`).toEqual(
          legacy.getResults().map((r) => r.outcome)
        );
      };
    const start = act("start_trials", {});
    const run = (
      label: string,
      diff: GT026Difficulty,
      plan: (index: number, kind: "go" | "nogo") => Answer,
      prelude: TimedStep[] = []
    ): void => {
      const { legacy, primitive } = build(diff);
      const script: TimedStep[] = [
        act("tap_stimulus", {}),
        tick(3000),
        act("pass", {}),
        ...JUNK,
        ...prelude,
        start,
        start,
        tick(0),
        ...content.trials.flatMap((t, i) =>
          trialSteps(t.kind, plan(i, t.kind), i, diff)
        ),
        act("tap_stimulus", {}),
      ];
      expectSameTimedRun(
        label,
        legacy,
        primitive,
        script,
        same(legacy, primitive),
        {
          compareTickResult: true,
        }
      );
      expect(primitive.isWon).toBe(true);
      expect(primitive.isClosed).toBe(false);
    };

    it(`fixture ${fx}: trả lời đúng mọi lượt`, () => {
      run(`đúng ${fx}`, difficulty, () => "right");
    });

    it(`fixture ${fx}: trả lời sai mọi lượt (bấm nhầm, bỏ lỡ) vẫn kết thúc màn`, () => {
      run(`sai ${fx}`, difficulty, () => "wrong");
    });

    it(`fixture ${fx}: xen kẽ đúng, sai và hết giờ`, () => {
      const order: Answer[] = ["right", "timeout", "wrong"];
      run(`xen ${fx}`, difficulty, (i) => order[i % order.length] ?? "right");
    });

    it(`fixture ${fx}: không tính giờ chờ trẻ trả lời, hết giờ không làm gì`, () => {
      const untimed = { ...difficulty, untimed: true };
      const { legacy, primitive } = build(untimed);
      const script: TimedStep[] = [start, tick(60_000)];
      for (const [i, trial] of content.trials.entries()) {
        script.push(
          tick(10_000),
          trial.kind === "go"
            ? act(TAP_TYPES[i % 3] ?? "tap_stimulus", {})
            : act(PASS_TYPES[i % 3] ?? "pass", {}),
          tick(untimed.isi_ms)
        );
      }
      expectSameTimedRun(
        `không giờ ${fx}`,
        legacy,
        primitive,
        script,
        same(legacy, primitive),
        {
          compareTickResult: true,
        }
      );
      expect(primitive.isWon).toBe(true);
    });

    it(`fixture ${fx}: nghỉ giữa lượt bị bỏ qua, chưa bắt đầu thì không trôi giờ`, () => {
      const { legacy, primitive } = build(difficulty);
      const script: TimedStep[] = [
        tick(difficulty.stimulus_window_ms * 3),
        start,
        act("tap_stimulus", {}),
        act("tap_stimulus", {}),
        act("pass", {}),
        tick(1),
        act("pass", {}),
      ];
      expectSameTimedRun(
        "nghỉ",
        legacy,
        primitive,
        script,
        same(legacy, primitive),
        {
          compareTickResult: true,
        }
      );
    });
  }
});

// --- timing/rule-switch ≡ GT-027 -----------------------------------------------------------

function switchPrimitive(
  content: GT027Content,
  difficulty: GT027Difficulty,
  allowRetry: boolean
): TimingPrimitive {
  return new TimingPrimitive({
    variant: "rule-switch",
    rules: content.rules.map((r) => ({
      id: r.id,
      dimension: r.dimension,
      targetValue: r.target_value,
    })),
    items: content.items.map((i) => ({
      id: i.id,
      color: i.color,
      shape: i.shape,
      size: i.size,
    })),
    switchAfterTrials: content.switch_after_trials,
    signalDurationMs: difficulty.signal_duration_ms,
    allowRetry,
  });
}

function matchesRule(
  rule: GT027Content["rules"][number],
  item: GT027Content["items"][number]
): boolean {
  return item[rule.dimension] === rule.target_value;
}

describe("timing/rule-switch ≡ GT-027", () => {
  for (const [fx, fixture] of GT027_FIXTURES.entries()) {
    const { content, difficulty } = fixture;
    const signalMs = Math.max(500, difficulty.signal_duration_ms);
    const build = (allowRetry: boolean) => {
      const legacy = new GT027Session(
        content,
        { ...difficulty, allow_retry: allowRetry },
        1
      );
      legacy.prepareRound("5-6");
      return {
        legacy,
        primitive: switchPrimitive(content, difficulty, allowRetry),
      };
    };
    const same =
      (legacy: GT027Session, primitive: TimingPrimitive) =>
      (where: string): void => {
        const rules = required(primitive.ruleSwitch, "luật đổi luật");
        expect(rules.activeRuleId, `${where} luật hiện tại`).toBe(
          legacy.getActiveRule()?.id
        );
        expect(rules.isSignaling, `${where} đang báo đổi luật`).toBe(
          legacy.isSignaling()
        );
        expect(
          !(primitive.isClosed || rules.isSignaling),
          `${where} nhận input`
        ).toBe(legacy.isAcceptingInput());
      };
    const pick = (id: string, style: number): GameAction => {
      if (style % 3 === 0) {
        return act("select_item", { item_id: id });
      }
      return style % 3 === 1
        ? act("tap_card", { id })
        : act("tap_card", { item_id: id });
    };
    const ruleCount = content.rules.length;
    const perRule = content.switch_after_trials;

    /** Mọi lượt đúng, có chạm sai ở đầu mỗi luật và chạm thừa lúc báo đổi luật. */
    const winScript = (withWrong: boolean): TimedStep[] => {
      const script: TimedStep[] = [...JUNK];
      let style = 0;
      for (let ruleIndex = 0; ruleIndex < ruleCount; ruleIndex++) {
        const rule = required(content.rules[ruleIndex], "luật");
        const good = content.items.filter((i) => matchesRule(rule, i));
        const bad = content.items.find((i) => !matchesRule(rule, i));
        if (withWrong && bad) {
          script.push(pick(bad.id, style++));
        }
        for (let n = 0; n < perRule; n++) {
          const item = required(good[n % good.length], "vật đúng");
          script.push(pick(item.id, style++));
        }
        // Vừa đủ số lần đúng: luật đổi, báo hiệu `signalMs`, chạm trong lúc báo bị bỏ qua.
        script.push(
          pick(required(content.items[0], "vật").id, style++),
          tick(signalMs - 1),
          pick(required(content.items[0], "vật").id, style++),
          tick(1)
        );
      }
      return script;
    };

    it(`fixture ${fx}: chọn đúng theo luật, đổi luật, thắng (allow_retry=true)`, () => {
      const { legacy, primitive } = build(true);
      expectSameTimedRun(
        `thắng ${fx}`,
        legacy,
        primitive,
        winScript(true),
        same(legacy, primitive),
        {
          compareTickResult: true,
        }
      );
      expect(primitive.isWon).toBe(true);
      expect(required(primitive.ruleSwitch, "luật").totalSwitches).toBe(
        ruleCount
      );
    });

    it(`fixture ${fx}: chọn sai ở luật đầu đóng màn (allow_retry=false)`, () => {
      const { legacy, primitive } = build(false);
      const first = required(content.rules[0], "luật");
      const bad = required(
        content.items.find((i) => !matchesRule(first, i)),
        "vật sai"
      );
      const good = required(
        content.items.find((i) => matchesRule(first, i)),
        "vật đúng"
      );
      expectSameTimedRun(
        `đóng ${fx}`,
        legacy,
        primitive,
        [
          pick(good.id, 0),
          pick(bad.id, 1),
          pick(good.id, 2),
          tick(5000),
          pick(good.id, 0),
        ],
        same(legacy, primitive)
      );
      expect(primitive.isClosed).toBe(true);
    });

    it(`fixture ${fx}: thắng cả khi không sai lần nào, rồi mọi chạm đều bị bỏ qua`, () => {
      for (const allowRetry of [true, false]) {
        const { legacy, primitive } = build(allowRetry);
        expectSameTimedRun(
          `sạch ${fx}/${allowRetry}`,
          legacy,
          primitive,
          [
            ...winScript(false),
            pick(required(content.items[0], "vật").id, 0),
            tick(9000),
          ],
          same(legacy, primitive)
        );
        expect(primitive.isWon).toBe(true);
      }
    });

    it(`fixture ${fx}: id lạ, id không phải chuỗi, loại action lạ bị bỏ qua`, () => {
      const { legacy, primitive } = build(true);
      expectSameTimedRun(
        `rác ${fx}`,
        legacy,
        primitive,
        [
          act("select_item", { item_id: "khong-co" }),
          act("select_item", {
            item_id: 5,
            id: required(content.items[0], "vật").id,
          }),
          act("select_item", { item_id: 5 }),
          act("select_item", { item_id: "" }),
          act("tap_card", "chuoi"),
          act("tap_option", { item_id: required(content.items[0], "vật").id }),
          ...JUNK,
        ],
        same(legacy, primitive)
      );
    });
  }
});

/**
 * Chạm một thẻ qua đường cử chỉ THẬT của legacy (`dispatch(gesture)` = `toAction` rồi pipeline):
 * `toAction` của GT-027 lọc chạm lại thẻ đã đúng, thứ harness bỏ-`toAction` không thấy.
 */
function legacyTapCard(legacy: GT027Session, itemId: string): ActionResult {
  const index = legacy.getRoundItems().findIndex((i) => i.id === itemId);
  const slot = required(legacy.slots[index], `ô của vật ${itemId}`);
  if (!legacy.isAcceptingInput()) {
    return ACTION_IGNORED;
  }
  return (
    legacy.dispatch({ type: "tap", x: slot.x, y: slot.y, timeMs: 0 }) ??
    ACTION_IGNORED
  );
}

describe("timing/rule-switch ≡ GT-027 qua cử chỉ thật: chạm lại thẻ đã đúng", () => {
  for (const [fx, fixture] of GT027_FIXTURES.entries()) {
    const { content, difficulty } = fixture;
    it(`fixture ${fx}: bị bỏ qua khi còn thẻ đúng khác chưa chọn, được nhận khi là thẻ đúng cuối cùng`, () => {
      const legacy = new GT027Session(content, difficulty, 1);
      legacy.prepareRound("5-6");
      const primitive = switchPrimitive(content, difficulty, true);
      const rules = required(primitive.ruleSwitch, "luật đổi luật");
      const signalMs = Math.max(500, difficulty.signal_duration_ms);
      const step = (where: string, itemId: string): void => {
        const expected = legacyTapCard(legacy, itemId);
        expect(
          primitive.dispatch(act("select_item", { item_id: itemId })),
          where
        ).toEqual(expected);
        expect(primitive.checkWinCondition(), `${where} thắng`).toBe(
          legacy.checkWinCondition()
        );
        expect(rules.activeRuleId, `${where} luật`).toBe(
          legacy.getActiveRule()?.id
        );
        expect(rules.isSignaling, `${where} báo đổi luật`).toBe(
          legacy.isSignaling()
        );
      };
      let repeatsChecked = 0;
      for (const [ruleIndex, rule] of content.rules.entries()) {
        const good = content.items.filter((i) => matchesRule(rule, i));
        const first = required(good[0], "vật đúng");
        step(`luật ${ruleIndex} chọn ${first.id}`, first.id);
        if (legacy.isSignaling()) {
          // switch_after_trials = 1: luật đã đổi, trạng thái đúng bị xoá.
          legacy.update(signalMs);
          primitive.tick(signalMs);
          continue;
        }
        // Chạm lại: bỏ qua nếu còn thẻ đúng khác, nhận nếu không.
        step(`luật ${ruleIndex} chạm lại ${first.id}`, first.id);
        repeatsChecked += 1;
        for (const item of good.slice(1)) {
          if (legacy.isSignaling() || legacy.checkWinCondition()) {
            break;
          }
          step(`luật ${ruleIndex} chọn ${item.id}`, item.id);
        }
        for (
          let guard = 0;
          guard < 10 && !(legacy.isSignaling() || legacy.checkWinCondition());
          guard++
        ) {
          // Hết thẻ đúng chưa chọn: chạm lại được nhận cho tới khi đổi luật.
          step(`luật ${ruleIndex} chạm lại cuối ${first.id}`, first.id);
        }
        legacy.update(signalMs);
        primitive.tick(signalMs);
      }
      expect(repeatsChecked).toBeGreaterThan(0);
      expect(primitive.isWon).toBe(true);
      expect(legacy.checkWinCondition()).toBe(true);
    });
  }
});

describe("timing/rule-switch ≡ GT-027 qua cử chỉ thật: hết thẻ đúng chưa chọn trước khi đổi luật", () => {
  it("chạm lại thẻ đã đúng được nhận (và đếm) khi luật còn thiếu lượt mà không còn thẻ đúng nào khác", () => {
    // Fixture 0 có hai thẻ đỏ; đòi ba lượt đúng mới đổi luật nên lượt thứ ba buộc phải chạm lại.
    const fixture = required(GT027_FIXTURES[0], "fixture GT-027");
    const content: GT027Content = {
      ...fixture.content,
      switch_after_trials: 3,
    };
    const legacy = new GT027Session(content, fixture.difficulty, 1);
    legacy.prepareRound("5-6");
    const primitive = switchPrimitive(content, fixture.difficulty, true);
    const rules = required(primitive.ruleSwitch, "luật đổi luật");
    const firstRule = required(content.rules[0], "luật đầu");
    const good = content.items.filter((i) => matchesRule(firstRule, i));
    expect(good.length).toBeLessThan(content.switch_after_trials);
    const a = required(good[0], "thẻ đúng thứ nhất").id;
    const b = required(good[1], "thẻ đúng thứ hai").id;
    const verdicts: ActionResult[] = [];
    const taps = [
      { itemId: a, successes: 1 },
      { itemId: a, successes: 1 },
      { itemId: b, successes: 2 },
      { itemId: a, successes: 3 },
    ];
    for (const [index, { itemId, successes }] of taps.entries()) {
      const where = `bước ${index} chạm ${itemId}`;
      const expected = legacyTapCard(legacy, itemId);
      verdicts.push(expected);
      expect(
        primitive.dispatch(act("select_item", { item_id: itemId })),
        where
      ).toEqual(expected);
      expect(rules.successfulTrials, `${where} số lượt đúng`).toBe(successes);
      expect(rules.isSignaling, `${where} báo đổi luật`).toBe(
        legacy.isSignaling()
      );
      expect(rules.activeRuleId, `${where} luật`).toBe(
        legacy.getActiveRule()?.id
      );
    }
    // Chạm lại khi còn thẻ đúng khác: bỏ qua; khi hết: được nhận và đổi luật.
    expect(verdicts[1]).toEqual(ACTION_IGNORED);
    expect(verdicts[3]?.valid).toBe(true);
    expect(rules.isSignaling).toBe(true);
  });
});

describe("timing/go-no-go: wrongAttempts (chỉ có ở primitive, legacy không đếm)", () => {
  it("đếm lượt chạm sai và bỏ qua sai, KHÔNG đếm bỏ lỡ hết giờ (BR-E026-08: trung tính)", () => {
    const primitive = new TimingPrimitive({
      variant: "go-no-go",
      trials: [
        { id: "a", kind: "go" },
        { id: "b", kind: "nogo" },
        { id: "c", kind: "go" },
      ],
      stimulusWindowMs: 1000,
      isiMs: 0,
      untimed: false,
    });
    const rules = required(primitive.goNoGo, "luật go/no-go");
    primitive.dispatch(act("start_trials", {}));
    expect(rules.wrongAttempts).toBe(0);
    // Lượt go: hết giờ không chạm -> bỏ lỡ, trung tính (`ACTION_IGNORED`), không phải lần sai.
    expect(primitive.tick(1000)).toEqual(ACTION_IGNORED);
    expect(rules.outcomes).toEqual(["miss"]);
    expect(rules.wrongAttempts).toBe(0);
    // Lượt no-go: chạm là sai.
    primitive.dispatch(act("tap_stimulus", {}));
    expect(rules.wrongAttempts).toBe(1);
    // Lượt go: chủ động bỏ qua là chọn sai (`RETRY`).
    primitive.dispatch(act("pass", {}));
    expect(rules.wrongAttempts).toBe(2);
    expect(primitive.isWon).toBe(true);
  });
});
