import type { GameAction } from "@mindkid/kernel";
import { describe, expect, it } from "vitest";
import type { Gesture } from "#src/interaction";
import type {
  ConceptSegment,
  ConceptStep,
  IntroSegmentEvent,
} from "#src/primitives/intro/concept-rules";
import { IntroPrimitive } from "#src/primitives/intro/intro-primitive";
import {
  INTRO_PROMPT_SETTLE_TIMEOUT_MS,
  type IntroSpeechRequest,
  type IntroVoice,
} from "#src/primitives/intro/intro-voice";
import { AudioController } from "#src/systems/audio-controller";
import type { TeacherVoiceText } from "#src/systems/teacher-voice";
import { GT000_FIXTURES } from "#src/templates/GT-000/fixtures";
import { GT000_STORY_LINE, GT000Session } from "#src/templates/GT-000/session";
import { STEP_PROMPT_SETTLE_TIMEOUT_MS } from "#src/templates/GT-000/step-renderers";
import type {
  GT000Content,
  GT000Difficulty,
  GT000Segment,
  GT000Step,
} from "#src/templates/GT-000/template";
import { makeRand, type Rand } from "./parity-fuzz";
import { act, legacyDispatch, required } from "./parity-harness";

/**
 * Test tương đương PHẦN GIỌNG ĐỌC + PHÂN ĐOẠN của `intro/concept` ≡ GT-000 (6.2 lát 4 bù): cùng
 * chuỗi action, bước thời gian, SỰ KIỆN GIỌNG (đọc xong / bị cắt) và cử chỉ (chạm thẻ, nút) vào
 * `GT000Session` thật (Audio GIẢ có kịch bản, không `Date.now`/`Math.random`/DOM) và `IntroPrimitive`
 * (voice GIẢ cùng kịch bản), so từng bước: phán quyết, thắng, trạng thái nội bộ (khoá giọng
 * `stepPromptPending`, `cardHeard`, bước, phân đoạn, khám phá, hoãn, lỗi, recall), yêu cầu đọc
 * (số lần, thứ tự, lời dẫn) và sự kiện phân đoạn của telemetry.
 *
 * KHÔNG phủ (xem `legacy-map.ts`): chuỗi mp3 -> TTS -> tín hiệu thị giác của adapter, `toAction`
 * cho chạm chọn vật/nối cặp (hình học + chọn-rồi-nối), render, telemetry ngoài `intro_segment_*`
 * (`intro_step_*`, `intro_echo_*`, `tts_unavailable`).
 */

// --- Audio giả cho legacy ------------------------------------------------------------------

type VoiceMode = "manual" | "sync" | "sync-spoke" | "unavailable";

interface SpokenCall {
  readonly text: TeacherVoiceText;
}

/** Giọng giả có kịch bản: khớp hợp đồng `AudioController.speakPrompt` (cắt lượt trước -> `onEnd`). */
class ScriptedAudio extends AudioController {
  readonly calls: SpokenCall[] = [];
  mode: VoiceMode = "manual";
  private current: (() => void) | null = null;

  private interrupt(): void {
    const previous = this.current;
    this.current = null;
    previous?.();
  }

  override speakPrompt(
    text: TeacherVoiceText,
    onEnd?: () => void,
    fallbackVisualCue?: () => void
  ): boolean {
    this.interrupt();
    this.calls.push({ text });
    if (this.mode === "unavailable") {
      fallbackVisualCue?.();
      onEnd?.();
      return false;
    }
    if (this.mode === "sync" || this.mode === "sync-spoke") {
      onEnd?.();
      return this.mode === "sync-spoke";
    }
    let ended = false;
    this.current = () => {
      if (!ended) {
        ended = true;
        onEnd?.();
      }
    };
    return true;
  }

  override stopAll(): void {
    this.interrupt();
  }

  override dispose(): void {
    this.interrupt();
  }

  finish(): void {
    this.interrupt();
  }
}

class VoiceGT000 extends GT000Session {
  override readonly audio = new ScriptedAudio();
}

// --- Voice giả cho primitive -----------------------------------------------------------------

class ScriptedVoice implements IntroVoice {
  readonly requests: IntroSpeechRequest[] = [];
  mode: VoiceMode = "manual";
  private current: (() => void) | null = null;

  private interrupt(): void {
    const previous = this.current;
    this.current = null;
    previous?.();
  }

  speak(request: IntroSpeechRequest, onEnd: () => void): boolean {
    this.interrupt();
    this.requests.push(request);
    if (this.mode === "unavailable") {
      onEnd();
      return false;
    }
    if (this.mode === "sync" || this.mode === "sync-spoke") {
      onEnd();
      return this.mode === "sync-spoke";
    }
    let ended = false;
    this.current = () => {
      if (!ended) {
        ended = true;
        onEnd();
      }
    };
    return true;
  }

  stop(): void {
    this.interrupt();
  }

  finish(): void {
    this.interrupt();
  }
}

// --- Nội dung --------------------------------------------------------------------------------

const fixture = required(GT000_FIXTURES[0], "fixture GT-000");

const present = (id: string, narration?: string): GT000Step => ({
  action: "present",
  target_asset_id: id,
  ...(narration === undefined ? {} : { narration_line: narration }),
});
const echo = (id: string, repeat: number, line?: string): GT000Step => ({
  action: "echo",
  target_asset_id: id,
  repeat_count: repeat,
  ...(line === undefined ? {} : { prompt_line: line }),
});
const recognise = (id: string, others: string[], line?: string): GT000Step => ({
  action: "recognise",
  target_asset_id: id,
  distractor_asset_ids: others,
  ...(line === undefined ? {} : { prompt_line: line }),
});
const link = (source: string, target: string, line?: string): GT000Step => ({
  action: "link",
  source_asset_id: source,
  target_asset_id: target,
  ...(line === undefined ? {} : { prompt_line: line }),
});
const recall = (id: string, options: string[], line?: string): GT000Step => ({
  action: "recall",
  target_asset_id: id,
  option_asset_ids: options,
  ...(line === undefined ? {} : { prompt_line: line }),
});

const FLAT_STEPS: GT000Step[] = [
  present("num_1", "Đây là một"),
  echo("num_2", 2, "Nói theo hai"),
  recognise("num_1", ["num_2", "num_3"], "Chỉ số một"),
  link("num_1", "num_2", "Nối một với hai"),
  present("num_3"),
  recognise("num_3", ["num_1"]),
  recall("num_3", ["num_3", "num_1"], "Số mấy"),
];

const SEGMENTS: GT000Segment[] = [
  {
    segment_id: "seg_a",
    asset_ids: ["num_1", "num_2"],
    is_review: false,
    scene_cue: "  Cảnh một  ",
    milestone_line: "Xong phần một",
    steps: [
      present("num_1", "Đây là một"),
      echo("num_2", 2, "Nói theo hai"),
      recognise("num_1", ["num_2"], "Chỉ số một"),
      link("num_1", "num_2", "Nối"),
      recall("num_1", ["num_1", "num_2"], "Số mấy"),
    ],
  },
  {
    segment_id: "seg_b",
    asset_ids: ["num_2", "num_3"],
    is_review: false,
    scene_cue: "Cảnh hai",
    milestone_line: "   ",
    steps: [
      present("num_3"),
      recognise("num_3", ["num_1"]),
      recall("num_3", ["num_3", "num_2"]),
    ],
  },
  {
    segment_id: "seg_c",
    asset_ids: ["num_1", "num_2", "num_3"],
    is_review: true,
    steps: [
      present("num_2"),
      recognise("num_2", ["num_3"], "Chỉ số hai"),
      recall("num_2", ["num_2", "num_1"], "Số hai là gì"),
    ],
  },
];

const FLAT_CONTENT: GT000Content = {
  ...fixture.content,
  steps: FLAT_STEPS,
  segments: undefined,
  requires_reintro: true,
};

const SEGMENT_CONTENT: GT000Content = {
  ...fixture.content,
  steps: undefined,
  segments: SEGMENTS,
  requires_reintro: true,
};

const HOOK_CONTENT: GT000Content = {
  ...SEGMENT_CONTENT,
  story_context: {
    theme_code: "forest",
    guide_character: "owl",
    hook_line: "Chuyện của cô Cú",
  },
};

function toPrimitiveStep(step: GT000Step): ConceptStep {
  switch (step.action) {
    case "present":
      return {
        action: "present",
        targetId: step.target_asset_id,
        narrationLine: step.narration_line,
      };
    case "echo":
      return {
        action: "echo",
        targetId: step.target_asset_id,
        repeatCount: step.repeat_count,
        promptLine: step.prompt_line,
      };
    case "recognise":
      return {
        action: "recognise",
        targetId: step.target_asset_id,
        distractorIds: step.distractor_asset_ids,
        promptLine: step.prompt_line,
      };
    case "link":
      return {
        action: "link",
        sourceId: step.source_asset_id,
        targetId: step.target_asset_id,
        promptLine: step.prompt_line,
      };
    case "recall":
      return {
        action: "recall",
        targetId: step.target_asset_id,
        optionIds: step.option_asset_ids,
        promptLine: step.prompt_line,
      };
    default:
      return step satisfies never;
  }
}

function toPrimitiveSegment(seg: GT000Segment): ConceptSegment {
  return {
    id: seg.segment_id,
    steps: seg.steps.map(toPrimitiveStep),
    isReview: seg.is_review,
    sceneCue: seg.scene_cue,
    milestoneLine: seg.milestone_line,
    assetCount: seg.asset_ids.length,
  };
}

interface ResumeSources {
  /** Tham số dựng session (`initialResumeSegmentIndex`). */
  readonly initial?: number;
  readonly difficulty?: number;
  readonly content?: number;
}

interface Pair {
  readonly legacy: VoiceGT000;
  readonly audio: ScriptedAudio;
  readonly primitive: IntroPrimitive;
  readonly voice: ScriptedVoice;
}

function buildPair(
  baseContent: GT000Content,
  resume: ResumeSources = {},
  mode: VoiceMode = "manual"
): Pair {
  const content: GT000Content =
    resume.content === undefined
      ? baseContent
      : { ...baseContent, resume_segment_index: resume.content };
  const difficulty: GT000Difficulty = {
    ...fixture.difficulty,
    ...(resume.difficulty === undefined
      ? {}
      : { resume_segment_index: resume.difficulty }),
  };
  const legacy = new VoiceGT000(
    content,
    difficulty,
    0,
    undefined,
    resume.initial
  );
  legacy.audio.mode = mode;
  legacy.prepareRound("3-4");
  const voice = new ScriptedVoice();
  voice.mode = mode;
  const resolved = resume.initial ?? resume.difficulty ?? resume.content;
  const storyLine = legacy.storyLine();
  const primitive = new IntroPrimitive(
    content.segments
      ? {
          variant: "concept",
          segments: content.segments.map(toPrimitiveSegment),
          requiresReintro: content.requires_reintro,
          resumeSegment: resolved,
          storyLine,
        }
      : {
          variant: "concept",
          steps: required(content.steps, "steps").map(toPrimitiveStep),
          requiresReintro: content.requires_reintro,
          storyLine,
        },
    { voice }
  );
  return { legacy, audio: legacy.audio, primitive, voice };
}

// --- So sánh từng bước -----------------------------------------------------------------------------

type Op =
  | { readonly op: "act"; readonly action: GameAction }
  | { readonly op: "tick"; readonly ms: number }
  | { readonly op: "finish" }
  | { readonly op: "cardTap" }
  | { readonly op: "commit"; readonly intent?: string }
  | { readonly op: "loa" }
  | { readonly op: "mode"; readonly mode: VoiceMode };

const intent = (value: string): Op => ({
  op: "act",
  action: act("commit", { intent: value }),
});
const pick = (id: string): Op => ({
  op: "act",
  action: act("tap_item", { item_id: id, asset_id: id }),
});
const linkOp = (source: string, target: string): Op => ({
  op: "act",
  action: act("tap_item", { source_id: source, target_id: target }),
});
const tickOp = (ms: number): Op => ({ op: "tick", ms });
const FINISH: Op = { op: "finish" };
const CARD_TAP: Op = { op: "cardTap" };
const LOA: Op = { op: "loa" };

function readFlag(target: object, key: string): boolean {
  return Reflect.get(target, key) === true;
}

/** Ô bỏ trống (`undefined`) = chỉ so độ dài: lời mặc định theo nhãn chất liệu là việc của adapter. */
function expectParts(
  where: string,
  actual: readonly string[],
  expected: readonly (string | undefined)[]
): void {
  expect(actual.length, `${where} số đoạn`).toBe(expected.length);
  for (const [i, want] of expected.entries()) {
    if (want !== undefined) {
      expect(actual[i], `${where} đoạn ${i}`).toBe(want);
    }
  }
}

function expectedParts(request: IntroSpeechRequest): (string | undefined)[] {
  switch (request.kind) {
    case "card":
      return [...request.leadIn, request.line];
    case "prompt":
      return request.line === undefined
        ? [...request.leadIn]
        : [...request.leadIn, request.line];
    case "target-then-ask":
      return [undefined];
    case "replay-prompt":
      return [request.line];
    default:
      return request.kind satisfies never;
  }
}

function partsOf(text: TeacherVoiceText): string[] {
  return typeof text === "string" ? [text] : [...text];
}

function segmentEventsOf(
  events: readonly IntroSegmentEvent[],
  flat: boolean
): Record<string, string | number | boolean | null | undefined>[] {
  return events.map((event) => {
    if (event.kind === "segment_started") {
      return {
        name: "intro_segment_started",
        segment_id: event.segmentId,
        segment_index: event.segmentIndex,
        is_review: event.isReview,
        ...(flat ? {} : { asset_count: event.assetCount }),
      };
    }
    return {
      name: "intro_segment_completed",
      segment_id: event.segmentId,
      segment_index: event.segmentIndex,
      miss_count: event.missCount,
    };
  });
}

class Run {
  readonly pair: Pair;
  private readonly label: string;
  private readonly flat: boolean;
  private checkedCalls = 0;
  private opIndex = 0;

  constructor(label: string, pair: Pair, flat: boolean) {
    this.label = label;
    this.pair = pair;
    this.flat = flat;
    this.compare("khởi tạo");
  }

  private get legacy(): VoiceGT000 {
    return this.pair.legacy;
  }

  private get primitive(): IntroPrimitive {
    return this.pair.primitive;
  }

  private cardStep(): boolean {
    const step = this.legacy.steps[this.legacy.currentStepIndex];
    return step?.action === "present" || step?.action === "echo";
  }

  private tapCard(): Gesture | null {
    const entity = this.legacy.getView().entities[0];
    return entity ? { type: "tap", x: entity.x, y: entity.y, timeMs: 0 } : null;
  }

  private dispatchBoth(action: GameAction | null, where: string): void {
    if (!action) {
      return;
    }
    const expected = legacyDispatch(this.legacy, action);
    expect(this.primitive.dispatch(action), `${where} phán quyết`).toEqual(
      expected
    );
    expect(this.primitive.checkWinCondition(), `${where} thắng`).toBe(
      this.legacy.checkWinCondition()
    );
  }

  run(ops: readonly Op[]): this {
    for (const op of ops) {
      this.step(op);
    }
    return this;
  }

  step(op: Op): void {
    const where = `${this.label} #${this.opIndex++} ${JSON.stringify(op)}`;
    switch (op.op) {
      case "act":
        this.dispatchBoth(op.action, where);
        break;
      case "tick":
        this.legacy.update(op.ms);
        this.primitive.tick(op.ms);
        break;
      case "finish":
        this.pair.audio.finish();
        this.pair.voice.finish();
        break;
      case "loa":
        this.legacy.replayStepAudio();
        this.primitive.replayStepVoice();
        break;
      case "mode":
        this.pair.audio.mode = op.mode;
        this.pair.voice.mode = op.mode;
        break;
      case "commit": {
        const gesture: Gesture =
          op.intent === undefined
            ? { type: "commit", timeMs: 0 }
            : { type: "commit", timeMs: 0, intent: op.intent };
        const expected = this.legacy.toAction(gesture);
        const actual = this.primitive.commitGestureAction(op.intent);
        expect(actual, `${where} action nút`).toEqual(expected);
        if (this.legacy.isAcceptingInput()) {
          this.dispatchBoth(actual, where);
        }
        break;
      }
      case "cardTap": {
        const gesture = this.tapCard();
        if (!(gesture && this.cardStep() && this.legacy.isAcceptingInput())) {
          break;
        }
        const expected = this.legacy.toAction(gesture);
        const actual = this.primitive.cardTapAction();
        expect(actual, `${where} action chạm thẻ`).toEqual(expected);
        this.dispatchBoth(actual, where);
        break;
      }
      default:
        op satisfies never;
    }
    this.compare(where);
  }

  compare(where: string): void {
    const { legacy, primitive, audio, voice } = this.pair;
    const rules = primitive.steps;
    expect(rules.stepIndex, `${where} bước`).toBe(legacy.currentStepIndex);
    expect(rules.segmentIndex, `${where} phân đoạn`).toBe(
      legacy.currentSegmentIndex
    );
    expect(rules.segmentStepIndex, `${where} bước trong phân đoạn`).toBe(
      legacy.currentSegmentStepIndex
    );
    expect(rules.exploredCount, `${where} nghe lại thẻ`).toBe(
      legacy.exploredCount
    );
    expect(rules.deferredIds, `${where} vật hoãn`).toEqual(
      legacy.deferredAssetIds
    );
    expect(rules.isPromptPending, `${where} khoá câu hỏi`).toBe(
      readFlag(legacy, "stepPromptPending")
    );
    expect(rules.isCardHeard, `${where} thẻ đã nghe`).toBe(
      readFlag(legacy, "cardHeard")
    );
    expect(rules.isAdvancePending, `${where} chờ tiến`).toBe(
      readFlag(legacy, "advancePending")
    );
    expect(primitive.isAcceptingInput(), `${where} nhận input`).toBe(
      legacy.isAcceptingInput()
    );
    expect(primitive.checkWinCondition(), `${where} thắng`).toBe(
      legacy.checkWinCondition()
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
      `${where} recall`
    ).toEqual(legacy.recallAnswers);

    // Yêu cầu đọc: cùng số lần, cùng thứ tự, cùng lời dẫn.
    expect(voice.requests.length, `${where} số lần đọc`).toBe(
      audio.calls.length
    );
    for (let i = this.checkedCalls; i < audio.calls.length; i++) {
      const request = required(voice.requests[i], "yêu cầu đọc");
      const call = required(audio.calls[i], "lần đọc legacy");
      expectParts(
        `${where} lần đọc ${i}`,
        partsOf(call.text),
        expectedParts(request)
      );
      const step = legacy.steps[request.stepIndex];
      expect(step?.action, `${where} hành động lần đọc ${i}`).toBe(
        request.action
      );
      expect(step?.target_asset_id, `${where} đích lần đọc ${i}`).toBe(
        request.targetId
      );
    }
    this.checkedCalls = audio.calls.length;

    const legacyEvents = legacy
      .getTelemetry()
      .events.filter(
        (e) =>
          e.event_name === "intro_segment_started" ||
          e.event_name === "intro_segment_completed"
      )
      .map((e) => {
        const data = Object.fromEntries(
          Object.entries(e.data ?? {}).filter(
            ([key]) => !(this.flat && key === "asset_count")
          )
        );
        return { name: e.event_name, ...data };
      });
    expect(
      segmentEventsOf(rules.segmentEvents, this.flat),
      `${where} sự kiện phân đoạn`
    ).toEqual(legacyEvents);
  }
}

function run(
  label: string,
  content: GT000Content,
  ops: readonly Op[],
  resume: ResumeSources = {},
  mode: VoiceMode = "manual"
): Run {
  const pair = buildPair(content, resume, mode);
  return new Run(label, pair, content.segments === undefined).run(ops);
}

// --- Kịch bản viết tay -----------------------------------------------------------------------------

describe("hằng số", () => {
  it("trần chờ câu hỏi đọc xong của primitive = của legacy (12 giây)", () => {
    expect(INTRO_PROMPT_SETTLE_TIMEOUT_MS).toBe(STEP_PROMPT_SETTLE_TIMEOUT_MS);
    expect(INTRO_PROMPT_SETTLE_TIMEOUT_MS).toBe(12_000);
  });
});

describe("intro/concept giọng đọc ≡ GT-000: khoá câu hỏi (BR-E000-12)", () => {
  const toRecognise: Op[] = [
    intent("advance"),
    intent("advance"),
    intent("advance"),
  ];
  // flat: present, echo, recognise ... => bước 2 là recognise (có prompt_line).

  it("vào bước recognise khi giọng đang đọc thì khóa input, đọc xong thì mở", () => {
    const r = run("khoá", FLAT_CONTENT, [
      FINISH,
      intent("advance"),
      FINISH,
      intent("advance"),
    ]);
    expect(r.pair.primitive.steps.isPromptPending).toBe(true);
    expect(r.pair.primitive.isAcceptingInput()).toBe(false);
    r.run([pick("num_1")]);
    expect(r.pair.primitive.steps.stepIndex).toBe(2);
    r.run([FINISH]);
    expect(r.pair.primitive.isAcceptingInput()).toBe(true);
    r.run([pick("num_1")]);
    expect(r.pair.primitive.steps.stepIndex).toBe(3);
  });

  it("quá trần 12 giây thì tự mở khoá, 11.999 ms thì chưa", () => {
    const r = run("trần", FLAT_CONTENT, [
      FINISH,
      intent("advance"),
      FINISH,
      intent("advance"),
      tickOp(11_999),
    ]);
    expect(r.pair.primitive.isAcceptingInput()).toBe(false);
    r.run([tickOp(1)]);
    expect(r.pair.primitive.isAcceptingInput()).toBe(true);
    r.run([pick("num_1")]);
    expect(r.pair.primitive.steps.stepIndex).toBe(3);
  });

  it("thời gian chờ cộng dồn qua nhiều tick, tick 0 và âm không phá", () => {
    run("cộng dồn", FLAT_CONTENT, [
      ...toRecognise.slice(0, 0),
      FINISH,
      intent("advance"),
      FINISH,
      intent("advance"),
      tickOp(5000),
      tickOp(0),
      tickOp(-3000),
      tickOp(5000),
      tickOp(4999),
      tickOp(1),
      tickOp(1),
    ]);
  });

  it("input đang khoá thì nút Lui bị chặn tới khi mở khoá", () => {
    const r = run("chặn lui", FLAT_CONTENT, [
      FINISH,
      intent("advance"),
      FINISH,
      intent("advance"),
      intent("prev"),
    ]);
    expect(r.pair.primitive.steps.stepIndex).toBe(2);
    r.run([FINISH, intent("prev")]);
    expect(r.pair.primitive.steps.stepIndex).toBe(1);
  });

  it("lượt đọc cũ bị cắt bởi lượt mới không mở khoá câu hỏi (token cũ)", () => {
    const r = run("token cũ", FLAT_CONTENT, [
      FINISH,
      intent("advance"),
      FINISH,
      intent("advance"),
      tickOp(12_000),
    ]);
    expect(r.pair.primitive.isAcceptingInput()).toBe(true);
    // chọn sai: lượt "đọc đích" cắt lượt câu hỏi cũ, onEnd của lượt cũ phải bị bỏ qua
    r.run([pick("num_2")]);
    expect(r.pair.primitive.steps.isPromptPending).toBe(true);
    expect(r.pair.primitive.isAcceptingInput()).toBe(false);
    run("token cũ 2", FLAT_CONTENT, [
      FINISH,
      intent("advance"),
      FINISH,
      intent("advance"),
      LOA,
      FINISH,
      pick("num_1"),
    ]);
  });

  it("bước không có câu hỏi và không có lời dẫn thì không khoá (recognise không prompt_line)", () => {
    const content: GT000Content = {
      ...FLAT_CONTENT,
      steps: [present("num_1"), recognise("num_1", ["num_2"])],
    };
    const r = run("không lời", content, [FINISH, intent("advance")]);
    expect(r.pair.primitive.isAcceptingInput()).toBe(true);
    expect(r.pair.voice.requests.length).toBe(1);
  });

  it("bước không có câu hỏi nhưng có lời dẫn (khung chuyện) vẫn khoá và đọc lời dẫn", () => {
    const content: GT000Content = {
      ...FLAT_CONTENT,
      steps: [recognise("num_1", ["num_2"]), present("num_1")],
    };
    const r = run("lời dẫn", content, []);
    expect(r.pair.primitive.steps.isPromptPending).toBe(true);
    expect(r.pair.voice.requests[0]?.leadIn).toEqual([GT000_STORY_LINE]);
    r.run([FINISH, pick("num_1")]);
  });

  it("chọn sai: đọc lại đích rồi hỏi lại, khoá tới khi hỏi xong", () => {
    const r = run("sai", FLAT_CONTENT, [
      FINISH,
      intent("advance"),
      FINISH,
      intent("advance"),
      FINISH,
      pick("num_2"),
    ]);
    expect(r.pair.primitive.steps.isPromptPending).toBe(true);
    expect(r.pair.voice.requests.at(-1)?.kind).toBe("target-then-ask");
    r.run([FINISH]);
    expect(r.pair.voice.requests.at(-1)?.kind).toBe("prompt");
    expect(r.pair.primitive.steps.isPromptPending).toBe(true);
    r.run([FINISH, pick("num_1")]);
    expect(r.pair.primitive.steps.stepIndex).toBe(3);
  });

  it("sai nhiều lần: hoãn vật khi requires_reintro, ghi lỗi từng lần", () => {
    run("hoãn", FLAT_CONTENT, [
      FINISH,
      intent("advance"),
      FINISH,
      intent("advance"),
      FINISH,
      pick("num_2"),
      FINISH,
      FINISH,
      pick("num_3"),
      FINISH,
      FINISH,
      pick("num_2"),
      FINISH,
      FINISH,
    ]);
  });

  it("nối sai đọc lại đích rồi hỏi lại, nối đúng đi tiếp", () => {
    run("nối", FLAT_CONTENT, [
      FINISH,
      intent("advance"),
      FINISH,
      intent("advance"),
      FINISH,
      pick("num_1"),
      FINISH,
      linkOp("num_1", "num_3"),
      FINISH,
      FINISH,
      linkOp("num_1", "num_2"),
      FINISH,
    ]);
  });

  it("recall sai: bước vẫn tiến sau một nhịp tick, nhịp tick cũng tính chờ giọng", () => {
    const toRecall: Op[] = [
      FINISH,
      intent("advance"),
      FINISH,
      intent("advance"),
      FINISH,
      pick("num_1"),
      FINISH,
      linkOp("num_1", "num_2"),
      FINISH,
      intent("advance"),
      FINISH,
      pick("num_3"),
      FINISH,
      pick("num_3"),
      FINISH,
    ];
    run("recall sai", FLAT_CONTENT, [
      ...toRecall,
      pick("num_1"),
      tickOp(16),
      tickOp(16),
    ]);
    run("recall sai không finish", FLAT_CONTENT, [
      ...toRecall.slice(0, 14),
      pick("num_1"),
      tickOp(5000),
      tickOp(7000),
    ]);
    run("recall đúng", FLAT_CONTENT, [...toRecall, pick("num_3"), tickOp(16)]);
  });
});

describe("intro/concept giọng đọc ≡ GT-000: thứ tự tick", () => {
  it("bước tiến hoãn (recall sai) chạy trước, bước mới nhận luôn deltaMs của cùng nhịp", () => {
    const content: GT000Content = {
      ...FLAT_CONTENT,
      steps: [
        recall("num_3", ["num_3", "num_1"], "Số mấy"),
        recognise("num_1", ["num_2"], "Chỉ số một"),
        present("num_1"),
      ],
    };
    const r = run("tick thứ tự", content, [
      FINISH,
      pick("num_1"),
      tickOp(12_000),
    ]);
    // bước recognise vào trong tick, nhận 12 giây ngay nhịp đó: mở khoá luôn
    expect(r.pair.primitive.steps.stepIndex).toBe(1);
    expect(r.pair.primitive.isAcceptingInput()).toBe(true);
  });
});

describe("intro/concept: cổng giọng không tuân hợp đồng vẫn an toàn", () => {
  /** Giọng lười: `stop` không gọi `onEnd`, lưu mọi `onEnd` để gọi muộn/gọi đôi. */
  class LazyVoice implements IntroVoice {
    readonly ends: (() => void)[] = [];
    readonly requests: IntroSpeechRequest[] = [];
    speak(request: IntroSpeechRequest, onEnd: () => void): boolean {
      this.requests.push(request);
      this.ends.push(onEnd);
      return true;
    }
    stop(): void {
      // không làm gì
    }
  }
  const steps: ConceptStep[] = [
    { action: "present", targetId: "num_1" },
    {
      action: "recognise",
      targetId: "num_1",
      distractorIds: ["num_2"],
      promptLine: "Chỉ số một",
    },
  ];

  it("onEnd muộn của thẻ ở bước trước không đánh dấu đã nghe ở bước sau", () => {
    const voice = new LazyVoice();
    const p = new IntroPrimitive(
      { variant: "concept", steps, requiresReintro: false },
      { voice }
    );
    const staleCardEnd = required(voice.ends[0], "onEnd thẻ");
    p.dispatch(act("commit", { intent: "advance" }));
    expect(p.steps.stepIndex).toBe(1);
    staleCardEnd();
    expect(p.steps.isCardHeard).toBe(false);
    expect(p.steps.isPromptPending).toBe(true);
  });

  it("onEnd muộn của câu hỏi cũ không mở khoá lượt hỏi sau chọn sai", () => {
    const voice = new LazyVoice();
    const p = new IntroPrimitive(
      { variant: "concept", steps, requiresReintro: false },
      { voice }
    );
    p.dispatch(act("commit", { intent: "advance" }));
    const askEnd = required(voice.ends.at(-1), "onEnd câu hỏi");
    p.tick(12_000);
    p.dispatch(act("tap_item", { item_id: "num_2", asset_id: "num_2" }));
    expect(p.steps.isPromptPending).toBe(true);
    askEnd();
    expect(p.steps.isPromptPending).toBe(true);
  });

  it("onEnd của lượt đọc đích gọi hai lần chỉ hỏi lại một lần", () => {
    const voice = new LazyVoice();
    const p = new IntroPrimitive(
      { variant: "concept", steps, requiresReintro: false },
      { voice }
    );
    p.dispatch(act("commit", { intent: "advance" }));
    p.tick(12_000);
    p.dispatch(act("tap_item", { item_id: "num_2", asset_id: "num_2" }));
    const targetEnd = required(voice.ends.at(-1), "onEnd đọc đích");
    const before = voice.requests.length;
    targetEnd();
    targetEnd();
    expect(voice.requests.length).toBe(before + 1);
    expect(voice.requests.at(-1)?.kind).toBe("prompt");
  });
});

describe("intro/concept giọng đọc ≡ GT-000: thẻ đã nghe (BR-E000-14)", () => {
  it("present: chạm thẻ khi đang đọc chỉ nghe lại, đọc xong mới sang bước", () => {
    const r = run("present", FLAT_CONTENT, [CARD_TAP, CARD_TAP]);
    expect(r.pair.primitive.steps.stepIndex).toBe(0);
    expect(r.pair.primitive.steps.isCardHeard).toBe(false);
    r.run([FINISH]);
    expect(r.pair.primitive.steps.isCardHeard).toBe(true);
    r.run([CARD_TAP]);
    expect(r.pair.primitive.steps.stepIndex).toBe(1);
  });

  it("lượt đọc bị nghe lại cắt không tính là đã nghe xong bước mới", () => {
    const r = run("cắt", FLAT_CONTENT, [FINISH, CARD_TAP]);
    expect(r.pair.primitive.steps.stepIndex).toBe(1);
    expect(r.pair.primitive.steps.isCardHeard).toBe(false);
    r.run([CARD_TAP, LOA, LOA, FINISH, CARD_TAP]);
  });

  it("echo: chạm thẻ đã nghe thì chấm xong, giữ payload item", () => {
    run("echo", FLAT_CONTENT, [
      FINISH,
      intent("advance"),
      CARD_TAP,
      FINISH,
      CARD_TAP,
    ]);
  });

  it("echo: nghe lại tối đa repeat_count lần", () => {
    run("echo replay", FLAT_CONTENT, [
      FINISH,
      intent("advance"),
      FINISH,
      intent("replay"),
      FINISH,
      intent("replay"),
      FINISH,
      intent("replay"),
      FINISH,
      intent("advance"),
    ]);
  });

  it("present: nghe lại bằng intent replay tính khám phá và đọc lại thẻ", () => {
    const r = run("khám phá", FLAT_CONTENT, [
      intent("replay"),
      FINISH,
      intent("replay"),
      FINISH,
    ]);
    expect(r.pair.primitive.steps.exploredCount).toBe(2);
  });

  it("nút Loa: thẻ đọc lại thẻ, bước khác đọc lại câu hỏi mà không khoá", () => {
    run("loa", FLAT_CONTENT, [
      LOA,
      FINISH,
      intent("advance"),
      LOA,
      FINISH,
      intent("advance"),
      FINISH,
      LOA,
      FINISH,
      LOA,
      pick("num_1"),
    ]);
  });

  it("nút Tiếp/Lui/Nghe lại (cử chỉ commit) với và không có intent", () => {
    run("commit", FLAT_CONTENT, [
      { op: "commit" },
      FINISH,
      { op: "commit", intent: "advance" },
      { op: "commit", intent: "prev" },
      { op: "commit", intent: "replay" },
      FINISH,
      { op: "commit", intent: "advance" },
    ]);
  });

  it("chưa từng yêu cầu đọc (không có giọng, bước đầu không card) thì chạm thẻ bị nuốt", () => {
    const content: GT000Content = {
      ...FLAT_CONTENT,
      steps: [recognise("num_1", ["num_2"], "Chỉ số một"), present("num_1")],
    };
    run("nuốt", content, [CARD_TAP, FINISH, pick("num_1"), CARD_TAP]);
  });
});

describe("intro/concept giọng đọc ≡ GT-000: chế độ giọng", () => {
  const WALK: Op[] = [
    CARD_TAP,
    CARD_TAP,
    intent("advance"),
    intent("advance"),
    pick("num_2"),
    pick("num_1"),
    linkOp("num_1", "num_2"),
    intent("advance"),
    pick("num_3"),
    pick("num_3"),
    tickOp(16),
    tickOp(16),
  ];

  for (const mode of ["sync", "sync-spoke", "unavailable"] as const) {
    it(`giọng ${mode}: onEnd đồng bộ, input không bị khoá`, () => {
      const r = run(`giọng ${mode}`, FLAT_CONTENT, WALK, {}, mode);
      expect(r.pair.primitive.isAcceptingInput()).toBe(true);
    });
  }

  it("đổi chế độ giọng giữa chừng", () => {
    run("đổi giọng", FLAT_CONTENT, [
      FINISH,
      { op: "mode", mode: "sync" },
      intent("advance"),
      intent("advance"),
      { op: "mode", mode: "manual" },
      pick("num_2"),
      FINISH,
      { op: "mode", mode: "unavailable" },
      FINISH,
      pick("num_2"),
      { op: "mode", mode: "manual" },
      intent("advance"),
    ]);
  });
});

describe("intro/concept giọng đọc ≡ GT-000: phân đoạn, lời dẫn, tiếp tục bài dở", () => {
  const SEG_A_TO_B: Op[] = [
    FINISH,
    intent("advance"),
    FINISH,
    intent("advance"),
    FINISH,
    pick("num_1"),
    FINISH,
    linkOp("num_1", "num_2"),
    FINISH,
    pick("num_1"),
    FINISH,
  ];

  it("đi hết các phân đoạn: lời mốc, lời dẫn cảnh, sự kiện phân đoạn", () => {
    const r = run("phân đoạn", SEGMENT_CONTENT, [
      ...SEG_A_TO_B,
      FINISH,
      intent("advance"),
      FINISH,
      pick("num_3"),
      FINISH,
      pick("num_3"),
      FINISH,
      intent("advance"),
      FINISH,
      pick("num_2"),
      FINISH,
      pick("num_2"),
    ]);
    expect(r.pair.primitive.checkWinCondition()).toBe(true);
    expect(r.pair.primitive.steps.segmentEvents.map((e) => e.kind)).toEqual([
      "segment_started",
      "segment_completed",
      "segment_started",
      "segment_completed",
      "segment_started",
      "segment_completed",
    ]);
  });

  it("lời dẫn: khung chuyện + lời dẫn cảnh (đã cắt khoảng trắng) ở bước đầu, một lần", () => {
    const r = run("lời dẫn đầu", SEGMENT_CONTENT, [FINISH]);
    expect(r.pair.voice.requests[0]?.leadIn).toEqual([
      GT000_STORY_LINE,
      "Cảnh một",
    ]);
    r.run([intent("prev"), FINISH, intent("replay"), FINISH]);
    for (const request of r.pair.voice.requests.slice(1)) {
      expect(request.leadIn).toEqual([]);
    }
  });

  it("lời mốc rỗng sau cắt không được đọc; lời mốc có chữ đọc trước phân đoạn kế", () => {
    const r = run("lời mốc", SEGMENT_CONTENT, SEG_A_TO_B);
    const first = r.pair.voice.requests.at(-1);
    expect(first?.leadIn).toEqual(["Xong phần một", "Cảnh hai"]);
  });

  it("khung chuyện lấy hook_line của nội dung khi có", () => {
    const r = run("hook", HOOK_CONTENT, [FINISH]);
    expect(r.pair.voice.requests[0]?.leadIn).toEqual([
      "Chuyện của cô Cú",
      "Cảnh một",
    ]);
  });

  it("quay lại phân đoạn trước: con trỏ phân đoạn đồng bộ, lời dẫn không đọc lại", () => {
    run("lùi phân đoạn", SEGMENT_CONTENT, [
      ...SEG_A_TO_B,
      FINISH,
      intent("prev"),
      FINISH,
      intent("prev"),
      FINISH,
      intent("prev"),
      FINISH,
      intent("advance"),
      FINISH,
      intent("advance"),
      FINISH,
      intent("advance"),
    ]);
  });

  const resumes: ResumeSources[] = [
    {},
    { initial: 1 },
    { initial: 2 },
    { difficulty: 1 },
    { content: 2 },
    { initial: 1, difficulty: 2, content: 0 },
    { difficulty: 2, content: 1 },
    { initial: 0, difficulty: 2 },
    { initial: 3 },
    { initial: 99 },
    { initial: -1 },
    { initial: 1.5 },
    { difficulty: 5, content: 1 },
  ];
  for (const resume of resumes) {
    it(`tiếp tục bài dở ${JSON.stringify(resume)}`, () => {
      const r = run(
        `resume ${JSON.stringify(resume)}`,
        SEGMENT_CONTENT,
        [FINISH, intent("advance"), FINISH, intent("prev"), FINISH],
        resume
      );
      // khung chuyện chỉ đọc ở bước 0 của bài: bắt đầu giữa chừng thì không có
      if (r.pair.legacy.currentSegmentIndex > 0 || r.pair.voice.requests[0]) {
        expect(r.pair.primitive.steps.segmentCount).toBe(3);
      }
    });
  }

  it("bắt đầu giữa chừng: khung chuyện không đọc, lời dẫn cảnh của phân đoạn đó vẫn đọc", () => {
    const r = run("giữa chừng", SEGMENT_CONTENT, [], { initial: 1 });
    expect(r.pair.voice.requests[0]?.leadIn).toEqual(["Cảnh hai"]);
    expect(r.pair.primitive.steps.stepIndex).toBe(5);
  });

  it("steps phẳng một phân đoạn ngầm seg_1", () => {
    const r = run("phẳng", FLAT_CONTENT, [FINISH, intent("advance")]);
    expect(r.pair.primitive.steps.segmentCount).toBe(1);
    expect(r.pair.primitive.steps.segmentEvents[0]).toMatchObject({
      kind: "segment_started",
      segmentId: "seg_1",
    });
  });
});

// --- Fuzz tất định -----------------------------------------------------------------------------------

const ASSETS = ["num_1", "num_2", "num_3", "khong-co"];
const INTENTS = ["advance", "replay", "prev"];
const MODES: VoiceMode[] = [
  "manual",
  "manual",
  "manual",
  "sync",
  "unavailable",
];

function genOp(rand: Rand): Op {
  const roll = rand.next();
  if (roll < 0.1) {
    return intent(rand.pick(INTENTS));
  }
  if (roll < 0.2) {
    return pick(rand.pick(ASSETS));
  }
  if (roll < 0.25) {
    return linkOp(rand.pick(ASSETS), rand.pick(ASSETS));
  }
  if (roll < 0.45) {
    return FINISH;
  }
  if (roll < 0.58) {
    return tickOp(rand.pick([0, 16, 100, 4000, 12_000, -50, 11_999]));
  }
  if (roll < 0.7) {
    return CARD_TAP;
  }
  if (roll < 0.78) {
    return LOA;
  }
  if (roll < 0.86) {
    return rand.chance(0.5)
      ? { op: "commit", intent: rand.pick(INTENTS) }
      : { op: "commit" };
  }
  if (roll < 0.9) {
    return { op: "mode", mode: rand.pick(MODES) };
  }
  return { op: "act", action: act("khong_biet", { item_id: "x" }) };
}

describe("intro/concept giọng đọc ≡ GT-000: fuzz tất định", () => {
  const variants: {
    name: string;
    content: GT000Content;
    resume: ResumeSources;
  }[] = [
    { name: "phẳng", content: FLAT_CONTENT, resume: {} },
    { name: "phân đoạn", content: SEGMENT_CONTENT, resume: {} },
    { name: "hook", content: HOOK_CONTENT, resume: {} },
    { name: "resume 1", content: SEGMENT_CONTENT, resume: { initial: 1 } },
    { name: "resume 2", content: SEGMENT_CONTENT, resume: { content: 2 } },
  ];
  for (const variant of variants) {
    it(`${variant.name}: 60 kịch bản x 70 bước`, () => {
      for (let seed = 1; seed <= 60; seed++) {
        const rand = makeRand(seed * 7919 + variant.name.length);
        const pair = buildPair(variant.content, variant.resume);
        const r = new Run(
          `${variant.name} seed ${seed}`,
          pair,
          variant.content.segments === undefined
        );
        for (let i = 0; i < 70; i++) {
          r.step(genOp(rand));
        }
      }
    });
  }
});

describe("intro/concept: hợp đồng zod của phân đoạn", () => {
  const base = {
    variant: "concept" as const,
    requiresReintro: false,
  };
  const seg = (id: string): ConceptSegment => ({
    id,
    steps: [{ action: "present", targetId: "a" }],
    isReview: false,
  });

  it("khai cả steps lẫn segments, hoặc không khai gì, đều bị từ chối", () => {
    expect(
      () =>
        new IntroPrimitive({
          ...base,
          steps: [{ action: "present", targetId: "a" }],
          segments: [seg("s1")],
        })
    ).toThrow();
    expect(() => new IntroPrimitive({ ...base, steps: [] })).toThrow();
  });

  it("id phân đoạn trùng, startStep với segments bị từ chối", () => {
    expect(
      () => new IntroPrimitive({ ...base, segments: [seg("s"), seg("s")] })
    ).toThrow();
    expect(
      () => new IntroPrimitive({ ...base, segments: [seg("s1")], startStep: 1 })
    ).toThrow();
  });

  it("resumeSegment NaN bị zod từ chối (legacy rơi về 0): lệch có chủ ý, fail closed", () => {
    expect(
      () =>
        new IntroPrimitive({
          ...base,
          segments: [seg("s1"), seg("s2")],
          resumeSegment: Number.NaN,
        })
    ).toThrow();
  });

  it("resumeSegment lạ không báo lỗi, rơi về phân đoạn đầu như legacy", () => {
    const p = new IntroPrimitive({
      ...base,
      segments: [seg("s1"), seg("s2")],
      resumeSegment: 9,
    });
    expect(p.steps.segmentIndex).toBe(0);
  });

  it("reset đưa về đầu bài kể cả bài dở và nhật ký phân đoạn", () => {
    const voice = new ScriptedVoice();
    const p = new IntroPrimitive(
      {
        ...base,
        segments: [seg("s1"), seg("s2")],
        resumeSegment: 1,
        storyLine: "Chuyện",
      },
      { voice }
    );
    p.dispatch(act("commit", { intent: "advance" }));
    p.reset();
    expect(p.steps.segmentIndex).toBe(1);
    expect(p.steps.segmentEvents).toHaveLength(1);
    expect(p.isWon).toBe(false);
    expect(voice.requests.at(-1)?.leadIn).toEqual([]);
  });

  it("voice mặc định NO_VOICE: không khoá input", () => {
    const p = new IntroPrimitive({
      ...base,
      steps: [
        {
          action: "recognise",
          targetId: "a",
          distractorIds: ["b"],
          promptLine: "Chỉ a",
        },
      ],
    });
    expect(p.isAcceptingInput()).toBe(true);
    expect(p.steps.isPromptPending).toBe(false);
  });
});
