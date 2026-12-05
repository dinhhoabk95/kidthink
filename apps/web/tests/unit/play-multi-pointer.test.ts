import {
  computeStageZones,
  createGameSessionSync,
  type EngineConfig,
  type GT001Content,
  type GT001Difficulty,
  type InputEvent,
  type PlayerZone,
  preloadGameSession,
  type TemplateGameSession,
} from "@mindkid/game-engine";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { ref } from "vue";
import { usePlayGesture } from "~/composables/play/use-play-gesture";

/** engine-kernel 4.2: nhiều con trỏ, mỗi con trỏ một người chơi. */
const CONTENT: GT001Content = {
  prompt: "Tìm quả táo màu đỏ",
  target_item: { item_id: "t", asset: { kind: "emoji", ref: "🍎" } },
  options: [
    { item_id: "ok", asset: { kind: "emoji", ref: "🍎" }, is_correct: true },
    { item_id: "bad1", asset: { kind: "emoji", ref: "🍌" }, is_correct: false },
    { item_id: "bad2", asset: { kind: "emoji", ref: "🍊" }, is_correct: false },
  ],
};
const DIFFICULTY: GT001Difficulty = {
  distractor_count: 2,
  hint_after_ms: 8000,
  allow_retry: true,
  shuffle_items: false,
};
const CONFIG: EngineConfig = {
  level_code: "GL-TEST-GT001",
  content_version: 1,
  template_code: "GT-001",
  content_pack: CONTENT,
  difficulty_params: DIFFICULTY,
  theme_id: "default",
  age_band: "3-4",
  reduced_motion: false,
  audio_enabled: false,
  layout_seed: 1,
};

function pointer(id: number, x: number, y: number, t: number): PointerEvent {
  return {
    pointerId: id,
    clientX: x,
    clientY: y,
    timeStamp: t,
  } as PointerEvent;
}

const ZONES: readonly PlayerZone[] = [
  { playerId: "a", ageProfile: "pre-k", rect: { x: 0, y: 0, w: 480, h: 540 } },
  {
    playerId: "b",
    ageProfile: "pre-k",
    rect: { x: 480, y: 0, w: 480, h: 540 },
  },
];

describe("usePlayGesture nhiều con trỏ (engine-kernel 4.2)", () => {
  beforeAll(async () => {
    await preloadGameSession("GT-001");
  });

  function build(options: {
    acceptsPlayerInput?: (id: string) => boolean;
    getPlayerZones?: () => readonly PlayerZone[];
  }) {
    const session = createGameSessionSync(
      "GT-001",
      CONFIG
    ) as TemplateGameSession;
    const zones = computeStageZones({
      logicW: 960,
      logicH: 540,
      ageBand: "3-4",
      cssPerLogic: 1,
      needsTray: false,
      needsCommit: false,
    });
    session.prepareRound("3-4", { w: 960, h: 540 }, zones.stage, undefined, 1);
    const engine = {
      activeSession: session,
      acceptingInput: true,
      scaffolding: { onMiss: vi.fn(), onSuccess: vi.fn() },
      resetScaffolding: vi.fn(),
      audio: {
        playSnapSound: vi.fn(),
        playPopCelebrateSound: vi.fn(),
        playSoftFeedbackSound: vi.fn(),
        playTapSound: vi.fn(),
        playPromptAudio: vi.fn(),
        speakPrompt: vi.fn(),
      },
      renderSystem: {
        LOGIC_WIDTH: 960,
        LOGIC_HEIGHT: 540,
        toLogicPoint: (x: number, y: number) => ({ x, y }),
      },
    };
    const events: InputEvent[] = [];
    const gesture = usePlayGesture({
      getEngine: () => engine as never,
      canvasRef: ref(null),
      onRoundWon: vi.fn(),
      getStageZones: () => zones,
      getPlayerZones: () => ZONES,
      onInputEvent: (e) => events.push(e),
      ...options,
    });
    gesture.syncView();
    return { gesture, events };
  }

  it("hai ngón đồng thời ở hai vùng cho hai sự kiện tap với playerId khác nhau", () => {
    const { gesture, events } = build({});
    gesture.handlePointerDown(pointer(1, 100, 200, 0));
    gesture.handlePointerDown(pointer(2, 700, 200, 1));
    gesture.handlePointerUp(pointer(1, 100, 200, 2));
    gesture.handlePointerUp(pointer(2, 700, 200, 3));
    expect(events.map((e) => [e.verb, e.playerId])).toEqual([
      ["tap", "a"],
      ["tap", "b"],
    ]);
    expect(
      events.every((e) => e.source === "touch" && e.confidence === 1)
    ).toBe(true);
  });

  it("ngón thứ hai trong vùng của cùng người chơi bị bỏ qua (như cũ)", () => {
    const { gesture, events } = build({});
    gesture.handlePointerDown(pointer(1, 100, 200, 0));
    gesture.handlePointerDown(pointer(2, 150, 250, 1));
    gesture.handlePointerUp(pointer(2, 150, 250, 2));
    gesture.handlePointerUp(pointer(1, 100, 200, 3));
    expect(events.map((e) => e.playerId)).toEqual(["a"]);
  });

  it("chế độ turn: ngón của người không đến lượt bị bỏ qua nhẹ", () => {
    const { gesture, events } = build({
      acceptsPlayerInput: (id) => id === "a",
    });
    gesture.handlePointerDown(pointer(2, 700, 200, 0));
    gesture.handlePointerUp(pointer(2, 700, 200, 1));
    expect(events).toEqual([]);
    gesture.handlePointerDown(pointer(1, 100, 200, 2));
    gesture.handlePointerUp(pointer(1, 100, 200, 3));
    expect(events.map((e) => e.playerId)).toEqual(["a"]);
  });

  it("lượt đổi giữa lúc nhấn và nhả: cử chỉ bị bỏ qua, không phát sự kiện", () => {
    let turn = "a";
    const { gesture, events } = build({
      acceptsPlayerInput: (id) => id === turn,
    });
    gesture.handlePointerDown(pointer(1, 100, 200, 0));
    turn = "b";
    gesture.handlePointerUp(pointer(1, 100, 200, 1));
    expect(events).toEqual([]);
  });

  it("một người chơi (không vùng): ngón thứ hai bị bỏ qua như cũ", () => {
    const { gesture, events } = build({ getPlayerZones: () => [] });
    gesture.handlePointerDown(pointer(1, 100, 200, 0));
    gesture.handlePointerDown(pointer(2, 700, 200, 1));
    gesture.handlePointerUp(pointer(2, 700, 200, 2));
    gesture.handlePointerUp(pointer(1, 100, 200, 3));
    expect(events.map((e) => [e.playerId, e.verb])).toEqual([
      ["player-1", "tap"],
    ]);
    expect(gesture.getGestureVisualState(0).isPointerDown).toBe(false);
  });

  it("pointercancel dọn đúng ngón đó; ngón người kia vẫn chạy; pointerId tái dùng được", () => {
    const { gesture, events } = build({});
    gesture.handlePointerDown(pointer(1, 100, 200, 0));
    gesture.handlePointerDown(pointer(2, 700, 200, 1));
    gesture.handlePointerCancel(pointer(1, 100, 200, 2));
    expect(gesture.getGestureVisualState(0).isPointerDown).toBe(true);
    gesture.handlePointerUp(pointer(2, 700, 200, 3));
    expect(events.map((e) => e.playerId)).toEqual(["b"]);
    expect(gesture.getGestureVisualState(0).isPointerDown).toBe(false);
    // Hệ điều hành dùng lại pointerId 1, lần này ở vùng của b.
    gesture.handlePointerDown(pointer(1, 700, 200, 4));
    gesture.handlePointerUp(pointer(1, 700, 200, 5));
    // Người a bị huỷ ngón trước đó vẫn chạm lại được.
    gesture.handlePointerDown(pointer(2, 100, 200, 6));
    gesture.handlePointerUp(pointer(2, 100, 200, 7));
    expect(events.map((e) => e.playerId)).toEqual(["b", "b", "a"]);
  });
});
