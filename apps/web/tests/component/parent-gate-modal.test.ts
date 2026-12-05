// @vitest-environment happy-dom
import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ParentGateModal from "~/components/parent-gate-modal.vue";
import { resetActiveParentGateModal } from "~/composables/play/parent-gate-state";
import {
  clearParentGateTelemetryRecords,
  getParentGateTelemetryRecords,
  sanitizeParentGatePayload,
} from "~/composables/play/use-play-telemetry";

vi.mock("~/composables/use-csrf-fetch", () => ({
  useCsrfHeaders: () => ({
    headers: () => ({ "x-csrf-token": "test-token" }),
  }),
}));

const fetchMock = vi.fn();
const CHALLENGE_REGEX = /(\d+)\s*[x×*]\s*(\d+)/;
const WHITESPACE_REGEX = /\s+/g;

describe("ParentGateModal — khoá tin cậy tách theo mode & telemetry (Task #260 C2, #294 S3)", () => {
  beforeEach(() => {
    sessionStorage.clear();
    resetActiveParentGateModal();
    clearParentGateTelemetryRecords();
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({
      challenge_id: "srv-1",
      factor_a: 3,
      factor_b: 4,
      challenge_payload: "server_payload",
    });
    (globalThis as { $fetch?: typeof fetchMock }).$fetch = fetchMock;
  });

  it("đường clientOnly ghi trust vào khoá riêng `pg_client_trusted_until`", async () => {
    const wrapper = mount(ParentGateModal, {
      props: { clientOnly: true },
      attachTo: document.body,
      global: { stubs: { UIcon: true } },
    });
    await wrapper.vm.$nextTick();

    // Đố toán sinh tại client: đọc luôn hai thừa số đang hiện để trả lời đúng.
    const text = wrapper.text();
    const match = CHALLENGE_REGEX.exec(text.replace(WHITESPACE_REGEX, " "));
    expect(match, `không tìm thấy đố toán trong: ${text}`).not.toBeNull();
    const expected = Number(match?.[1]) * Number(match?.[2]);

    const input = wrapper.find("input");
    await input.setValue(String(expected));
    await input.trigger("keyup.enter");
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted("verified")).toBeTruthy();
    expect(sessionStorage.getItem("pg_client_trusted_until")).not.toBeNull();
    expect(sessionStorage.getItem("pg_server_trusted_until")).toBeNull();
    wrapper.unmount();
  });

  it("Ca âm: trust của client đã có + clientOnly=false → Cấm — NEVER đi tắt, vẫn gọi challenge server", async () => {
    sessionStorage.setItem(
      "pg_client_trusted_until",
      String(Date.now() + 5 * 60 * 1000)
    );

    const wrapper = mount(ParentGateModal, {
      props: { clientOnly: false },
      attachTo: document.body,
      global: { stubs: { UIcon: true } },
    });
    await wrapper.vm.$nextTick();
    await Promise.resolve();

    expect(wrapper.emitted("verified")).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/users/parent-gate/challenge",
      expect.objectContaining({ method: "POST" })
    );
    wrapper.unmount();
  });

  it("Ca âm: trust của CHÍNH đường server cũng Cấm — NEVER đi tắt (token HMAC không tự sinh được)", async () => {
    sessionStorage.setItem(
      "pg_server_trusted_until",
      String(Date.now() + 5 * 60 * 1000)
    );

    const wrapper = mount(ParentGateModal, {
      props: { clientOnly: false },
      attachTo: document.body,
      global: { stubs: { UIcon: true } },
    });
    await wrapper.vm.$nextTick();
    await Promise.resolve();

    expect(wrapper.emitted("verified")).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it("Ca âm: sai 3 lần thì khoá, đóng rồi mở lại VẪN khoá (spec §5, BR-PGT-03)", async () => {
    const wrapper = mount(ParentGateModal, {
      props: { clientOnly: true },
      attachTo: document.body,
      global: { stubs: { UIcon: true } },
    });
    await wrapper.vm.$nextTick();

    const input = wrapper.find("input");
    for (let i = 0; i < 3; i++) {
      // 1 luôn sai: đố toán là tích hai thừa số trong [2, 9].
      await input.setValue("1");
      await input.trigger("keyup.enter");
      await wrapper.vm.$nextTick();
    }

    const failures = wrapper.emitted("parent_gate_failed") ?? [];
    expect(failures).toHaveLength(3);
    expect(failures.at(-1)).toEqual(["locked_3_attempts"]);

    const lockUntil = Number(sessionStorage.getItem("pg_client_lock_until"));
    expect(lockUntil).toBeGreaterThan(Date.now());
    wrapper.unmount();

    // Mở lại: khoá sống trong sessionStorage nên vẫn còn hiệu lực.
    const reopened = mount(ParentGateModal, {
      props: { clientOnly: true },
      attachTo: document.body,
      global: { stubs: { UIcon: true } },
    });
    await reopened.vm.$nextTick();
    expect(reopened.text()).toContain("giây");
    reopened.unmount();
  });

  it("phát parent_gate_shown, parent_gate_passed, parent_gate_failed và không chứa đáp án (spec §5, BR-PGT-07)", async () => {
    const wrapper = mount(ParentGateModal, {
      props: { clientOnly: true, trigger: "switch_profile" },
      attachTo: document.body,
      global: { stubs: { UIcon: true } },
    });
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted("parent_gate_shown")).toEqual([
      [{ trigger: "switch_profile" }],
    ]);

    const input = wrapper.find("input");
    // Lần 1 nhập sai (1)
    await input.setValue("1");
    await input.trigger("keyup.enter");
    await wrapper.vm.$nextTick();

    // Lần 2 nhập đúng
    const text = wrapper.text();
    const match = CHALLENGE_REGEX.exec(text.replace(WHITESPACE_REGEX, " "));
    const expected = Number(match?.[1]) * Number(match?.[2]);
    await input.setValue(String(expected));
    await input.trigger("keyup.enter");
    await wrapper.vm.$nextTick();

    const records = getParentGateTelemetryRecords();
    expect(records.map((r) => r.event_name)).toEqual([
      "parent_gate_shown",
      "parent_gate_failed",
      "parent_gate_passed",
    ]);
    expect(records[0]?.payload).toEqual({ trigger: "switch_profile" });
    expect(records[1]?.payload).toEqual({ attempts: 1 });
    expect(records[2]?.payload).toEqual({ attempts: 2 });

    // BR-PGT-07: Cấm chứa câu trả lời hoặc thừa số trong telemetry
    for (const rec of records) {
      expect(rec.payload).not.toHaveProperty("answer");
      expect(rec.payload).not.toHaveProperty("factor_a");
      expect(rec.payload).not.toHaveProperty("factor_b");
    }

    const sanitized = sanitizeParentGatePayload("parent_gate_passed", {
      attempts: 1,
      answer: 12,
      factor_a: 3,
      factor_b: 4,
    });
    expect(sanitized).toEqual({ attempts: 1 });
    wrapper.unmount();
  });

  it("BR-PGT-05: chỉ một modal cổng hoạt động tại một thời điểm trên một tab", async () => {
    const first = mount(ParentGateModal, {
      props: { clientOnly: true },
      attachTo: document.body,
      global: { stubs: { UIcon: true } },
    });
    await first.vm.$nextTick();

    const second = mount(ParentGateModal, {
      props: { clientOnly: true },
      attachTo: document.body,
      global: { stubs: { UIcon: true } },
    });
    await second.vm.$nextTick();

    expect(first.find('[role="dialog"]').exists()).toBe(true);
    expect(second.find('[role="dialog"]').exists()).toBe(false);
    expect(second.emitted("cancel")).toHaveLength(1);

    second.unmount();
    first.unmount();
  });

  it("requireFresh=true: bỏ qua trust 5 phút của clientOnly, luôn sinh câu đố mới (child-safety-privacy 3.1)", async () => {
    sessionStorage.setItem(
      "pg_client_trusted_until",
      String(Date.now() + 5 * 60 * 1000)
    );

    const wrapper = mount(ParentGateModal, {
      props: { clientOnly: true, requireFresh: true },
      attachTo: document.body,
      global: { stubs: { UIcon: true } },
    });
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted("verified")).toBeUndefined();
    const text = wrapper.text().replace(WHITESPACE_REGEX, " ");
    const match = CHALLENGE_REGEX.exec(text);
    expect(
      match,
      `phải sinh câu đố mới thay vì đi tắt: ${text}`
    ).not.toBeNull();

    const expected = Number(match?.[1]) * Number(match?.[2]);
    const input = wrapper.find("input");
    await input.setValue(String(expected));
    await input.trigger("keyup.enter");
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted("verified")).toBeTruthy();
    wrapper.unmount();
  });

  it("nhập rồi xoá trắng input không gửi đáp án rỗng (0) lên kiểm tra", async () => {
    const wrapper = mount(ParentGateModal, {
      props: { clientOnly: true },
      attachTo: document.body,
      global: { stubs: { UIcon: true } },
    });
    await wrapper.vm.$nextTick();

    const input = wrapper.find("input");
    await input.setValue("5");
    await input.setValue("");
    await wrapper.vm.$nextTick();

    const confirmBtn = wrapper
      .findAll("button")
      .find((b) => b.text().includes("Xác nhận"));
    expect(confirmBtn?.attributes("disabled")).toBeDefined();

    await input.trigger("keyup.enter");
    await wrapper.vm.$nextTick();
    expect(wrapper.emitted("parent_gate_failed")).toBeUndefined();
    wrapper.unmount();
  });
});
