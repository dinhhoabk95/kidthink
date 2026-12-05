export const PENDING_PRICE_VND = 0;

export const ENTITLEMENT_KEYS = [
  {
    key: "play_free_games",
    group: "content",
    label: "Chơi trò chơi miễn phí",
    is_mvp: true,
  },
  {
    key: "play_login_games",
    group: "content",
    label: "Chơi trò chơi yêu cầu đăng nhập",
    is_mvp: true,
  },
  {
    key: "play_standard_games",
    group: "content",
    label: "Chơi trò chơi tiêu chuẩn",
    is_mvp: true,
  },
  {
    key: "play_premium_games",
    group: "content",
    label: "Chơi trò chơi cao cấp",
    is_mvp: true,
  },
  {
    key: "access_premium_curriculum",
    group: "content",
    label: "Truy cập lộ trình cao cấp",
    is_mvp: true,
  },
  {
    key: "manage_children",
    group: "account",
    label: "Quản lý hồ sơ trẻ",
    is_mvp: true,
  },
  {
    key: "view_basic_report",
    group: "report",
    label: "Xem báo cáo cơ bản",
    is_mvp: true,
  },
  {
    key: "view_advanced_report",
    group: "report",
    label: "Xem báo cáo nâng cao",
    is_mvp: true,
  },
  {
    key: "export_pdf",
    group: "creator",
    label: "Xuất PDF bài tập",
    is_mvp: false,
  },
  {
    key: "create_custom_curriculum",
    group: "creator",
    label: "Tạo lộ trình tùy chỉnh",
    is_mvp: false,
  },
  {
    key: "create_custom_game",
    group: "creator",
    label: "Tạo trò chơi tùy chỉnh",
    is_mvp: false,
  },
  {
    key: "use_ai_analysis",
    group: "ai",
    label: "Sử dụng phân tích AI",
    is_mvp: false,
  },
  {
    key: "use_ai_search",
    group: "ai",
    label: "Sử dụng tìm kiếm AI",
    is_mvp: false,
  },
  {
    key: "motion_play",
    group: "content",
    label: "Chơi vận động bằng camera",
    is_mvp: false,
  },
  {
    key: "voice_reading",
    group: "content",
    label: "Luyện đọc bằng giọng nói",
    is_mvp: false,
  },
  {
    key: "family_multiplayer",
    group: "content",
    label: "Chơi nhiều người trong gia đình",
    is_mvp: false,
  },
  {
    key: "progress_report",
    group: "report",
    label: "Báo cáo tiến bộ",
    is_mvp: false,
  },
  {
    key: "program_access",
    group: "content",
    label: "Truy cập chương trình theo gói",
    is_mvp: false,
  },
  {
    key: "classroom_tools",
    group: "account",
    label: "Công cụ lớp học",
    is_mvp: false,
  },
  {
    key: "create_custom_activity",
    group: "creator",
    label: "Tạo hoạt động tùy chỉnh",
    is_mvp: false,
  },
] as const;

export type EntitlementKey = (typeof ENTITLEMENT_KEYS)[number]["key"];

export const QUOTA_KEYS = [
  {
    key: "child_profiles",
    label: "Hồ sơ trẻ",
    unit: "profile",
    cycle: "none",
  },
  {
    key: "daily_play_minutes",
    label: "Thời gian chơi hàng ngày",
    unit: "minutes_per_child",
    cycle: "daily_ict",
  },
  {
    key: "data_export",
    label: "Lượt xuất dữ liệu",
    unit: "count",
    cycle: "hours_24",
  },
  {
    key: "custom_games_saved",
    label: "Trò chơi tùy chỉnh đã lưu",
    unit: "games",
    cycle: "none",
  },
  {
    key: "custom_curricula_saved",
    label: "Lộ trình tùy chỉnh đã lưu",
    unit: "curricula",
    cycle: "none",
  },
  { key: "ai_calls", label: "Lượt gọi AI", unit: "count", cycle: "monthly" },
  {
    key: "upload_mb",
    label: "Dung lượng tải lên",
    unit: "mb",
    cycle: "none",
  },
] as const;

export type QuotaKey = (typeof QUOTA_KEYS)[number]["key"];

export function assertEntitlementKey(key: string): EntitlementKey {
  const found = ENTITLEMENT_KEYS.find((k) => k.key === key);
  if (!found) {
    throw new Error(
      `UNKNOWN_ENTITLEMENT_KEY: Key "${key}" is not registered in entitlement_keys registry.`
    );
  }
  return found.key;
}

export interface Offer {
  offer_code: string;
  billing_period: string;
  price_vnd: number;
  duration_days: number | null;
}

export interface PackageDefinition {
  code: `PKG-${string}`;
  name: string;
  audience: string;
  description: string;
  entitlements: EntitlementKey[];
  quotas: Partial<Record<QuotaKey, number>>;
  offers: Offer[];
  is_public: boolean;
  is_featured: boolean;
  status: "active" | "retired";
  requires_spec?: string;
  credits_grant?: number;
  /** Gói `pack` (`PKG-addon_pack_*`): lesson thuộc gói, `BR-PKG-10`. */
  lesson_keys?: readonly string[];
}

export const PACKAGE_CATALOG: Record<string, PackageDefinition> = {
  "PKG-standard": {
    code: "PKG-standard",
    name: "Tiêu chuẩn",
    audience: "Người dùng phổ thông",
    description: "Dành cho người dùng theo dõi tiến độ của 3 trẻ",
    entitlements: [
      "play_login_games",
      "play_standard_games",
      "manage_children",
      "view_basic_report",
      "view_advanced_report",
    ],
    quotas: {
      child_profiles: 3,
      daily_play_minutes: 60,
    },
    offers: [
      {
        offer_code: "annual",
        billing_period: "1 năm",
        price_vnd: PENDING_PRICE_VND,
        duration_days: 365,
      },
    ],
    is_public: true,
    is_featured: false,
    status: "active",
  },
  "PKG-premium": {
    code: "PKG-premium",
    name: "Premium",
    audience: "Người dùng theo dõi sâu",
    description: "Mở khoá toàn bộ game, lộ trình nâng cao và tối đa 5 trẻ",
    entitlements: [
      "play_login_games",
      "play_standard_games",
      "play_premium_games",
      "access_premium_curriculum",
      "manage_children",
      "view_basic_report",
      "view_advanced_report",
    ],
    quotas: {
      child_profiles: 5,
      daily_play_minutes: 90,
    },
    offers: [
      {
        offer_code: "annual",
        billing_period: "1 năm",
        price_vnd: PENDING_PRICE_VND,
        duration_days: 365,
      },
      {
        offer_code: "lifetime",
        billing_period: "trọn đời",
        price_vnd: PENDING_PRICE_VND,
        duration_days: null,
      },
    ],
    is_public: true,
    is_featured: true,
    status: "active",
  },
  "PKG-addon_curriculum": {
    code: "PKG-addon_curriculum",
    name: "Add-on Lộ trình tùy chỉnh",
    audience: "Người dùng tự dựng lộ trình",
    description: "Tạo lộ trình học cá nhân hoá",
    entitlements: ["create_custom_curriculum", "export_pdf"],
    quotas: {
      custom_curricula_saved: 5,
    },
    offers: [
      {
        offer_code: "annual",
        billing_period: "1 năm",
        price_vnd: PENDING_PRICE_VND,
        duration_days: 365,
      },
    ],
    is_public: false,
    is_featured: false,
    status: "active",
    requires_spec: "07-addon/personal-curriculum.md",
  },
  "PKG-addon_custom_game": {
    code: "PKG-addon_custom_game",
    name: "Add-on Trò chơi tùy chỉnh",
    audience: "Người dùng tự tạo trò chơi",
    description: "Tạo trò chơi tuỳ chỉnh từ mẫu",
    entitlements: ["create_custom_game"],
    quotas: {
      custom_games_saved: 10,
    },
    offers: [
      {
        offer_code: "annual",
        billing_period: "1 năm",
        price_vnd: PENDING_PRICE_VND,
        duration_days: 365,
      },
    ],
    is_public: false,
    is_featured: false,
    status: "active",
    requires_spec: "07-addon/custom-game-builder.md",
  },
  "PKG-addon_ai": {
    code: "PKG-addon_ai",
    name: "Add-on AI Assistant",
    audience: "Mọi người dùng",
    description: "Phân tích tiến trình và tìm kiếm thông minh bằng AI",
    entitlements: ["use_ai_analysis", "use_ai_search"],
    quotas: {},
    credits_grant: 100,
    offers: [
      {
        offer_code: "annual",
        billing_period: "1 năm",
        price_vnd: PENDING_PRICE_VND,
        duration_days: 365,
      },
    ],
    is_public: false,
    is_featured: false,
    status: "active",
    requires_spec: "07-addon/ai-credit-ledger.md",
  },
  "PKG-addon_educator": {
    code: "PKG-addon_educator",
    name: "Add-on Giáo viên",
    audience: "Giáo viên và người chăm nhóm trẻ",
    description:
      "Công cụ lớp học và tạo hoạt động tùy chỉnh trên cùng một loại tài khoản",
    entitlements: ["classroom_tools", "create_custom_activity"],
    // Quota `child_profiles` chờ chốt (`entitlement-model.md` §11 Q4): chưa khai số.
    quotas: {},
    offers: [
      {
        offer_code: "annual",
        billing_period: "1 năm",
        price_vnd: PENDING_PRICE_VND,
        duration_days: 365,
      },
    ],
    is_public: false,
    is_featured: false,
    status: "active",
    requires_spec: "00-foundation/package-catalog.md",
  },
};
