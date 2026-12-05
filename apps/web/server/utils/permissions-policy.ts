import { canonicalizeRequestPath } from "@mindkid/shared";

/**
 * `Permissions-Policy` theo route (child-safety-privacy, BR-CDC-16 điều kiện (a)/(d)).
 *
 * Camera và micro chỉ được phép ở route **hoạt động** `/play/<code>`; mọi route khác
 * (hồ sơ, thanh toán, sảnh, bản đồ, nhãn dán, preview, API) tiếp tục chặn. Đây chỉ là
 * lớp **khả năng** của trình duyệt: việc có bật cảm biến hay không vẫn do phụ huynh
 * quyết định qua cổng phụ huynh (xem `sensor-consent`).
 *
 * Module thuần, không phụ thuộc h3/Nuxt để `nuxt.config.ts` và middleware dùng chung
 * một nguồn sự thật.
 */

/** Trang tĩnh dưới `pages/play/` KHÔNG phải hoạt động; khớp `[code].vue` sẽ nuốt chúng. */
export const NON_ACTIVITY_PLAY_SEGMENTS = [
  "map",
  "stickers",
  "preview-sandbox",
  "toybox",
  "competency",
  "zones",
] as const;

export type PermissionsPolicyScope = "activity" | "restricted";

export type PermissionsPolicyAllowlist = readonly string[];

export interface PermissionsPolicyDirectives {
  readonly camera: PermissionsPolicyAllowlist;
  readonly microphone: PermissionsPolicyAllowlist;
  readonly geolocation: PermissionsPolicyAllowlist;
}

export const RESTRICTED_DIRECTIVES: PermissionsPolicyDirectives = {
  camera: [],
  microphone: [],
  geolocation: [],
};

export const ACTIVITY_DIRECTIVES: PermissionsPolicyDirectives = {
  camera: ["self"],
  microphone: ["self"],
  geolocation: [],
};

const PLAY_PREFIX = "/play/";
const TRAILING_SLASHES = /\/+$/;

export function resolvePermissionsPolicyScope(
  pathname: string
): PermissionsPolicyScope {
  const path = canonicalizeRequestPath(pathname).replace(TRAILING_SLASHES, "");
  if (!path.startsWith(PLAY_PREFIX)) {
    return "restricted";
  }
  const segment = path.slice(PLAY_PREFIX.length);
  if (segment === "" || segment.includes("/")) {
    return "restricted";
  }
  // vue-router không phân biệt hoa/thường: `/play/Map` vẫn là trang bản đồ.
  const lowered = segment.toLowerCase();
  const isReserved = NON_ACTIVITY_PLAY_SEGMENTS.some(
    (reserved) => reserved === lowered
  );
  return isReserved ? "restricted" : "activity";
}

function formatAllowlist(allowlist: PermissionsPolicyAllowlist): string {
  return `(${allowlist.join(" ")})`;
}

const DIRECTIVE_NAMES = ["camera", "microphone", "geolocation"] as const;

export function formatPermissionsPolicy(
  directives: PermissionsPolicyDirectives
): string {
  return DIRECTIVE_NAMES.map(
    (name) => `${name}=${formatAllowlist(directives[name])}`
  ).join(", ");
}

export function permissionsPolicyHeader(pathname: string): string {
  return formatPermissionsPolicy(
    resolvePermissionsPolicyScope(pathname) === "activity"
      ? ACTIVITY_DIRECTIVES
      : RESTRICTED_DIRECTIVES
  );
}

export interface PermissionsPolicyRouteRule {
  readonly security: {
    readonly headers: {
      readonly permissionsPolicy: Record<string, readonly string[]>;
    };
  };
}

/** Phần còn lại của chính sách toàn site (`nuxt.config.ts`), giữ nguyên ở mọi route. */
export const BASE_PAGE_PERMISSIONS: Record<string, readonly string[]> = {
  "display-capture": [],
  fullscreen: ["self"],
  payment: [],
  usb: [],
};

function ruleFor(
  directives: PermissionsPolicyDirectives
): PermissionsPolicyRouteRule {
  return {
    security: {
      headers: {
        permissionsPolicy: { ...BASE_PAGE_PERMISSIONS, ...directives },
      },
    },
  };
}

/**
 * vue-router không phân biệt hoa/thường nhưng `routeRules` thì có, nên khai thêm biến
 * thể Hoa-đầu và HOA. Biến thể trộn hoa/thường khác (`/play/mAp`) vẫn nhận khả năng
 * camera ở trang tĩnh; chấp nhận vì các trang đó không có mã cảm biến và việc bật
 * cảm biến vẫn cần đồng ý của phụ huynh. Ghi ở `design.md`.
 */
function caseVariants(segment: string): readonly string[] {
  const titled = `${segment.charAt(0).toUpperCase()}${segment.slice(1)}`;
  return [...new Set([segment, titled, segment.toUpperCase()])];
}

/**
 * `nuxt-security` ghi đè header của middleware lên response trang, nên chính sách trang
 * khai ở `routeRules`. `/play/*` khớp một đoạn (mọi mã hoạt động); các trang tĩnh bị
 * `[code].vue` nuốt được khai lại ở dạng chặn.
 */
export function permissionsPolicyRouteRules(): Record<
  string,
  PermissionsPolicyRouteRule
> {
  const rules: Record<string, PermissionsPolicyRouteRule> = {
    [`${PLAY_PREFIX}*`]: ruleFor(ACTIVITY_DIRECTIVES),
  };
  for (const segment of NON_ACTIVITY_PLAY_SEGMENTS) {
    for (const variant of caseVariants(segment)) {
      rules[`${PLAY_PREFIX}${variant}`] = ruleFor(RESTRICTED_DIRECTIVES);
    }
  }
  return rules;
}
