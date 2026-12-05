import type { GameAction } from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import { SequencePrimitive } from "#src/primitives/sequence/sequence-primitive";
import { GT034_FIXTURES } from "#src/templates/GT-034/fixtures";
import { GT034Session } from "#src/templates/GT-034/session";
import type {
  GT034Content,
  GT034Difficulty,
} from "#src/templates/GT-034/template";
import { makeRand, type Rand } from "./parity-fuzz";
import { act, required } from "./parity-harness";
import { expectSameTimedRun, type TimedStep, tick } from "./parity-timed";

/**
 * Test tương đương 6.2 lát 4: `sequence/rhythm` ≡ GT-034, PHẦN LUẬT. Cùng chuỗi `GameAction` +
 * bước thời gian vào session legacy (đường `dispatch` thật: khoá input lúc phát mẫu, chặn khi
 * thắng) và primitive, so từng bước phán quyết + thắng + trạng thái (các bước/thời điểm đã gõ,
 * số lần lệch nhịp, số lần nghe, đang phát mẫu, chỉ số/thời gian phát, hiện mẫu hình), có đủ
 * `allow_replay`, `replay_limit`, nhịp độ, nhịp nghỉ, biên dung sai (đúng bằng/hơn 1 ms, sau mỗi
 * lần nới), biên hết phát mẫu (từng ms quanh `độ dài x một phách`) và bước thời gian âm.
 *
 * KHÔNG phủ: âm thanh (phát mẫu, tiếng gõ, tiếng thắng/sai: `SFXEngine` không có trong Node),
 * `toAction` (cử chỉ -> nhạc cụ), phát mẫu gợi ý (hint level 3), hình bóng bóng nhảy, render,
 * telemetry. Những thứ đó không đổi phán quyết hay trạng thái luật.
 */

const FUZZ = 120;
const BAND_TOLERANCE_MS = 160;

interface Case {
  readonly name: string;
  readonly content: GT034Content;
  readonly difficulty: GT034Difficulty;
}

/** 12 bước, 4 nhạc cụ, có nhịp nghỉ, nhịp độ nhanh nhất. */
const LONG: Case = {
  name: "dài 12 bước có nghỉ",
  content: {
    prompt: "Gõ lại nhé",
    instruments: ["a", "b", "c", "d"].map((id, i) => ({
      instrument_id: id,
      asset: { kind: "emoji", ref: "🥁" },
      freq: 200 + i * 100,
    })),
    target_pattern: [
      "a",
      "b",
      null,
      "a",
      "b",
      null,
      "c",
      "d",
      "c",
      "d",
      "a",
      null,
    ],
    tempo_bpm: 120,
  },
  difficulty: {
    item_count: 4,
    pattern_length: 12,
    instrument_count: 4,
    tempo_bpm: 120,
    allow_replay: true,
    replay_limit: 2,
    hint_after_ms: 10_000,
  },
};

const CASES: Case[] = [
  ...GT034_FIXTURES.map((fx, i) => ({
    name: `fixture ${i}`,
    content: fx.content,
    difficulty: fx.difficulty,
  })),
  LONG,
];

interface Variant {
  readonly tag: string;
  readonly allowReplay: boolean;
  readonly replayLimit: number;
}

const VARIANTS: Variant[] = [
  { tag: "allow_replay=true limit=3", allowReplay: true, replayLimit: 3 },
  { tag: "allow_replay=false limit=3", allowReplay: false, replayLimit: 3 },
  { tag: "allow_replay=true limit=1", allowReplay: true, replayLimit: 1 },
];

function build(c: Case, v: Variant) {
  const difficulty: GT034Difficulty = {
    ...c.difficulty,
    allow_replay: v.allowReplay,
    replay_limit: v.replayLimit,
  };
  const legacy = new GT034Session(c.content, difficulty);
  legacy.prepareRound("5-6");
  const primitive = new SequencePrimitive({
    variant: "rhythm",
    instruments: c.content.instruments.map((i) => ({ id: i.instrument_id })),
    pattern: c.content.target_pattern,
    tempoBpm: difficulty.tempo_bpm,
    toleranceMs: BAND_TOLERANCE_MS,
    replayLimit: v.replayLimit,
    allowReplay: v.allowReplay,
  });
  const rhythm = required(primitive.rhythm, "luật nhịp");
  const compareState = (where: string): void => {
    expect(rhythm.getSteps(), `${where} bước đã gõ`).toEqual(legacy.userSteps);
    expect(rhythm.timingMisses, `${where} lệch nhịp`).toBe(legacy.timingMisses);
    expect(rhythm.replaysUsed, `${where} lần nghe`).toBe(legacy.replaysUsed);
    expect(rhythm.isPlayingPattern, `${where} đang phát`).toBe(
      legacy.isPlayingPattern
    );
    expect(rhythm.activePlayingIndex, `${where} chỉ số phát`).toBe(
      legacy.activePlayingIndex
    );
    expect(rhythm.playbackElapsedSec, `${where} thời gian phát`).toBe(
      legacy.playbackElapsedSec
    );
    expect(rhythm.showsVisualPattern, `${where} hiện mẫu hình`).toBe(
      legacy.showVisualPattern
    );
    expect(primitive.isAcceptingInput(), `${where} nhận input`).toBe(
      legacy.isAcceptingInput()
    );
    expect(primitive.isWon, `${where} thắng`).toBe(legacy.checkWinCondition());
  };
  return { legacy, primitive, compareState };
}

const tap = (id: string, timeMs?: number | null, type = "tap_instrument") =>
  act(
    type,
    timeMs === undefined
      ? { instrument_id: id }
      : { instrument_id: id, time_ms: timeMs }
  );
const rest = (timeMs?: number) =>
  act("tap_rest", timeMs === undefined ? {} : { time_ms: timeMs });

function steps(c: Case): readonly (string | null)[] {
  return c.content.target_pattern;
}

/** Gõ cả mẫu: bước thứ `i` ở thời điểm `start + i * beat + jitter(i)`. */
function playAll(
  c: Case,
  beat: number,
  start: number,
  jitter: (i: number) => number = () => 0
): GameAction[] {
  return steps(c).map((id, i) => {
    const t = start + i * beat + jitter(i);
    return id === null ? rest(t) : tap(id, t);
  });
}

describe("sequence/rhythm ≡ GT-034", () => {
  for (const v of VARIANTS) {
    for (const c of CASES) {
      const label = `${c.name} (${v.tag})`;
      const beat = (60 / c.difficulty.tempo_bpm) * 1000;
      const len = c.content.target_pattern.length;
      const playMs = len * beat;
      const ids = c.content.instruments.map((i) => i.instrument_id);
      const wrongId = required(
        ids.find((id) => id !== c.content.target_pattern[0]),
        "nhạc cụ khác"
      );

      it(`${label}: gõ đúng nhịp thắng ngay, không cần nghe mẫu`, () => {
        const { legacy, primitive, compareState } = build(c, v);
        expectSameTimedRun(
          `đúng ${label}`,
          legacy,
          primitive,
          [...playAll(c, beat, 0), tap(wrongId, 0)],
          compareState
        );
        expect(primitive.isWon).toBe(true);
      });

      it(`${label}: biên dung sai đúng bằng / hơn 1 ms, sau mỗi lần lệch dung sai nới (+50%)`, () => {
        for (const widen of [0, 1, 2, 3, 4]) {
          for (const over of [-1, 0, 1]) {
            const { legacy, primitive, compareState } = build(c, v);
            const script: TimedStep[] = [];
            const misses = Math.min(widen, 4);
            for (let m = 0; m < misses; m++) {
              script.push(
                ...playAll(c, beat, 0, (i) =>
                  i === 1 ? BAND_TOLERANCE_MS * (1 + m * 0.5) + 1 : 0
                ),
                tick(playMs + 1),
                tick(playMs + 1)
              );
            }
            const tol = BAND_TOLERANCE_MS * (1 + Math.min(misses, 3) * 0.5);
            script.push(
              ...playAll(c, beat, 100, (i) => (i === 1 ? tol + over : 0))
            );
            expectSameTimedRun(
              `dung sai ${label} nới ${widen} lệch ${over}`,
              legacy,
              primitive,
              script,
              compareState
            );
          }
        }
      });

      it(`${label}: gõ sai nội dung, undo, xoá dãy, nộp thủ công`, () => {
        const { legacy, primitive, compareState } = build(c, v);
        const right = playAll(c, beat, 0);
        const script: TimedStep[] = [
          act("khong_biet", {}),
          act("submit_sequence", {}),
          act("undo_beat", {}),
          act("clear_sequence", {}),
          act("tap_instrument", {}),
          act("tap_instrument", null),
          tap("khong-co", 0),
          act("tap_item", { id: wrongId, time_ms: Number.NaN }),
          act("tap", { instrument_id: 5, id: wrongId }),
          act("tap", { instrument_id: null, id: wrongId, time_ms: 10 }),
          act("tap", { instrument_id: "", id: wrongId }),
          act("undo", {}),
          act("undo_step", {}),
          act("clear_sequence", {}),
          ...right.slice(0, len - 1),
          act("submit", {}),
          act("undo_beat", {}),
          tap(wrongId, 0),
          tick(10),
          ...right.slice(len - 1),
          act("submit_sequence", {}),
          tick(playMs),
          act("clear_sequence", {}),
          ...right,
          act("submit", {}),
        ];
        expectSameTimedRun(
          `sai ${label}`,
          legacy,
          primitive,
          script,
          compareState
        );
      });

      it(`${label}: nghe mẫu khoá input, biên hết phát từng ms, vượt số lần nghe`, () => {
        for (const around of [-2, -1, 0, 1, 2]) {
          const { legacy, primitive, compareState } = build(c, v);
          const script: TimedStep[] = [];
          for (let r = 0; r < v.replayLimit + 2; r++) {
            script.push(
              act(
                ["play_pattern", "replay_pattern", "listen"][r % 3] ?? "listen",
                {}
              ),
              tap(wrongId, 0),
              tick(beat),
              tap(wrongId, 0),
              tick(playMs - beat + around),
              tap(wrongId, 0),
              tick(1),
              tick(0),
              tick(-5),
              tap(wrongId, 1)
            );
          }
          script.push(
            act("show_hint", {}),
            act("play_pattern", {}),
            ...playAll(c, beat, 0)
          );
          expectSameTimedRun(
            `nghe ${label} quanh ${around}`,
            legacy,
            primitive,
            script,
            compareState
          );
        }
      });

      it(`${label}: sai nhịp nhiều lần (xoá dãy, tự phát lại, bỏ chấm nhịp từ lần thứ ba)`, () => {
        const { legacy, primitive, compareState } = build(c, v);
        const script: TimedStep[] = [];
        for (let round = 0; round < 6; round++) {
          script.push(
            ...playAll(c, beat, round * 10_000, (i) =>
              i === 2 ? 3 * BAND_TOLERANCE_MS : 0
            ),
            tick(playMs),
            tick(playMs),
            tick(playMs)
          );
        }
        expectSameTimedRun(
          `sai nhịp ${label}`,
          legacy,
          primitive,
          script,
          compareState
        );
      });

      it(`${label}: gõ nghỉ khi mẫu không có nhịp nghỉ (chỉ phán quyết, không ghi bước)`, () => {
        const { legacy, primitive, compareState } = build(c, v);
        const hasRest = c.content.target_pattern.includes(null);
        const script: TimedStep[] = [
          rest(0),
          act("rest", {}),
          ...playAll(c, beat, 0).slice(0, 2),
          rest(beat * 2),
          ...playAll(c, beat, 0).slice(2),
        ];
        expectSameTimedRun(
          `nghỉ ${label}`,
          legacy,
          primitive,
          script,
          compareState
        );
        expect(
          hasRest || primitive.rhythm?.getSteps().includes(null) !== true
        ).toBe(true);
      });

      it(`${label}: thiếu time_ms thì không chấm nhịp (chỉ chấm nội dung)`, () => {
        const { legacy, primitive, compareState } = build(c, v);
        const script: TimedStep[] = steps(c).map((id) =>
          id === null ? rest() : tap(id)
        );
        expectSameTimedRun(
          `không giờ ${label}`,
          legacy,
          primitive,
          script,
          compareState
        );
        expect(primitive.isWon).toBe(true);
      });

      it(`${label}: ngẫu nhiên tất định ${FUZZ} kịch bản`, () => {
        const times = (r: Rand, i: number): number | null | undefined => {
          const tag = r.int(10);
          const choices: readonly (number | null | undefined)[] = [
            undefined,
            null,
            Number.NaN,
            Number.POSITIVE_INFINITY,
            i * beat,
            i * beat + BAND_TOLERANCE_MS,
            i * beat + BAND_TOLERANCE_MS + 1,
            i * beat - BAND_TOLERANCE_MS * 1.5,
            i * beat + 500,
            0,
          ];
          return choices[tag];
        };
        for (let seed = 1; seed <= FUZZ; seed++) {
          const r = makeRand(seed * 6151 + len);
          const { legacy, primitive, compareState } = build(c, v);
          const script: TimedStep[] = [];
          let clock = 0;
          for (let i = 0; i < 40; i++) {
            switch (r.int(10)) {
              case 0:
              case 1:
              case 2:
              case 3: {
                const tapIdx = r.int(len);
                const t = times(r, tapIdx);
                const base = r.pick(ids);
                const id = r.chance(0.6)
                  ? (c.content.target_pattern[tapIdx] ?? null)
                  : base;
                script.push(
                  id === null
                    ? rest(t === null || t === undefined ? undefined : t)
                    : tap(
                        id,
                        t === null ? undefined : t,
                        r.pick([
                          "tap_instrument",
                          "tap",
                          "tap_item",
                          "play_instrument",
                        ])
                      )
                );
                break;
              }
              case 4:
                script.push(
                  act(
                    r.pick([
                      "play_pattern",
                      "replay_pattern",
                      "listen",
                      "show_hint",
                    ]),
                    {}
                  )
                );
                break;
              case 5:
                script.push(
                  act(
                    r.pick([
                      "undo_beat",
                      "undo_step",
                      "undo",
                      "clear_sequence",
                      "reset",
                    ]),
                    {}
                  )
                );
                break;
              case 6:
                script.push(act(r.pick(["submit_sequence", "submit"]), {}));
                break;
              default:
                clock = r.pick([
                  0,
                  1,
                  16,
                  beat,
                  playMs - 1,
                  playMs,
                  playMs + 1,
                  -5,
                  400,
                ]);
                script.push(tick(clock));
            }
          }
          expectSameTimedRun(
            `ngẫu nhiên ${label} #${seed}`,
            legacy,
            primitive,
            script,
            compareState
          );
        }
      });
    }
  }
});
