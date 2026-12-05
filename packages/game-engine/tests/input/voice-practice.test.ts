import { describe, expect, it } from "vitest";
import {
  createVoicePractice,
  currentVoiceStep,
  reduceVoicePractice,
  type VoicePracticeEvent,
  type VoicePracticeMode,
  type VoicePracticeState,
  type VoicePracticeStep,
} from "#src/input/voice-practice";

const FORBIDDEN_FIELDS = /score|audio|sample|blob/i;

const SCRIPT: readonly VoicePracticeStep[] = [
  { id: "ba", text: "ba" },
  { id: "bà", text: "bà" },
  { id: "bá", text: "bá" },
];

function run(
  mode: VoicePracticeMode,
  events: readonly VoicePracticeEvent[]
): VoicePracticeState {
  return events.reduce(reduceVoicePractice, createVoicePractice(SCRIPT, mode));
}

const ONE_TURN_WITH_MIC: readonly VoicePracticeEvent[] = [
  { type: "model-finished" },
  { type: "speech-detected" },
  { type: "adult-confirmed" },
];

const ONE_TURN_WITHOUT_MIC: readonly VoicePracticeEvent[] = [
  { type: "model-finished" },
  { type: "adult-confirmed" },
];

describe("input-voice-pronunciation: luồng nghe - nói theo - xác nhận", () => {
  it("bắt đầu ở bước nghe giọng mẫu đầu tiên", () => {
    const state = createVoicePractice(SCRIPT, "mic-level");
    expect(state.phase).toBe("listen");
    expect(currentVoiceStep(state)?.id).toBe("ba");
  });

  it("có micro: nghe -> chờ bé nói -> ghi nhận lượt nói -> người lớn xác nhận -> bước kế", () => {
    let state = createVoicePractice(SCRIPT, "mic-level");
    state = reduceVoicePractice(state, { type: "model-finished" });
    expect(state.phase).toBe("speak");
    state = reduceVoicePractice(state, { type: "speech-detected" });
    expect(state.phase).toBe("confirm");
    state = reduceVoicePractice(state, { type: "adult-confirmed" });
    expect(state.confirmedStepIds).toEqual(["ba"]);
    expect(state.phase).toBe("listen");
    expect(currentVoiceStep(state)?.id).toBe("bà");
  });

  it("micro bị từ chối: vẫn chạy trọn kịch bản chỉ nhờ người lớn xác nhận", () => {
    const events: VoicePracticeEvent[] = [
      { type: "mic-unavailable" },
      ...SCRIPT.flatMap(() => [...ONE_TURN_WITHOUT_MIC]),
    ];
    const state = run("mic-level", events);
    expect(state.phase).toBe("finished");
    expect(state.mode).toBe("adult-only");
    expect(state.confirmedStepIds).toEqual(["ba", "bà", "bá"]);
  });

  it("chế độ không micro bỏ qua bước chờ micro", () => {
    const state = run("adult-only", [{ type: "model-finished" }]);
    expect(state.phase).toBe("confirm");
  });

  it("micro mất giữa lúc chờ bé nói: chuyển sang người lớn xác nhận, không kẹt", () => {
    const state = run("mic-level", [
      { type: "model-finished" },
      { type: "mic-unavailable" },
    ]);
    expect(state.phase).toBe("confirm");
    expect(state.mode).toBe("adult-only");
  });

  it("người lớn bấm xác nhận ngay cả khi micro không bắt được tiếng bé", () => {
    const state = run("mic-level", [
      { type: "model-finished" },
      { type: "adult-confirmed" },
    ]);
    expect(state.confirmedStepIds).toEqual(["ba"]);
  });

  it("người lớn bảo nói lại thì phát lại giọng mẫu, không ghi nhận", () => {
    const state = run("mic-level", [
      { type: "model-finished" },
      { type: "speech-detected" },
      { type: "adult-retry" },
    ]);
    expect(state.phase).toBe("listen");
    expect(state.confirmedStepIds).toEqual([]);
    expect(currentVoiceStep(state)?.id).toBe("ba");
  });

  it("đi hết kịch bản thì kết thúc và bỏ qua sự kiện thừa", () => {
    const state = run(
      "mic-level",
      SCRIPT.flatMap(() => [...ONE_TURN_WITH_MIC])
    );
    expect(state.phase).toBe("finished");
    expect(currentVoiceStep(state)).toBeNull();
    expect(reduceVoicePractice(state, { type: "adult-confirmed" })).toBe(state);
  });

  it("ca âm: sự kiện sai thời điểm bị bỏ qua (xác nhận khi chưa nghe mẫu, tiếng nói khi đang nghe)", () => {
    const fresh = createVoicePractice(SCRIPT, "mic-level");
    expect(reduceVoicePractice(fresh, { type: "adult-confirmed" })).toBe(fresh);
    expect(reduceVoicePractice(fresh, { type: "speech-detected" })).toBe(fresh);
    expect(reduceVoicePractice(fresh, { type: "adult-retry" })).toBe(fresh);
  });

  it("kịch bản rỗng kết thúc ngay", () => {
    expect(createVoicePractice([], "adult-only").phase).toBe("finished");
  });

  it("không có điểm, không có âm thanh trong trạng thái (không chấm tự động)", () => {
    const state = run("mic-level", ONE_TURN_WITH_MIC);
    expect(Object.keys(state).sort()).toEqual([
      "confirmedStepIds",
      "index",
      "mode",
      "phase",
      "steps",
    ]);
    const serialized = JSON.stringify(state);
    expect(serialized).not.toMatch(FORBIDDEN_FIELDS);
  });
});
