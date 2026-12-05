export type OrderStatus =
  | "draft"
  | "pending"
  | "pending_proof"
  | "submitted"
  | "under_review"
  | "approved"
  | "rejected"
  | "expired"
  | "cancelled";

export type RejectReason =
  | "amount_mismatch"
  | "invalid_proof"
  | "duplicate_txn_ref"
  | "transfer_not_found"
  | "other";

export interface OrderQueueItem {
  uuid: string;
  order_code?: string;
  status: OrderStatus;
  package_code: string;
  package_name_vi?: string;
  offer_code?: string;
  amount_vnd: number;
  bank_txn_ref: string | null;
  transfer_note: string | null;
  transferred_at?: string | null;
  submitted_at: string | null;
  created_at: string;
  expires_at: string | null;
  has_proof?: boolean;
  has_proof_image?: boolean;
  user: {
    id?: number;
    uuid?: string;
    email: string;
    display_name: string | null;
    child_profiles_count?: number;
  };
  flags: {
    duplicate_bank_txn_ref: boolean;
    user_has_prior_rejected_order: boolean;
  };
}

export interface OrderQueueStats {
  pending_count: number;
  submitted_count: number;
  under_review_count: number;
  oldest_waiting_hours: number;
}

export interface OrderQueueResponse {
  items: OrderQueueItem[];
  next_cursor: string | null;
  stats: {
    pending_count?: number;
    submitted_count?: number;
    under_review_count?: number;
    oldest_waiting_hours: number;
  };
}

export type StatusTabKey =
  | "pending_review"
  | "approved"
  | "rejected"
  | "expired"
  | "all";

export const STATUS_TABS: ReadonlyArray<{ key: StatusTabKey; label: string }> =
  [
    { key: "pending_review", label: "Chờ duyệt & Đang đối chiếu" },
    { key: "approved", label: "Đã duyệt" },
    { key: "rejected", label: "Đã từ chối" },
    { key: "expired", label: "Hết hạn" },
    { key: "all", label: "Tất cả đơn" },
  ];

export const STATUS_PARAM_MAP: Record<StatusTabKey, string> = {
  pending_review: "submitted,under_review",
  approved: "approved",
  rejected: "rejected",
  expired: "expired",
  all: "draft,pending,pending_proof,submitted,under_review,approved,rejected,expired,cancelled",
};

export const STATUS_LABEL_MAP: Record<OrderStatus, string> = {
  draft: "Bản nháp",
  pending: "Chờ thanh toán",
  pending_proof: "Chờ chứng từ",
  submitted: "Chờ duyệt",
  under_review: "Đang đối chiếu",
  approved: "Đã duyệt",
  rejected: "Từ chối",
  expired: "Hết hạn",
  cancelled: "Đã huỷ",
};

export const STATUS_BADGE_MAP: Partial<Record<OrderStatus, string>> = {
  submitted: "bg-warning-100 text-warning-800",
  under_review: "bg-brand-100 text-brand-800",
  approved: "bg-success-100 text-success-800",
  rejected: "bg-danger-100 text-danger-800",
};

export const PACKAGE_NAME_MAP: Record<string, string> = {
  "PKG-standard": "Gói Tiêu chuẩn",
  "PKG-premium": "Gói Premium",
  "PKG-addon_curriculum": "Add-on Lộ trình tùy chỉnh",
  "PKG-addon_custom_game": "Add-on Trò chơi tùy chỉnh",
  "PKG-addon_ai": "Add-on AI Assistant",
  standard: "Gói Gia Đình",
  teacher_pro: "Gói Giáo Viên",
};

export const REJECT_REASON_OPTIONS: ReadonlyArray<{
  value: RejectReason;
  label: string;
}> = [
  {
    value: "amount_mismatch",
    label: "Sai lệch số tiền chuyển khoản (amount_mismatch)",
  },
  {
    value: "invalid_proof",
    label: "Ảnh chứng từ không hợp lệ / không đọc được (invalid_proof)",
  },
  {
    value: "duplicate_txn_ref",
    label: "Mã giao dịch ngân hàng bị trùng lặp (duplicate_txn_ref)",
  },
  {
    value: "transfer_not_found",
    label: "Chưa nhận được giao dịch trên sao kê (transfer_not_found)",
  },
  { value: "other", label: "Lý do khác (other)" },
];

export function getOrderCode(item: OrderQueueItem): string {
  if (item.order_code) {
    return item.order_code;
  }
  if (item.transfer_note) {
    return item.transfer_note;
  }
  const clean = item.uuid
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 8)
    .toUpperCase();
  return `TM${clean}`;
}

export function getPackageLabel(item: OrderQueueItem): string {
  if (item.package_name_vi) {
    return `${item.package_name_vi} (${item.package_code})`;
  }
  const name = PACKAGE_NAME_MAP[item.package_code];
  return name ? `${name} (${item.package_code})` : item.package_code;
}

export function hasProof(item: OrderQueueItem): boolean {
  return Boolean(item.has_proof_image ?? item.has_proof);
}

export function getWaitingHours(item: OrderQueueItem): number {
  const refIso = item.submitted_at || item.created_at;
  const ms = Date.now() - new Date(refIso).getTime();
  return Math.max(0, Math.round((ms / 3_600_000) * 10) / 10);
}

export function statusLabel(status: OrderStatus): string {
  return STATUS_LABEL_MAP[status] ?? status;
}

export function statusBadgeClass(status: string): string {
  return (
    STATUS_BADGE_MAP[status as OrderStatus] ?? "bg-surface-100 text-surface-700"
  );
}
