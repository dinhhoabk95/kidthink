## Context

Billing hiện có: `entitlement_keys` (13 khóa, 8 mở ở MVP), `packages` (code, audience, offers, quotas), `entitlements` (nguồn payment_order/manual_grant/promo/default), quota theo gói
(`child_profiles` 1/3/5, `daily_play_minutes` 30/60/90), add-on `PKG-addon_curriculum`, `PKG-addon_custom_game`, `PKG-addon_ai` (độc lập, `is_public=false` ở MVP).
`BR-ACT-05` cấm cột role; `BR-ENT-01/02` gate theo `hasEntitlement`; `BR-PKG-04` giá chờ chốt.

## Goals / Non-Goals

**Goals:** map tính năng mới vào entitlement; gói mở rộng và giáo viên không role; giới hạn lành mạnh độc lập thanh toán.
**Non-Goals:** giá, khuyến mãi, quản lý lớp nâng cao.

## Decisions

- **Mở rộng registry thay vì mô hình mới:** thêm khóa vào `entitlement_keys`, thêm package add-on; không đổi bảng.
- **Phương án thay thế thay cho khóa cứng:** thiếu entitlement thì chạy `offscreen`/người lớn hỗ trợ, giữ giá trị tầng cơ bản và nhất quán với "chơi tự do, mở".
- **`daily_play_minutes` theo gói chuyển thành trần kỹ thuật, giới hạn thật do phụ huynh đặt;** loại bỏ quota phút như đòn bẩy bán hàng (trái hướng sức khỏe).
- **Registry nằm ở `packages/shared/src/entitlement-catalog.ts` (`ENTITLEMENT_KEYS`, `PACKAGE_CATALOG`)**; `packages/db/src/seed-catalog.ts` chỉ chiếu từ đó nên thêm khóa là sửa `packages/shared`, không cần migration (FK `entitlements.entitlement_key` trỏ bảng đã seed lại). Nhóm khóa dùng lại enum có sẵn (`content`, `account`, `report`, `creator`), khóa mới đều `is_mvp = false` (khai báo trước, `BR-ENT-04`).
- **Điểm gate tính năng thống nhất** `resolveFeatureAccess` ở `packages/shared/src/feature-gates.ts`: nhận `has(khóa)`, trả `full` hoặc `fallback` (`offscreen`, `adult-read-along`, `single-player`, `basic-report`, `core-only`), không có trạng thái chặn cứng.
- **Quota hồ sơ bé** tính ở `resolveChildProfileQuota`: nền theo bậc gói, nâng theo gói `educator` khi có khóa `classroom_tools`; số của `educator` đọc từ `PACKAGE_CATALOG` và chưa khai vì chờ chốt, nên chưa nâng. Không đổi schema DB, không migration.
- **Giới hạn chơi**: `resolveEffectiveDailyCap` lấy `min(giới hạn phụ huynh, trần kỹ thuật)`; chu kỳ nhắc nghỉ lấy từ `sessionMinutes` của hồ sơ tuổi, không hardcode theo gói.
- **Gói giáo viên là add-on** vì khớp "một user, kích hoạt tính năng".

## Risks / Trade-offs

- Quá nhiều khóa nhỏ làm khó hiểu gói → nhóm khóa thành bộ trong package, trang gói chỉ nêu lợi ích.
- Dữ liệu lớp học làm tăng yêu cầu pháp lý → chặn nhập hàng loạt tới khi có spec riêng.
- Khóa cũ gắn game/tầng tư duy thành mồ côi → rà và gỡ khi gỡ template.

## Open Questions

- Danh sách gói mở rộng đầu tiên (chủ đề/mùa/nghề).
- Quota `child_profiles` cho gói giáo viên.
- Giá và chu kỳ thanh toán (theo `BR-PKG-04`).


## Ghi chú triển khai & Review đợt J (2026-12-04)

- **1.2 Thống nhất gate:** `packages/taxonomy/src/product-map/progression.ts` (`resolveLessonAccess`, `resolveProgramState`) uỷ quyền về `FEATURE_GATES` / `resolveFeatureAccess` của `@mindkid/shared` làm nguồn sự thật duy nhất (sửa ternary thừa trong `fallbackFor()` sau review).
- **3.1 Danh mục `offscreen` & nhắc nhẹ:** Tạo `packages/shared/src/offscreen-activities.ts` (`OFFSCREEN_ACTIVITY_CARDS`, `pickOffscreenActivities`) nối vào `play-limit-modal.vue` theo `ageProfile`; thêm `play-gentle-reminder.vue` + `use-play-reminders.ts` (timer khởi tạo trong `onMounted`, dọn trong `onUnmounted`) nối vào `apps/web/app/pages/play/[code].vue` (lấy `activeChildUuid` từ `useKidProfile().activeChild` thay cookie, bổ sung `isPlayLimitReached` vào `handleVisibilityChange`).
