import type { GameAction } from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import { DialPrimitive } from "#src/primitives/dial/dial-primitive";
import { GT014_FIXTURES } from "#src/templates/GT-014/fixtures";
import { GT014Session } from "#src/templates/GT-014/session";
import type {
  GT014Content,
  GT014Difficulty,
} from "#src/templates/GT-014/template";
import { GT016_FIXTURES } from "#src/templates/GT-016/fixtures";
import {
  type ClockHandsSession,
  GT016Session,
} from "#src/templates/GT-016/session";
import type {
  GT016Content,
  GT016Difficulty,
} from "#src/templates/GT-016/template";
import { GT032Session } from "#src/templates/GT-032/session";
import type {
  GT032Content,
  GT032Cup,
  GT032Difficulty,
} from "#src/templates/GT-032/template";
import { fuzzSameRun, type Rand } from "./parity-fuzz";
import { act, JUNK, required } from "./parity-harness";
import { expectSameTimedRun, type TimedStep, tick } from "./parity-timed";

/**
 * Test tương đương 6.2 lát 3: `dial/scale` ≡ GT-014, `dial/clock-hand` ≡ GT-016, `dial/pour` ≡
 * GT-032. Cùng chuỗi `GameAction` + bước thời gian vào session legacy (đường `dispatch` thật:
 * `isAcceptingInput` rồi `runActionPipeline`, kể cả chặn khi `checkWinCondition`; thời gian qua
 * `update`) và primitive (thời gian qua `tick`), so từng bước `{valid, feedback}` + thắng + trạng
 * thái, cả `allow_retry` true/false. KHÔNG phủ `toAction` (hình học cử chỉ), gợi ý, render,
 * telemetry. Kịch bản tay + kịch bản ngẫu nhiên tất định (`fuzzSameRun`).
 */

const FUZZ = 60;

// --- dial/scale ≡ GT-014 -------------------------------------------------------------------

function scaleItems(items: GT014Content["left_pan"]) {
  return items.map((i) => ({ id: i.item_id, weight: i.weight }));
}

function scalePrimitive(
  content: GT014Content,
  allowRetry: boolean
): DialPrimitive {
  return new DialPrimitive({
    variant: "scale",
    goal: content.goal,
    left: scaleItems(content.left_pan),
    right: scaleItems(content.right_pan),
    tray: scaleItems(content.tray),
    allowRetry,
  });
}

function buildScale(
  content: GT014Content,
  difficulty: GT014Difficulty,
  allowRetry: boolean
) {
  const legacy = new GT014Session(
    content,
    { ...difficulty, allow_retry: allowRetry },
    0
  );
  legacy.prepareRound("5-6");
  const primitive = scalePrimitive(content, allowRetry);
  const compareState = (where: string): void => {
    const rules = required(primitive.scale, "luật cân");
    expect(rules.leftIds, `${where} đĩa trái`).toEqual(
      legacy.getLeftItems().map((i) => i.item_id)
    );
    expect(rules.rightIds, `${where} đĩa phải`).toEqual(
      legacy.getRightItems().map((i) => i.item_id)
    );
    expect(rules.trayIds, `${where} khay`).toEqual(
      legacy.getTrayItems().map((i) => i.item_id)
    );
    expect(rules.selected, `${where} đĩa đã chọn`).toBe(
      legacy.getSelectedSide()
    );
    expect(rules.tiltAngle, `${where} góc nghiêng`).toBe(legacy.getTiltAngle());
    expect(rules.balanceState, `${where} trạng thái cân`).toBe(
      legacy.getBalanceState()
    );
    expect(primitive.isAcceptingInput(), `${where} nhận input`).toBe(
      legacy.isAcceptingInput()
    );
  };
  return { legacy, primitive, compareState };
}

const place = (id: string, pan?: string): GameAction =>
  act(
    "place_item",
    pan === undefined ? { item_id: id } : { item_id: id, target_pan: pan }
  );
const back = (id: string, pan?: string): GameAction =>
  act(
    "return_item",
    pan === undefined ? { item_id: id } : { item_id: id, from_pan: pan }
  );
const side = (data: GameAction["data"]): GameAction => act("select_side", data);

describe("dial/scale ≡ GT-014", () => {
  const [pickFx, balanceFx, zooFx] = GT014_FIXTURES;
  const pick = required(pickFx, "fixture pick_heavier");
  const balance = required(balanceFx, "fixture balance 8 vs 5");
  const zoo = required(zooFx, "fixture balance thú");
  const lighter: GT014Content = { ...pick.content, goal: "pick_lighter" };

  for (const allowRetry of [true, false]) {
    const tag = `allow_retry=${allowRetry}`;

    it(`balance: đặt, trả, đặt sai chỗ, cân bằng thì thắng (${tag})`, () => {
      const { legacy, primitive, compareState } = buildScale(
        balance.content,
        balance.difficulty,
        allowRetry
      );
      const script: TimedStep[] = [
        ...JUNK,
        place("opt_2"),
        place("opt_2", "middle"),
        place("nope", "left"),
        place("", "left"),
        act("place_item", "opt_2"),
        act("place_item", null),
        back("weight_8", "left"),
        back("opt_2", "left"),
        back("nope"),
        tick(50),
        place("opt_4", "left"),
        place("opt_4", "right"),
        back("opt_4"),
        back("opt_4", "left"),
        tick(0),
        place("opt_2", "right"),
        back("opt_2"),
        back("opt_2", "left"),
        tick(-7),
        place("opt_3", "right"),
        place("opt_4", "right"),
        back("opt_3", "right"),
      ];
      expectSameTimedRun("balance", legacy, primitive, script, compareState, {
        compareTickResult: true,
      });
      expect(primitive.isWon).toBe(true);
    });

    it(`balance (thú): trả vật đặt sai và đặt lại tới khi cân (${tag})`, () => {
      const { legacy, primitive, compareState } = buildScale(
        zoo.content,
        zoo.difficulty,
        allowRetry
      );
      const script: TimedStep[] = [
        place("cat", "right"),
        place("dog", "right"),
        back("dog"),
        back("cat", "right"),
        back("fox", "left"),
        place("dog", "right"),
        place("cat", "left"),
        place("bear", "right"),
      ];
      expectSameTimedRun("zoo", legacy, primitive, script, compareState);
    });

    it(`balance: select_side không do cử chỉ sinh nhưng legacy vẫn chấm (${tag})`, () => {
      for (const data of ["left", "right", "up", 3, null]) {
        const { legacy, primitive, compareState } = buildScale(
          balance.content,
          balance.difficulty,
          allowRetry
        );
        expectSameTimedRun(
          `select_side ${String(data)}`,
          legacy,
          primitive,
          [side(data), place("opt_2", "right"), side("left"), side("right")],
          compareState
        );
      }
    });

    for (const [name, content, right, wrong] of [
      ["pick_heavier", pick.content, "left", "right"],
      ["pick_lighter", lighter, "right", "left"],
    ] as const) {
      it(`${name}: chọn sai rồi đúng, action thừa của khay (${tag})`, () => {
        const { legacy, primitive, compareState } = buildScale(
          content,
          pick.difficulty,
          allowRetry
        );
        const script: TimedStep[] = [
          ...JUNK,
          side("up"),
          side({ side: right }),
          side(5),
          side(null),
          place("w1", "left"),
          back("watermelon", "left"),
          back("watermelon"),
          tick(30),
          side(wrong),
          tick(2000),
          side(right),
          side(wrong),
          side(right),
        ];
        expectSameTimedRun(name, legacy, primitive, script, compareState, {
          compareTickResult: true,
        });
        expect(primitive.isWon).toBe(allowRetry);
        expect(primitive.isClosed).toBe(!allowRetry);
      });
    }

    it(`ngẫu nhiên tất định: ba màn × ${FUZZ} kịch bản (${tag})`, () => {
      for (const [index, fx] of GT014_FIXTURES.entries()) {
        const ids = [
          ...fx.content.left_pan,
          ...fx.content.right_pan,
          ...fx.content.tray,
        ].map((i) => i.item_id);
        const gen = (r: Rand): GameAction => {
          const id = r.pick([...ids, "nope", ""]);
          const panPick = r.pick([
            "left",
            "right",
            "left",
            "right",
            "mid",
            "none",
          ]);
          const pan = panPick === "none" ? undefined : panPick;
          switch (r.int(5)) {
            case 0:
            case 1:
              return place(id, pan);
            case 2:
              return back(id, pan);
            case 3:
              return side(r.pick(["left", "right", "up", 1, null]));
            default:
              return r.pick(JUNK);
          }
        };
        fuzzSameRun(
          `scale fx${index} ${tag}`,
          FUZZ,
          () => buildScale(fx.content, fx.difficulty, allowRetry),
          gen,
          { compareTickResult: true }
        );
      }
    });
  }
});

// --- dial/clock-hand ≡ GT-016 --------------------------------------------------------------

type ClockMode = GT016Content["mode"];

function clockPrimitive(
  legacy: ClockHandsSession,
  content: GT016Content,
  difficulty: GT016Difficulty,
  allowRetry: boolean
): DialPrimitive {
  const target = content.target_time;
  const base = {
    variant: "clock-hand",
    target,
    minuteStep: difficulty.minute_step,
    allowRetry,
  } as const;
  const current = legacy.getCurrentTime();
  const mode: ClockMode = content.mode;
  if (mode === "read") {
    return new DialPrimitive({
      ...base,
      mode,
      options: legacy.getOptions().map((o) => ({
        hour: o.hour,
        minute: o.minute,
        isCorrect: o.is_correct,
      })),
    });
  }
  if (mode === "set") {
    return new DialPrimitive({ ...base, mode, initial: current });
  }
  return new DialPrimitive({
    ...base,
    mode,
    initial: current,
    cards: legacy.getActivityCards().map((c) => ({
      id: c.card_id,
      hour: c.hour,
      minute: c.minute,
    })),
  });
}

function buildClock(
  content: GT016Content,
  difficulty: GT016Difficulty,
  allowRetry: boolean,
  seed: number
) {
  const diff = { ...difficulty, allow_retry: allowRetry };
  const legacy = new GT016Session(content, diff, seed);
  legacy.prepareRound("5-6");
  const primitive = clockPrimitive(legacy, content, diff, allowRetry);
  const compareState = (where: string): void => {
    const rules = required(primitive.clock, "luật kim đồng hồ");
    expect(rules.time, `${where} giờ kim chỉ`).toEqual(legacy.getCurrentTime());
    // Trạng thái riêng của legacy (không có getter công khai): phương án đang chọn bị bỏ sau
    // nhịp nháy sai, cờ đã nộp giờ.
    expect(rules.selectedOptionIndex, `${where} phương án đang chọn`).toBe(
      Reflect.get(legacy, "selectedOptionIndex")
    );
    expect(rules.hasSubmitted, `${where} đã nộp giờ`).toBe(
      Reflect.get(legacy, "hasSubmittedTime")
    );
    expect(primitive.isAcceptingInput(), `${where} nhận input`).toBe(
      legacy.isAcceptingInput()
    );
  };
  return { legacy, primitive, compareState };
}

const sel = (data: GameAction["data"]): GameAction =>
  act("select_option", data);
const setClock = (hour: GameAction["data"], minute: GameAction["data"]) =>
  act("set_clock_time", { hour, minute, hand: "minute" });
const adjust = (delta: GameAction["data"]): GameAction =>
  act("adjust_time", { delta });

describe("dial/clock-hand ≡ GT-016", () => {
  const [readFx, setFx, matchFx] = GT016_FIXTURES;
  const read = required(readFx, "fixture read");
  const set = required(setFx, "fixture set");
  const match = required(matchFx, "fixture match");

  for (const allowRetry of [true, false]) {
    const tag = `allow_retry=${allowRetry}`;
    for (const seed of [0, 7, 23]) {
      it(`read: chọn sai rồi đúng, action chỉnh kim chéo chế độ (${tag}, seed ${seed})`, () => {
        const { legacy, primitive, compareState } = buildClock(
          read.content,
          read.difficulty,
          allowRetry,
          seed
        );
        const options = legacy.getOptions();
        const right = options.findIndex((o) => o.is_correct);
        const wrong = options.findIndex((o) => !o.is_correct);
        const script: TimedStep[] = [
          ...JUNK,
          sel(-1),
          sel(99),
          sel(1.5),
          sel("1"),
          sel(null),
          act("select_option", undefined),
          act("match_card", "khong-co"),
          act("submit_time", null),
          adjust(1),
          setClock(3, 30),
          tick(100),
          sel(wrong),
          tick(2000),
          tick(0),
          sel(right),
          sel(wrong),
          sel(right),
        ];
        expectSameTimedRun("read", legacy, primitive, script, compareState);
        expect(primitive.isWon).toBe(allowRetry);
      });
    }

    it(`read: hết nháy sai mới bỏ chọn (biên 449/450, bước âm, đóng màn giữ chọn) (${tag})`, () => {
      const { legacy, primitive, compareState } = buildClock(
        read.content,
        read.difficulty,
        allowRetry,
        0
      );
      const options = legacy.getOptions();
      const right = options.findIndex((o) => o.is_correct);
      const wrong = options.findIndex((o) => !o.is_correct);
      const script: TimedStep[] = [
        sel(wrong),
        tick(-100),
        tick(449),
        tick(0),
        tick(1),
        sel(wrong),
        tick(200),
        sel(right),
        tick(450),
      ];
      expectSameTimedRun("nháy sai", legacy, primitive, script, compareState);
      expect(required(primitive.clock, "luật").selectedOptionIndex).toBe(
        allowRetry ? right : wrong
      );
    });

    it(`set: xoay kim, nộp sai rồi đúng, ép giờ bằng set_clock_time (${tag})`, () => {
      for (const seed of [0, 5, 11]) {
        const { legacy, primitive, compareState } = buildClock(
          set.content,
          set.difficulty,
          allowRetry,
          seed
        );
        const script: TimedStep[] = [
          ...JUNK,
          act("submit_time", null),
          adjust(0),
          adjust(1),
          adjust(-1),
          adjust(1),
          adjust(Number.POSITIVE_INFINITY),
          adjust(-3),
          act("adjust_time", null),
          act("adjust_time", {}),
          setClock(0, 30),
          setClock(13, 45),
          setClock("5", 15),
          setClock(4, 50),
          act("set_clock_time", { hour: 4 }),
          act("set_clock_time", null),
          tick(500),
          setClock(4, 0),
          act("submit_time", null),
          setClock(4, 30),
          act("submit_time", null),
          act("submit_time", null),
        ];
        expectSameTimedRun(
          `set seed ${seed}`,
          legacy,
          primitive,
          script,
          compareState
        );
      }
    });

    it(`match: hai thẻ cùng giờ phải ghép đủ, thẻ khác giờ là sai (${tag})`, () => {
      const content: GT016Content = {
        ...match.content,
        activity_cards: [
          ...match.content.activity_cards,
          {
            card_id: "snack",
            asset: { kind: "emoji", ref: "🍎" },
            hour: 7,
            minute: 0,
          },
        ],
      };
      const { legacy, primitive, compareState } = buildClock(
        content,
        match.difficulty,
        allowRetry,
        0
      );
      const script: TimedStep[] = [
        ...JUNK,
        act("match_card", "khong-co"),
        act("match_card", 5),
        act("match_card", null),
        act("match_card", "sleep"),
        act("match_card", "breakfast"),
        act("match_card", "breakfast"),
        tick(40),
        act("match_card", "snack"),
      ];
      expectSameTimedRun("match", legacy, primitive, script, compareState);
      expect(primitive.isWon).toBe(allowRetry);
    });

    it(`match: kim đã xoay sang giờ khác, thẻ ghép ở giờ cũ không còn tính (${tag})`, () => {
      const { legacy, primitive, compareState } = buildClock(
        match.content,
        match.difficulty,
        allowRetry,
        0
      );
      const script: TimedStep[] = [
        act("match_card", "breakfast"),
        setClock(9, 0),
        act("match_card", "breakfast"),
        act("match_card", "sleep"),
      ];
      expectSameTimedRun(
        "match đổi giờ",
        legacy,
        primitive,
        script,
        compareState
      );
    });
  }

  it("adjust_time với delta không phải số: legacy biến đồng hồ thành NaN, primitive bỏ qua (lệch có chủ đích)", () => {
    const { legacy, primitive } = buildClock(
      set.content,
      set.difficulty,
      true,
      0
    );
    const before = required(primitive.clock, "luật").time;
    for (const delta of ["abc", undefined, Number.NaN]) {
      const action = adjust(delta);
      expect(primitive.dispatch(action)).toEqual(legacy.validateAction(action));
      legacy.commit(action);
    }
    expect(required(primitive.clock, "luật").time).toEqual(before);
    expect(Number.isNaN(legacy.getCurrentTime().hour)).toBe(true);
  });

  it("ngẫu nhiên tất định: ba chế độ × seed × allow_retry", () => {
    for (const allowRetry of [true, false]) {
      for (const [index, fx] of GT016_FIXTURES.entries()) {
        const cardIds = fx.content.activity_cards.map((c) => c.card_id);
        const gen = (r: Rand): GameAction => {
          switch (r.int(8)) {
            case 0:
            case 1:
              return sel(r.pick([0, 1, 2, 3, -1, 1.5, "0", null]));
            case 2:
              return act(
                "match_card",
                r.pick([...cardIds, "khong-co", 5, null])
              );
            case 3:
              return setClock(
                r.pick([0, 1, 4, 7, 9, 12, 13, "6"]),
                r.pick([0, 15, 30, 45, 50])
              );
            case 4:
              return adjust(
                r.pick([0, 1, -1, 2, -4, Number.POSITIVE_INFINITY])
              );
            case 5:
            case 6:
              return act("submit_time", null);
            default:
              return r.pick(JUNK);
          }
        };
        fuzzSameRun(
          `clock fx${index} retry=${allowRetry}`,
          FUZZ,
          (seed) =>
            buildClock(
              fx.content,
              fx.difficulty,
              allowRetry,
              seed % 4 === 0 ? 0 : seed
            ),
          gen
        );
      }
    }
  });
});

// --- dial/pour ≡ GT-032 --------------------------------------------------------------------

interface CupSpec {
  readonly id: string;
  readonly shape: GT032Cup["shape"];
  readonly capacity: number;
  readonly fill: number;
  readonly target?: number;
}

function pourContent(
  questionType: GT032Content["question_type"],
  cups: readonly CupSpec[],
  extras: { readonly target?: number; readonly trap?: boolean } = {}
): GT032Content {
  return {
    prompt: "Bé hãy chọn cốc nhé!",
    question_type: questionType,
    conservation_trap: extras.trap ?? false,
    target_units: extras.target,
    cups: cups.map((c) => ({
      cup_id: c.id,
      shape: c.shape,
      capacity_units: c.capacity,
      fill_units: c.fill,
      target_units: c.target,
      color: "sky",
    })),
  };
}

const POUR_DIFFICULTY: GT032Difficulty = {
  item_count: 2,
  cup_count: 2,
  level_steps: 5,
  conservation_trap: false,
  allow_retry: true,
  hint_after_ms: 8000,
};

function buildPour(content: GT032Content, allowRetry: boolean) {
  const legacy = new GT032Session(
    content,
    { ...POUR_DIFFICULTY, allow_retry: allowRetry },
    0
  );
  legacy.prepareRound("5-6");
  // Màn trình diễn bảo toàn chỉ có khi legacy tìm được cặp cốc cùng mức khác hình.
  const demoMs = legacy.isAcceptingInput() ? 0 : 2000;
  const primitive = new DialPrimitive({
    variant: "pour",
    questionType: content.question_type,
    cups: content.cups.map((c) => ({
      id: c.cup_id,
      capacity: c.capacity_units,
      fill: c.fill_units,
      target: c.target_units,
    })),
    target: content.target_units,
    conservationDemoMs: demoMs,
    allowRetry,
  });
  const compareState = (where: string): void => {
    const rules = required(primitive.pour, "luật đổ nước");
    for (const cup of content.cups) {
      expect(rules.fillOf(cup.cup_id), `${where} mức ${cup.cup_id}`).toBe(
        legacy.getCupFill(cup.cup_id)
      );
    }
    expect(rules.selectedCupId, `${where} cốc chọn`).toBe(
      legacy.getSelectedCupId()
    );
    expect(primitive.isClosed, `${where} đóng màn`).toBe(
      legacy.isRoundClosedOnWrong()
    );
    expect(rules.hintMarksShown, `${where} vạch gợi ý`).toBe(
      legacy.showHintMarks
    );
    expect(primitive.isAcceptingInput(), `${where} nhận input`).toBe(
      legacy.isAcceptingInput()
    );
  };
  return { legacy, primitive, compareState, demoMs };
}

const pickCup = (type: string, key: string, id: GameAction["data"]) =>
  act(type, { [key]: id });
const pour = (cup: string | null, delta: GameAction["data"]): GameAction =>
  act("adjust_cup", cup === null ? { delta } : { cup_id: cup, delta });

const MORE = pourContent("more", [
  { id: "a", shape: "standard", capacity: 6, fill: 2 },
  { id: "b", shape: "standard", capacity: 6, fill: 5 },
  { id: "c", shape: "standard", capacity: 6, fill: 3 },
]);
const LESS = pourContent("less", [
  { id: "a", shape: "standard", capacity: 6, fill: 3 },
  { id: "b", shape: "narrow_tall", capacity: 8, fill: 1 },
  { id: "c", shape: "wide_short", capacity: 6, fill: 4 },
]);
const SAME_TRAP = pourContent(
  "same",
  [
    { id: "tall", shape: "narrow_tall", capacity: 8, fill: 4 },
    { id: "wide", shape: "wide_short", capacity: 8, fill: 4 },
    { id: "small", shape: "standard", capacity: 6, fill: 2 },
  ],
  { trap: true }
);
const SAME_PLAIN = pourContent("same", [
  { id: "a", shape: "standard", capacity: 6, fill: 3 },
  { id: "b", shape: "standard", capacity: 6, fill: 3 },
  { id: "c", shape: "standard", capacity: 6, fill: 5 },
]);
const MORE_TIE = pourContent("more", [
  { id: "a", shape: "standard", capacity: 6, fill: 3 },
  { id: "b", shape: "wide_short", capacity: 6, fill: 3 },
]);
const POUR_SHARED = pourContent(
  "pour_to_mark",
  [
    { id: "a", shape: "standard", capacity: 6, fill: 0 },
    { id: "b", shape: "standard", capacity: 8, fill: 1 },
  ],
  { target: 4 }
);
const POUR_EXPLICIT = pourContent("pour_to_mark", [
  { id: "a", shape: "standard", capacity: 6, fill: 0, target: 3 },
  { id: "b", shape: "narrow_tall", capacity: 8, fill: 7, target: 5 },
]);
const POUR_CAPACITY = pourContent("pour_to_mark", [
  { id: "a", shape: "standard", capacity: 3, fill: 0 },
  { id: "b", shape: "standard", capacity: 5, fill: 2 },
]);

describe("dial/pour ≡ GT-032", () => {
  for (const allowRetry of [true, false]) {
    const tag = `allow_retry=${allowRetry}`;

    it(`so sánh (more/less/same): chạm sai rồi đúng, mọi khoá id và loại action (${tag})`, () => {
      for (const [name, content] of [
        ["more", MORE],
        ["less", LESS],
        ["same", SAME_PLAIN],
        ["more hoà", MORE_TIE],
      ] as const) {
        const { legacy, primitive, compareState, demoMs } = buildPour(
          content,
          allowRetry
        );
        expect(demoMs, name).toBe(0);
        const ids = content.cups.map((c) => c.cup_id);
        const wrongId = required(
          ids.find((id) => {
            const cup = content.cups.find((c) => c.cup_id === id);
            return cup ? !isCorrectInitially(content, cup) : false;
          }) ?? ids[0],
          "cốc"
        );
        const rightId = required(
          ids.find((id) => {
            const cup = content.cups.find((c) => c.cup_id === id);
            return cup ? isCorrectInitially(content, cup) : false;
          }),
          "cốc đúng"
        );
        const script: TimedStep[] = [
          ...JUNK,
          pickCup("select_cup", "cup_id", "khong-co"),
          pickCup("select_cup", "cup_id", ""),
          pickCup("select_cup", "cup_id", 7),
          act("select_cup", null),
          pour(wrongId, 1),
          pour(null, 1),
          act("pour_cup", { cup_id: wrongId, fill_units: 2 }),
          act("show_hint", {}),
          act("confirm_pour", {}),
          tick(100),
          pickCup("tap_cup", "id", wrongId),
          pickCup("choose_cup", "option_id", wrongId),
          pickCup("select_option", "cup_id", rightId),
          pickCup("select_cup", "cup_id", rightId),
          pickCup("select_cup", "cup_id", wrongId),
        ];
        expectSameTimedRun(name, legacy, primitive, script, compareState);
      }
    });

    it(`so sánh: confirm_pour ở câu hỏi chọn cốc vẫn bị legacy tính là sai (${tag})`, () => {
      const { legacy, primitive, compareState } = buildPour(MORE, allowRetry);
      expectSameTimedRun(
        "confirm ở pick",
        legacy,
        primitive,
        [
          act("confirm_pour", {}),
          pickCup("select_cup", "cup_id", "b"),
          act("confirm_pour", {}),
        ],
        compareState
      );
    });

    it(`bẫy bảo toàn: input đóng trong 2000 ms đầu, biên 1999/2000, bước âm (${tag})`, () => {
      for (const script of [
        [
          pickCup("select_cup", "cup_id", "tall"),
          tick(1999),
          pickCup("select_cup", "cup_id", "tall"),
          tick(1),
          pickCup("select_cup", "cup_id", "tall"),
          pickCup("select_cup", "cup_id", "wide"),
          pickCup("select_cup", "cup_id", "small"),
        ],
        [
          tick(-500),
          pickCup("select_cup", "cup_id", "small"),
          tick(2400),
          pickCup("select_cup", "cup_id", "small"),
          tick(1),
          pickCup("select_cup", "cup_id", "small"),
          pickCup("select_cup", "cup_id", "tall"),
        ],
        [tick(0), tick(2000), pickCup("select_cup", "cup_id", "tall")],
      ] satisfies TimedStep[][]) {
        const { legacy, primitive, compareState, demoMs } = buildPour(
          SAME_TRAP,
          allowRetry
        );
        expect(demoMs).toBe(2000);
        expect(primitive.isAcceptingInput()).toBe(false);
        expectSameTimedRun("bảo toàn", legacy, primitive, script, compareState);
      }
    });

    for (const [name, content] of [
      ["mốc chung", POUR_SHARED],
      ["mốc riêng từng cốc", POUR_EXPLICIT],
      ["mốc là dung tích", POUR_CAPACITY],
    ] as const) {
      it(`pour_to_mark (${name}): rót bằng delta/fill_units, chọn, xác nhận (${tag})`, () => {
        const { legacy, primitive, compareState } = buildPour(
          content,
          allowRetry
        );
        const first = required(content.cups[0], "cốc 1").cup_id;
        const second = required(content.cups[1], "cốc 2").cup_id;
        const goal = (cup: GT032Cup): number =>
          cup.target_units ?? content.target_units ?? cup.capacity_units;
        const c1 = required(content.cups[0], "cốc 1");
        const c2 = required(content.cups[1], "cốc 2");
        const script: TimedStep[] = [
          ...JUNK,
          act("confirm_pour", {}),
          pour(first, 0),
          pour(first, Number.NaN),
          pour(first, "x"),
          pour("khong-co", 1),
          pour("", 1),
          pour(null, -1),
          pour(first, 0.4),
          pour(first, 100),
          pour(first, -100),
          act("adjust_cup", { cup_id: first, fill_units: 99 }),
          act("adjust_cup", { cup_id: first, fill_units: -1 }),
          act("adjust_cup", { cup_id: first, fill_units: 1.5 }),
          act("adjust_cup", { cup_id: first, fill_units: c1.fill_units }),
          act("pour_cup", { id: second, delta: 2 }),
          act("select_cup", { cup_id: first }),
          pour(null, 1),
          pour(null, 1),
          pickCup("select_cup", "cup_id", "khong-co"),
          act("show_hint", {}),
          act("confirm_pour", {}),
          tick(10),
          act("adjust_cup", { cup_id: first, fill_units: goal(c1) }),
          act("confirm_pour", {}),
          act("adjust_cup", { cup_id: second, fill_units: goal(c2) }),
          act("confirm_pour", {}),
          act("confirm_pour", {}),
        ];
        expectSameTimedRun(name, legacy, primitive, script, compareState);
      });
    }

    it(`pour_to_mark: rót/xác nhận không id nhắm cốc CHƯA đúng đầu tiên, không phải cốc đầu (${tag})`, () => {
      // Cốc đầu đã ở vạch: cách chọn "cốc chưa đúng đầu tiên" mới phân biệt được với "cốc đầu"
      // (review đợt G: đột biến lọt vì mọi fixture có cốc đầu chưa đúng).
      const content = pourContent(
        "pour_to_mark",
        [
          { id: "full", shape: "standard", capacity: 6, fill: 4 },
          { id: "low", shape: "standard", capacity: 8, fill: 1 },
        ],
        { target: 4 }
      );
      const { legacy, primitive, compareState } = buildPour(
        content,
        allowRetry
      );
      expectSameTimedRun(
        "pour không id",
        legacy,
        primitive,
        [
          act("confirm_pour", {}),
          pour(null, 1),
          act("confirm_pour", {}),
          pour(null, 2),
          act("confirm_pour", {}),
        ],
        compareState
      );
    });

    it(`ngẫu nhiên tất định: mọi dạng câu hỏi × ${FUZZ} kịch bản (${tag})`, () => {
      for (const [index, content] of [
        MORE,
        LESS,
        SAME_TRAP,
        SAME_PLAIN,
        MORE_TIE,
        POUR_SHARED,
        POUR_EXPLICIT,
        POUR_CAPACITY,
      ].entries()) {
        const ids = content.cups.map((c) => c.cup_id);
        const gen = (r: Rand): GameAction => {
          const id = r.pick([...ids, "khong-co", ""]);
          switch (r.int(9)) {
            case 0:
            case 1:
              return pickCup(
                r.pick([
                  "select_cup",
                  "tap_cup",
                  "choose_cup",
                  "select_option",
                ]),
                r.pick(["cup_id", "id", "option_id"]),
                id
              );
            case 2:
            case 3:
              return pour(
                r.chance(0.3) ? null : id,
                r.pick([0, 1, -1, 2, -2, 0.4, 50, -50, Number.NaN])
              );
            case 4:
              return act(r.pick(["adjust_cup", "pour_cup"]), {
                cup_id: id,
                fill_units: r.pick([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 1.5, -1]),
              });
            case 5:
            case 6:
              return act("confirm_pour", {});
            case 7:
              return act("show_hint", {});
            default:
              return r.pick(JUNK);
          }
        };
        fuzzSameRun(
          `pour q${index} ${tag}`,
          FUZZ,
          () => buildPour(content, allowRetry),
          gen
        );
      }
    });
  }
});

/** Cốc nào đúng ngay từ mức nước ban đầu của câu hỏi so sánh. */
function isCorrectInitially(content: GT032Content, cup: GT032Cup): boolean {
  const fills = content.cups.map((c) => c.fill_units);
  switch (content.question_type) {
    case "more":
      return cup.fill_units === Math.max(...fills);
    case "less":
      return cup.fill_units === Math.min(...fills);
    default:
      return fills.filter((f) => f === cup.fill_units).length >= 2;
  }
}
