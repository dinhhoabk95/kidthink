import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "@mindkid/config/paths";
import { describe, expect, it } from "vitest";
import {
  ACTIVITY_DIRECTIVES,
  formatPermissionsPolicy,
  NON_ACTIVITY_PLAY_SEGMENTS,
  permissionsPolicyHeader,
  permissionsPolicyRouteRules,
  RESTRICTED_DIRECTIVES,
  resolvePermissionsPolicyScope,
} from "#server/utils/permissions-policy";

const RESTRICTED_HEADER = "camera=(), microphone=(), geolocation=()";
const ACTIVITY_HEADER = "camera=(self), microphone=(self), geolocation=()";
const PERMISSIONS_POLICY_CONFIG = /permissionsPolicy:\s*\{\s*camera:\s*\[\],/;
const MICROPHONE_BLOCKED = /microphone:\s*\[\]/;
const VUE_EXTENSION = /\.vue$/;
const PLAY_PAGES_DIR = join(REPO_ROOT, "apps/web/app/pages/play");

/**
 * child-safety-privacy — "Quyền theo từng route": camera/micro chỉ ở route hoạt động,
 * trang hồ sơ và thanh toán tiếp tục chặn.
 */
describe("Permissions-Policy theo route (child-safety-privacy)", () => {
  it("định dạng khớp cú pháp header", () => {
    expect(formatPermissionsPolicy(RESTRICTED_DIRECTIVES)).toBe(
      RESTRICTED_HEADER
    );
    expect(formatPermissionsPolicy(ACTIVITY_DIRECTIVES)).toBe(ACTIVITY_HEADER);
  });

  it("route hoạt động /play/<code> cho camera và micro, không cho vị trí", () => {
    for (const path of [
      "/play/GT-001",
      "/play/GT-001/",
      "/play/GT-001?level=2",
      "/play/gt-026#x",
    ]) {
      expect(permissionsPolicyHeader(path), path).toBe(ACTIVITY_HEADER);
    }
  });

  it("route hồ sơ và thanh toán chặn camera và micro", () => {
    for (const path of [
      "/me",
      "/me/children/abc/edit",
      "/me/children/create",
      "/me/subscription",
      "/me/orders/123",
      "/me/settings/privacy",
      "/pricing",
      "/login",
      "/",
    ]) {
      expect(permissionsPolicyHeader(path), path).toBe(RESTRICTED_HEADER);
    }
  });

  it("API (kể cả thanh toán) luôn chặn", () => {
    for (const path of [
      "/api/guest/health",
      "/api/guest/webhooks/payments/vnpay",
      "/api/play/GT-001",
    ]) {
      expect(permissionsPolicyHeader(path), path).toBe(RESTRICTED_HEADER);
    }
  });

  it("trang tĩnh dưới /play không phải hoạt động nên bị chặn", () => {
    for (const segment of NON_ACTIVITY_PLAY_SEGMENTS) {
      expect(resolvePermissionsPolicyScope(`/play/${segment}`)).toBe(
        "restricted"
      );
    }
    expect(resolvePermissionsPolicyScope("/play")).toBe("restricted");
    expect(resolvePermissionsPolicyScope("/play/")).toBe("restricted");
    expect(resolvePermissionsPolicyScope("/play/competency/C1.ADD")).toBe(
      "restricted"
    );
    expect(resolvePermissionsPolicyScope("/play/toybox/clay")).toBe(
      "restricted"
    );
  });

  it("ca âm: biến thể hoa/thường và mã hoá của trang bị chặn vẫn bị chặn", () => {
    for (const path of [
      "/play/Map",
      "/play/STICKERS",
      "/play//map",
      "/play/%6dap",
      "/play/preview-sandbox/",
      "/play/x/../map",
    ]) {
      expect(permissionsPolicyHeader(path), path).toBe(RESTRICTED_HEADER);
    }
  });

  it("danh sách trang không-hoạt động khớp thư mục pages/play thật", () => {
    const staticSegments = readdirSync(PLAY_PAGES_DIR, { withFileTypes: true })
      .map((entry) => entry.name.replace(VUE_EXTENSION, ""))
      .filter((name) => name !== "index" && !name.startsWith("["))
      .sort();
    expect(staticSegments).toEqual([...NON_ACTIVITY_PLAY_SEGMENTS].sort());
    expect(readdirSync(PLAY_PAGES_DIR)).toContain("[code].vue");
  });

  it("routeRules cho trang: /play/* mở, các trang tĩnh đóng lại", () => {
    const rules = permissionsPolicyRouteRules();
    expect(rules["/play/*"]?.security.headers.permissionsPolicy).toMatchObject({
      camera: ["self"],
      microphone: ["self"],
      geolocation: [],
    });
    for (const segment of NON_ACTIVITY_PLAY_SEGMENTS) {
      for (const variant of [
        segment,
        segment.toUpperCase(),
        `${segment.charAt(0).toUpperCase()}${segment.slice(1)}`,
      ]) {
        expect(
          rules[`/play/${variant}`]?.security.headers.permissionsPolicy,
          variant
        ).toMatchObject({ camera: [], microphone: [], geolocation: [] });
      }
    }
  });

  it("nuxt.config.ts dùng chính nguồn này và giữ chặn toàn site ở mức mặc định", () => {
    const config = readFileSync(
      join(REPO_ROOT, "apps/web/nuxt.config.ts"),
      "utf8"
    );
    expect(config).toContain("permissionsPolicyRouteRules()");
    expect(config).toMatch(PERMISSIONS_POLICY_CONFIG);
    expect(config).toMatch(MICROPHONE_BLOCKED);
    // preview-sandbox phải thừa hưởng bản chặn, không bị /play/* mở.
    expect(config).toContain('permissionsPolicyRules["/play/preview-sandbox"]');
  });
});
