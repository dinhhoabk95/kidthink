import { PARENT_GATE_HOLD_MS } from "@mindkid/taxonomy";
import { describe, expect, it } from "vitest";
import { PARENT_LOCK_HOLD_MS } from "~/composables/play/use-parent-lock-hold";

describe("cổng phụ huynh: một nguồn thời gian giữ (task 3.2)", () => {
  it("hằng số giữ của UI khớp hằng số của logic cổng thuần", () => {
    expect(PARENT_LOCK_HOLD_MS).toBe(PARENT_GATE_HOLD_MS);
  });
});
