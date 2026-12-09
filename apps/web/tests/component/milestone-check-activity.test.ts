// @vitest-environment happy-dom
import type { MilestoneCheckActivity } from "@mindkid/curriculum";
import { flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ListMilestoneObservationsResponse } from "#shared/types/curriculum-v2";
import MilestoneCheckActivityView from "~/components/curriculum/milestone-check-activity.vue";
import { resetCurriculumAudioContext } from "~/utils/curriculum-sound";

const JUDGEMENT_WORDS =
  /đúng rồi|sai rồi|chưa đúng|thử lại|điểm số|đếm ngược|hết giờ|trừ điểm|xếp hạng|yếu|kém/i;

const DIGIT = /\d/;
const CHILD_UUID = "11111111-1111-4111-8111-111111111111";
const ENDPOINT = `/api/users/children/${CHILD_UUID}/milestone-observations`;

const COMMON_STUBS = {
  UIcon: { props: ["name"], template: '<i :data-icon="name" />' },
  NuxtLink: { props: ["to"], template: '<a :href="to"><slot /></a>' },
};

const fetchMock = vi.fn();

const ACTIVITY: MilestoneCheckActivity = {
  key: "test-milestone",
  title_vi: "Quan sát lập kế hoạch",
  summary_vi: "Ghi nhận nhẹ nhàng.",
  kind: "milestone-check",
  phase: "apply-reflect",
  domain_key: "thinking-ef",
  strand_key: "planning-steps",
  age_stage: "choi-4-5",
  disposition_keys: ["persistence"],
  access_tier: "login",
  estimated_minutes: 2,
  cognitive_load: {
    object_count: 2,
    criteria_count: 1,
    step_count: 1,
    difficulty: 1,
  },
  fallback: {
    svg_shape: "star",
    palette_token: "lavender-soft",
    symbol: "📝",
    label: "Quan sát",
    audio_cue: "chime-soft",
  },
  payload: {
    domain_context_vi: "Quan sát nhẹ nhàng, không so sánh.",
    observations: [
      {
        observation_key: "tell-next-step",
        behavior_vi: "Bé nói được bước tiếp theo.",
        levels: {
          not_yet_vi: "Chưa thấy bé nói bước tiếp theo.",
          with_prompt_vi: "Bé nói khi được gợi ý.",
          confident_vi: "Bé tự nói bước tiếp theo.",
        },
      },
      {
        observation_key: "prepare-before-play",
        behavior_vi: "Bé chuẩn bị đồ trước khi chơi.",
        levels: {
          not_yet_vi: "Chưa thấy bé chuẩn bị.",
          with_prompt_vi: "Bé chuẩn bị khi nhắc.",
          confident_vi: "Bé tự chuẩn bị.",
        },
      },
    ],
  },
};

let wrapper: VueWrapper | null = null;

function mountView(
  props: { childUuid?: string | null; isGuest?: boolean } = {}
): VueWrapper {
  wrapper = mount(MilestoneCheckActivityView, {
    props: { activity: ACTIVITY, ...props },
    global: { stubs: COMMON_STUBS },
  });
  return wrapper;
}

function emptyHistory(): { child_uuid: string; observations: never[] } {
  return { child_uuid: CHILD_UUID, observations: [] };
}

describe("Seam 3 — MilestoneCheckActivity", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("$fetch", fetchMock);
    resetCurriculumAudioContext();
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = null;
    vi.unstubAllGlobals();
    resetCurriculumAudioContext();
  });

  it("guest hoặc thiếu childUuid: không gọi API, hiện lời mời đăng nhập, vẫn bấm Tiếp tục được", async () => {
    const guest = mountView({ isGuest: true, childUuid: CHILD_UUID });
    await flushPromises();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(guest.find('[data-testid="milestone-guest-invite"]').exists()).toBe(
      true
    );
    await guest
      .get('[data-testid="milestone-level-tell-next-step-confident"]')
      .trigger("click");
    expect(fetchMock).not.toHaveBeenCalled();
    expect(
      guest.find('[data-testid="milestone-saved-tell-next-step"]').exists()
    ).toBe(false);
    await guest.get('[data-testid="milestone-continue-btn"]').trigger("click");
    expect(guest.emitted("complete")).toEqual([[ACTIVITY.key]]);
    guest.unmount();

    const noChild = mountView({ isGuest: false, childUuid: null });
    await flushPromises();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(
      noChild.find('[data-testid="milestone-guest-invite"]').exists()
    ).toBe(true);
  });

  it("mỗi hành vi có 3 nút mức >= 64px với nhãn và mô tả mức; không phán xét", async () => {
    fetchMock.mockResolvedValue(emptyHistory());
    const view = mountView({ isGuest: false, childUuid: CHILD_UUID });
    await flushPromises();
    for (const level of ["not_yet", "with_prompt", "confident"]) {
      const btn = view.get(
        `[data-testid="milestone-level-tell-next-step-${level}"]`
      );
      expect(btn.classes()).toContain("min-h-16");
    }
    const text = view.text();
    expect(text).toContain("Chưa thấy");
    expect(text).toContain("Cần gợi ý");
    expect(text).toContain("Tự tin làm được");
    expect(text).toContain("Bé tự nói bước tiếp theo.");
    expect(text).not.toMatch(JUDGEMENT_WORDS);
    expect(view.find('[data-testid="milestone-guest-invite"]').exists()).toBe(
      false
    );
  });

  it("mount tải lịch sử và hiện 'Lần trước' cho đúng hoạt động", async () => {
    fetchMock.mockResolvedValue({
      child_uuid: CHILD_UUID,
      observations: [
        {
          skill_key: "thinking-ef.planning-steps.tell-next-step",
          activity_key: ACTIVITY.key,
          observation_key: "tell-next-step",
          behavior_vi: "Bé nói được bước tiếp theo.",
          level: "with_prompt",
          observed_at: "2026-12-08T03:00:00.000Z",
          note: null,
        },
        {
          skill_key: "other.skill.thing",
          activity_key: "another-activity",
          observation_key: "prepare-before-play",
          behavior_vi: "khác",
          level: "confident",
          observed_at: "2026-12-01T03:00:00.000Z",
          note: null,
        },
      ],
    });
    const view = mountView({ isGuest: false, childUuid: CHILD_UUID });
    await flushPromises();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(ENDPOINT);
    const last = view.get('[data-testid="milestone-last-tell-next-step"]');
    expect(last.text()).toContain("Lần trước: Cần gợi ý");
    expect(last.text()).toMatch(DIGIT);
    expect(
      view.find('[data-testid="milestone-last-prepare-before-play"]').exists()
    ).toBe(false);
  });

  it("chạm mức: POST đúng body, hiện trạng thái đã lưu và nút đang chọn", async () => {
    fetchMock.mockResolvedValueOnce(emptyHistory());
    const view = mountView({ isGuest: false, childUuid: CHILD_UUID });
    await flushPromises();
    fetchMock.mockResolvedValueOnce({
      child_uuid: CHILD_UUID,
      observation: {
        skill_key: "thinking-ef.planning-steps.tell-next-step",
        activity_key: ACTIVITY.key,
        observation_key: "tell-next-step",
        behavior_vi: "Bé nói được bước tiếp theo.",
        level: "confident",
        observed_at: "2026-12-09T03:00:00.000Z",
        note: null,
      },
    });
    await view
      .get('[data-testid="milestone-level-tell-next-step-confident"]')
      .trigger("click");
    await flushPromises();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1]?.[0]).toBe(ENDPOINT);
    expect(fetchMock.mock.calls[1]?.[1]).toMatchObject({
      method: "POST",
      body: {
        activity_key: ACTIVITY.key,
        observation_key: "tell-next-step",
        level: "confident",
      },
    });
    expect(
      view.get('[data-testid="milestone-saved-tell-next-step"]').text()
    ).toContain("Tự tin làm được");
    expect(
      view
        .get('[data-testid="milestone-level-tell-next-step-confident"]')
        .attributes("aria-pressed")
    ).toBe("true");
    // "Lần trước" cập nhật theo lần vừa lưu, không mâu thuẫn với "Đã lưu".
    const last = view
      .get('[data-testid="milestone-last-tell-next-step"]')
      .text();
    expect(last).toContain("Tự tin làm được");
  });

  it("GET lịch sử về muộn không ghi đè 'Lần trước' vừa lưu bằng POST", async () => {
    let resolveHistory: (value: ListMilestoneObservationsResponse) => void =
      () => undefined;
    fetchMock.mockImplementationOnce(
      () =>
        new Promise<ListMilestoneObservationsResponse>((resolve) => {
          resolveHistory = resolve;
        })
    );
    const view = mountView({ isGuest: false, childUuid: CHILD_UUID });
    fetchMock.mockResolvedValueOnce({
      child_uuid: CHILD_UUID,
      observation: {
        skill_key: "thinking-ef.planning-steps.tell-next-step",
        activity_key: ACTIVITY.key,
        observation_key: "tell-next-step",
        behavior_vi: "Bé nói được bước tiếp theo.",
        level: "confident",
        observed_at: "2026-12-09T03:00:00.000Z",
        note: null,
      },
    });
    await view
      .get('[data-testid="milestone-level-tell-next-step-confident"]')
      .trigger("click");
    await flushPromises();
    expect(
      view.get('[data-testid="milestone-last-tell-next-step"]').text()
    ).toContain("Tự tin làm được");

    resolveHistory({
      child_uuid: CHILD_UUID,
      observations: [
        {
          skill_key: "thinking-ef.planning-steps.tell-next-step",
          activity_key: ACTIVITY.key,
          observation_key: "tell-next-step",
          behavior_vi: "Bé nói được bước tiếp theo.",
          level: "not_yet",
          observed_at: "2026-12-01T03:00:00.000Z",
          note: null,
        },
      ],
    });
    await flushPromises();
    const last = view
      .get('[data-testid="milestone-last-tell-next-step"]')
      .text();
    expect(last).toContain("Lần trước: Tự tin làm được");
    expect(last).not.toContain("Chưa thấy");
  });

  it("lỗi lưu: hiện thông báo nhẹ, không hiện đã lưu, cho thử lại", async () => {
    fetchMock.mockResolvedValueOnce(emptyHistory());
    const view = mountView({ isGuest: false, childUuid: CHILD_UUID });
    await flushPromises();
    fetchMock.mockRejectedValueOnce(new Error("network"));
    await view
      .get('[data-testid="milestone-level-tell-next-step-with_prompt"]')
      .trigger("click");
    await flushPromises();
    expect(
      view.find('[data-testid="milestone-error-tell-next-step"]').exists()
    ).toBe(true);
    expect(
      view.find('[data-testid="milestone-saved-tell-next-step"]').exists()
    ).toBe(false);
    const retry = view.get(
      '[data-testid="milestone-level-tell-next-step-with_prompt"]'
    );
    expect(retry.attributes("disabled")).toBeUndefined();

    fetchMock.mockResolvedValueOnce({
      child_uuid: CHILD_UUID,
      observation: {
        skill_key: "thinking-ef.planning-steps.tell-next-step",
        activity_key: ACTIVITY.key,
        observation_key: "tell-next-step",
        behavior_vi: "Bé nói được bước tiếp theo.",
        level: "with_prompt",
        observed_at: "2026-12-09T03:00:00.000Z",
        note: null,
      },
    });
    await retry.trigger("click");
    await flushPromises();
    expect(
      view.find('[data-testid="milestone-error-tell-next-step"]').exists()
    ).toBe(false);
    expect(
      view.find('[data-testid="milestone-saved-tell-next-step"]').exists()
    ).toBe(true);
  });

  it("lỗi tải lịch sử: hiện thông báo nhẹ nhưng vẫn ghi nhận được", async () => {
    fetchMock.mockRejectedValueOnce(new Error("network"));
    const view = mountView({ isGuest: false, childUuid: CHILD_UUID });
    await flushPromises();
    expect(view.find('[data-testid="milestone-history-error"]').exists()).toBe(
      true
    );
    expect(
      view
        .get('[data-testid="milestone-level-tell-next-step-not_yet"]')
        .attributes("disabled")
    ).toBeUndefined();
  });
});
