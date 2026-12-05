## Why

Sản phẩm thu phí theo loại tính năng (chính) cộng gói mở rộng mua riêng và gói giáo viên, giá rẻ nhưng đặc sắc. Hệ thống billing hiện có (entitlement, package, quota, add-on độc lập)
đã đúng hướng nhưng chỉ có hai gói `standard`/`premium` và khóa tính năng theo game cũ. Cần map tính năng mới vào entitlement mà không thêm role.

## What Changes

- Thêm khóa entitlement mới cho tính năng nâng cao: `motion_play`, `voice_reading`, `family_multiplayer`, `progress_report`, `program_access`.
- Thêm package add-on theo chủ đề/mùa/nghề (`pack`) mở khóa nội dung, bán riêng, độc lập với tầng.
- Thêm package add-on `educator` mở `classroom_tools` và nâng quota `child_profiles`, không tạo role.
- Cập nhật quota: số hồ sơ bé, phút chơi mỗi ngày; thời lượng chơi do phụ huynh đặt (healthy-play-limits) và gợi ý của hệ thống là hai lớp tách biệt.
- Giá để chờ chốt (`BR-PKG-04`), spec này không đặt số tiền.
- **BREAKING**: tên và phạm vi các khóa entitlement cũ gắn game/tầng tư duy được thay.

## Capabilities

### New Capabilities
- `feature-entitlements`: khóa tính năng và cách gate bằng `hasEntitlement`.
- `addon-packs`: gói mở rộng nội dung mua riêng.
- `educator-pack`: gói giáo viên, quota và tính năng lớp, không role.
- `healthy-play-limits`: giới hạn thời lượng, nhắc nghỉ, độc lập với thanh toán.

### Modified Capabilities
<!-- Spec hiện có ở docs/specs/00-foundation (entitlement-model, package-catalog, access-ladder, actors) và 04-play/healthy-play-limits; sửa bằng task. -->

## Impact

- Code: `packages/db/src/schema/billing.ts` (seed `entitlement_keys`, `packages`), `apps/web/server/*` gate, trang gói/thanh toán, `parent-hub`.
- Spec: `entitlement-model.md`, `package-catalog.md`, `access-ladder.md`, `actors.md` (BR-ACT-05), `04-play/healthy-play-limits.md`.

## Out of scope

- Mức giá, khuyến mãi, thanh toán định kỳ (đã có spec riêng).
- Quản lý lớp học nâng cao và dữ liệu do trường quản lý (giai đoạn sau).
