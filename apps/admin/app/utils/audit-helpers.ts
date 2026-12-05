export const COMMON_ACTIONS = [
  { key: "manager_login", label: "Đăng nhập quản trị" },
  { key: "manager_login_failed", label: "Đăng nhập quản trị thất bại" },
  { key: "manager_mfa_failed", label: "Xác thực MFA thất bại" },
  { key: "manager_mfa_enrolled", label: "Đăng ký MFA quản trị" },
  { key: "manager_mfa_reset", label: "Đặt lại MFA quản trị" },
  { key: "user_registered", label: "Đăng ký tài khoản" },
  { key: "user_login", label: "Đăng nhập người dùng" },
  { key: "user_suspended", label: "Tạm khoá tài khoản" },
  { key: "user_reactivated", label: "Kích hoạt lại tài khoản" },
  { key: "user_deleted", label: "Xoá tài khoản người dùng" },
  { key: "child_profile_created", label: "Tạo hồ sơ trẻ" },
  { key: "child_profile_archived", label: "Lưu trữ hồ sơ trẻ" },
  { key: "child_profile_deleted", label: "Xoá hồ sơ trẻ" },
  { key: "child_data_purged", label: "Xoá vĩnh viễn dữ liệu trẻ" },
  { key: "parental_consent_recorded", label: "Ghi nhận đồng ý giám hộ" },
  { key: "parental_consent_revoked", label: "Rút đồng ý giám hộ" },
  { key: "consent_withdrawn", label: "Rút đồng ý dữ liệu" },
  { key: "entitlement_granted", label: "Cấp gói quyền lợi" },
  { key: "entitlement_revoked", label: "Thu hồi gói quyền lợi" },
  { key: "quota_reset", label: "Đặt lại hạn mức" },
  { key: "bonus_days_granted", label: "Tặng thêm ngày sử dụng" },
  { key: "order_created", label: "Tạo đơn mua hàng" },
  { key: "order_approved", label: "Duyệt đơn thanh toán" },
  { key: "order_rejected", label: "Từ chối đơn thanh toán" },
  { key: "content_created", label: "Tạo nội dung mới" },
  { key: "content_updated", label: "Sửa nội dung" },
  { key: "content_submitted", label: "Nộp duyệt nội dung" },
  { key: "content_approved", label: "Duyệt xuất bản nội dung" },
  { key: "content_rejected", label: "Từ chối nội dung" },
  { key: "content_published", label: "Xuất bản nội dung" },
  { key: "content_archived", label: "Lưu trữ nội dung" },
  { key: "content_rolled_back", label: "Khôi phục phiên bản nội dung" },
  { key: "content_deleted", label: "Xoá nội dung" },
  { key: "feature_flag_changed", label: "Thay đổi cờ tính năng" },
  { key: "feature_flag_updated", label: "Cập nhật cờ tính năng" },
  { key: "package_catalog_deployed", label: "Triển khai danh mục gói" },
  { key: "image_uploaded", label: "Tải lên hình ảnh" },
  { key: "image_deleted", label: "Xoá hình ảnh" },
  { key: "notification_dispatched", label: "Phát thông báo" },
  { key: "data_exported", label: "Xuất dữ liệu hệ thống" },
  { key: "mfa_enabled", label: "Bật bảo mật MFA" },
  { key: "mfa_disabled", label: "Tắt bảo mật MFA" },
  { key: "mfa_recovery_approved", label: "Duyệt khôi phục MFA" },
] as const;

export type AuditPayloadValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | object;

export interface AuditItem {
  id: number;
  uuid: string;
  actor_type: string;
  actor_id: number | null;
  actor_name: string;
  action: string;
  entity_type: string;
  entity_id: string;
  reason: string | null;
  before_data: Record<string, AuditPayloadValue> | null;
  after_data: Record<string, AuditPayloadValue> | null;
  ip: string | null;
  user_agent: string | null;
  request_id: string | null;
  created_at: string;
}

export function formatActionLabel(actKey: string): string {
  const matched = COMMON_ACTIONS.find((a) => a.key === actKey);
  return matched ? matched.label : actKey;
}

export function formatVal(val: AuditPayloadValue): string {
  if (val === undefined) {
    return "(không có)";
  }
  if (val === null) {
    return "null";
  }
  if (typeof val === "object") {
    return JSON.stringify(val);
  }
  return String(val);
}

export function downloadCsvFile(csvContent: string, filename: string): void {
  if (
    typeof window === "undefined" ||
    typeof URL.createObjectURL !== "function"
  ) {
    return;
  }
  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8",
  });
  const blobUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = blobUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(blobUrl);
}
