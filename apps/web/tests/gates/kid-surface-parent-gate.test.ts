import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "@mindkid/config/paths";
import { describe, expect, it } from "vitest";
import {
  runKidSurfaceParentGate,
  scanKidSurfaceParentGate,
} from "./kid-surface-parent-gate.ts";

describe("product-map 3.2: bảo vệ 4 chức năng người lớn trên bề mặt bé", () => {
  it("pages/play/** và components/kid/** thật không có đường trần tới route người lớn", () => {
    expect(runKidSurfaceParentGate()).toEqual([]);
  });

  it("Ca âm: fixture leaked-settings-link.vue trỏ trực tiếp /me/settings thì cổng đỏ", () => {
    const fixturePath = join(
      REPO_ROOT,
      "apps/web/tests/gates/fixtures/parent-gate-bypass/leaked-settings-link.vue"
    );
    const content = readFileSync(fixturePath, "utf8");
    const violations = scanKidSurfaceParentGate(
      content,
      "fixtures/parent-gate-bypass/leaked-settings-link.vue"
    );
    expect(violations).toHaveLength(1);
    expect(violations[0]?.route).toBe("/me/settings");
  });

  it("Ca âm: navigateTo('/pricing') và router.push('/me/subscription') không có ParentGate thì cổng đỏ", () => {
    const badVue = `<script setup lang="ts">
function go() {
  navigateTo("/pricing");
  router.push("/me/subscription");
}
</script>`;
    const violations = scanKidSurfaceParentGate(badVue, "bad.vue");
    expect(violations).toHaveLength(2);
    expect(violations.map((v) => v.route)).toEqual([
      "/pricing",
      "/me/subscription",
    ]);
  });

  it("Khi file có dùng ParentGateModal hoặc ParentLockButton thì cổng xanh", () => {
    const guardedVue = `<template>
  <ParentGateModal @verified="router.push('/me/orders')" />
</template>`;
    expect(scanKidSurfaceParentGate(guardedVue, "guarded.vue")).toEqual([]);
  });
});
